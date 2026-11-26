// Multi-Model Time-Series Demand Forecasting & Inventory Reorder Engine
// Compares Moving Average (baseline), Simple Exponential Smoothing, and Holt-Winters 7-Day Seasonal.
// Adjusts zero-sales stockout days before training so stockouts don't falsely pull down demand.

const Z_SCORES = {
  '0.90': 1.28,
  '0.95': 1.65,
  '0.98': 2.05,
  '0.99': 2.33,
};

function getZScore(serviceLevel = 0.95) {
  const key = Number(serviceLevel).toFixed(2);
  return Z_SCORES[key] || 1.65;
}

export function parseSalesCsv(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const rows = [];
  for (const line of lines) {
    const parts = line.split(',').map((p) => p.trim());
    if (parts.length < 2) continue;
    const date = parts[0];
    const units = Number(parts[1]);
    if (/^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(units) && units >= 0) {
      rows.push({ date, units, inStock: true });
    }
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
}

function imputeStockoutDays(salesHistory) {
  const inStockVals = salesHistory.filter((r) => r.inStock !== false && r.units > 0).map((r) => r.units);
  const fallbackAvg = inStockVals.length ? inStockVals.reduce((s, v) => s + v, 0) / inStockVals.length : 10;
  let stockoutDaysAdjusted = 0;

  const cleaned = salesHistory.map((row, idx) => {
    if (row.inStock === false) {
      stockoutDaysAdjusted += 1;
      const neighbors = salesHistory
        .slice(Math.max(0, idx - 3), Math.min(salesHistory.length, idx + 4))
        .filter((r) => r.inStock !== false && r.units > 0)
        .map((r) => r.units);
      const imputed = neighbors.length
        ? Math.round(neighbors.reduce((s, v) => s + v, 0) / neighbors.length)
        : Math.round(fallbackAvg);
      return { ...row, units: imputed, wasImputed: true };
    }
    return { ...row, units: Math.max(0, Number(row.units) || 0), wasImputed: false };
  });

  return { cleaned, stockoutDaysAdjusted };
}

function evaluateHoldout(actual, fitted) {
  const evalWindow = Math.min(14, actual.length);
  let absPctErrSum = 0;
  let sqErrSum = 0;
  for (let i = actual.length - evalWindow; i < actual.length; i++) {
    const err = actual[i] - fitted[i];
    sqErrSum += err * err;
    absPctErrSum += Math.abs(err) / Math.max(1, actual[i]);
  }
  return {
    mape: Number(((absPctErrSum / evalWindow) * 100).toFixed(1)),
    rmse: Number(Math.sqrt(sqErrSum / evalWindow).toFixed(2)),
  };
}

export function forecastDemand({
  salesHistory = [],
  currentStock = 0,
  reservedStock = 0,
  incomingPoQty = 0,
  leadTimeDays = 14,
  moq = 50,
  serviceLevel = 0.95,
  horizonDays = 30,
  competitorPriceDeltaPct = 0,
}) {
  if (!salesHistory.length) {
    return { error: 'At least 7 days of sales history are required for forecasting.' };
  }

  const { cleaned, stockoutDaysAdjusted } = imputeStockoutDays(salesHistory);
  const values = cleaned.map((d) => d.units);
  const n = values.length;
  const seasonLen = 7;

  // 1) Moving Average (7-day baseline)
  const maFitted = values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - 7), i);
    return slice.length ? Number((slice.reduce((s, v) => s + v, 0) / slice.length).toFixed(1)) : values[0];
  });
  const maMetrics = evaluateHoldout(values, maFitted);

  // 2) Simple Exponential Smoothing
  let sesLevel = values[0];
  const sesFitted = values.map((v) => {
    const f = sesLevel;
    sesLevel = 0.3 * v + 0.7 * sesLevel;
    return Number(f.toFixed(1));
  });
  const sesMetrics = evaluateHoldout(values, sesFitted);

  // 3) Holt-Winters 7-Day Seasonal Exponential Smoothing
  const firstWindow = values.slice(0, Math.min(seasonLen, n));
  let level = firstWindow.reduce((s, v) => s + v, 0) / firstWindow.length;
  let trend = n >= seasonLen * 2
    ? (values.slice(seasonLen, seasonLen * 2).reduce((s, v) => s + v, 0) / seasonLen - level) / seasonLen
    : 0;

  const seasonal = new Array(seasonLen).fill(1);
  if (n >= seasonLen) {
    const avgAll = values.reduce((s, v) => s + v, 0) / n || 1;
    for (let i = 0; i < seasonLen; i++) {
      const dayVals = [];
      for (let j = i; j < n; j += seasonLen) dayVals.push(values[j]);
      const dayAvg = dayVals.reduce((s, v) => s + v, 0) / dayVals.length;
      seasonal[i] = Math.max(0.5, Math.min(1.8, dayAvg / avgAll));
    }
  }

  const hwFitted = [];
  for (let t = 0; t < n; t++) {
    const sIdx = t % seasonLen;
    const prevSeasonal = seasonal[sIdx];
    const forecastOneStep = Math.max(0, (level + trend) * prevSeasonal);
    hwFitted.push(Number(forecastOneStep.toFixed(1)));

    const nextLevel = 0.28 * (values[t] / (prevSeasonal || 1)) + 0.72 * (level + trend);
    const nextTrend = 0.08 * (nextLevel - level) + 0.92 * trend;
    const nextSeasonal = 0.20 * (values[t] / (nextLevel || 1)) + 0.80 * prevSeasonal;

    level = nextLevel;
    trend = nextTrend;
    seasonal[sIdx] = Math.max(0.4, Math.min(2.0, nextSeasonal));
  }
  const hwMetrics = evaluateHoldout(values, hwFitted);

  const modelComparison = [
    { name: 'Holt-Winters Seasonal (7d)', mape: hwMetrics.mape, rmse: hwMetrics.rmse },
    { name: 'Exponential Smoothing', mape: sesMetrics.mape, rmse: sesMetrics.rmse },
    { name: '7-Day Moving Average', mape: maMetrics.mape, rmse: maMetrics.rmse },
  ].sort((a, b) => a.mape - b.mape);

  const bestModel = modelComparison[0];
  const confidence = bestModel.mape <= 12 ? 'High' : bestModel.mape <= 22 ? 'Medium' : 'Low';

  // Cross-pillar price elasticity
  const elasticityFactor = competitorPriceDeltaPct < -3
    ? Math.max(0.75, 1 + (competitorPriceDeltaPct / 100) * 0.65)
    : 1.0;

  const lastDate = new Date(`${salesHistory[n - 1].date}T00:00:00Z`);
  const forecastSeries = [];
  let forecastedTotalDemand = 0;

  for (let h = 1; h <= horizonDays; h++) {
    const d = new Date(lastDate);
    d.setUTCDate(lastDate.getUTCDate() + h);
    const sIdx = (n + h - 1) % seasonLen;
    const point = Math.max(1, (level + trend * h) * seasonal[sIdx] * elasticityFactor);
    const ciMargin = 1.65 * hwMetrics.rmse * Math.sqrt(1 + h * 0.04);
    const rounded = Math.round(point);
    forecastedTotalDemand += rounded;
    forecastSeries.push({
      date: d.toISOString().slice(0, 10),
      predictedUnits: rounded,
      lowerBound: Math.max(0, Math.round(point - ciMargin)),
      upperBound: Math.round(point + ciMargin),
    });
  }

  const recent30 = values.slice(-Math.min(30, n));
  const avgDailyDemand = Number((forecastedTotalDemand / horizonDays).toFixed(1));
  const historicalAvg = Number((recent30.reduce((s, v) => s + v, 0) / recent30.length).toFixed(1));
  const mean30 = recent30.reduce((s, v) => s + v, 0) / recent30.length;
  const variance = recent30.reduce((s, v) => s + (v - mean30) ** 2, 0) / recent30.length;
  const demandStdDev = Number(Math.sqrt(variance).toFixed(2));

  const zScore = getZScore(serviceLevel);
  const safetyStock = Math.ceil(zScore * demandStdDev * Math.sqrt(Math.max(1, leadTimeDays)));
  const reorderPoint = Math.ceil(avgDailyDemand * leadTimeDays + safetyStock);

  const availableInventory = Math.max(0, currentStock - reservedStock) + incomingPoQty;
  const daysOfCover = avgDailyDemand > 0 ? Number((availableInventory / avgDailyDemand).toFixed(1)) : 999;

  const stockoutDateObj = new Date(lastDate);
  stockoutDateObj.setUTCDate(lastDate.getUTCDate() + Math.min(365, Math.round(daysOfCover)));
  const projectedStockoutDate = stockoutDateObj.toISOString().slice(0, 10);

  const targetStock = forecastedTotalDemand + safetyStock;
  const rawReorder = Math.max(0, Math.ceil(targetStock - availableInventory));
  const suggestedReorderQty = rawReorder > 0 ? Math.max(moq, rawReorder) : 0;

  let urgency = 'HEALTHY';
  if (availableInventory <= reorderPoint && daysOfCover <= leadTimeDays) {
    urgency = 'CRITICAL';
  } else if (availableInventory <= reorderPoint) {
    urgency = 'WARNING';
  } else if (daysOfCover > 60) {
    urgency = 'OVERSTOCK';
  }

  const lowerTotal = forecastSeries.reduce((s, f) => s + f.lowerBound, 0);
  const upperTotal = forecastSeries.reduce((s, f) => s + f.upperBound, 0);

  return {
    model: bestModel.name,
    modelComparison,
    confidence,
    stockoutDaysAdjusted,
    horizonDays,
    metrics: {
      avgDailyDemand,
      historicalAvgDaily: historicalAvg,
      forecastedTotalDemand,
      likelyRange: `${lowerTotal.toLocaleString()}–${upperTotal.toLocaleString()}`,
      trendDirection: trend > 0.05 ? 'Growing' : trend < -0.05 ? 'Declining' : 'Stable',
      trendPct30d: Number((((avgDailyDemand - historicalAvg) / Math.max(1, historicalAvg)) * 100).toFixed(1)),
      mape: bestModel.mape,
      rmse: bestModel.rmse,
      elasticityAppliedPct: competitorPriceDeltaPct < -3 ? Number(((elasticityFactor - 1) * 100).toFixed(1)) : 0,
    },
    inventory: {
      currentStock,
      reservedStock,
      incomingPoQty,
      availableInventory,
      leadTimeDays,
      moq,
      serviceLevel,
      safetyStock,
      reorderPoint,
      daysOfCover,
      projectedStockoutDate,
      suggestedReorderQty,
      urgency,
    },
    historyWithFit: cleaned.map((row, idx) => ({
      date: row.date,
      actualUnits: row.units,
      fittedUnits: hwFitted[idx],
      wasImputed: row.wasImputed,
    })),
    forecastSeries,
  };
}
