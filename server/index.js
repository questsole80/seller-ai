import express from 'express';
import cors from 'cors';
import { SEED_PRODUCTS, DEFAULT_ALERT_RULES } from './data/seedData.js';
import { analyzeReviewsAndListing } from './engines/reviewAnalyzer.js';
import { forecastDemand, parseSalesCsv } from './engines/demandForecaster.js';
import { analyzePriceIntelligence } from './engines/priceIntelligence.js';
import { answerCopilotQuery, buildUnifiedActions } from './engines/copilotEngine.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

let products = structuredClone(SEED_PRODUCTS);
let alertRules = { ...DEFAULT_ALERT_RULES };

function computeSalesMetrics(product) {
  const history = product.salesHistory || [];
  const last30 = history.slice(-30);
  const prev30 = history.slice(-60, -30);
  const units30d = last30.reduce((s, d) => s + d.units, 0);
  const unitsPrev30d = prev30.reduce((s, d) => s + d.units, 0) || 1;
  const revenue30d = units30d * product.yourPrice;
  const revenuePrev30d = unitsPrev30d * product.yourPrice;

  const profitPerUnit =
    product.yourPrice -
    product.costPrice -
    (product.marketplaceFee || 0) -
    (product.shippingFee || 0) -
    (product.packagingCost || 0) -
    (product.adSpendPerUnit || 0);

  const netProfit30d = units30d * profitPerUnit;
  const netMarginPct = Number(((profitPerUnit / Math.max(1, product.yourPrice)) * 100).toFixed(1));
  const revenueGrowthPct = Number((((revenue30d - revenuePrev30d) / Math.max(1, revenuePrev30d)) * 100).toFixed(1));
  const unitsGrowthPct = Number((((units30d - unitsPrev30d) / Math.max(1, unitsPrev30d)) * 100).toFixed(1));

  return {
    units30d,
    revenue30d,
    profitPerUnit,
    netProfit30d,
    netMarginPct,
    revenueGrowthPct,
    unitsGrowthPct,
    returnRatePct: product.returnRatePct || 4.0,
  };
}

async function buildProductIntelligence(product) {
  const priceIntel = analyzePriceIntelligence(product, alertRules);
  const demandForecast = forecastDemand({
    salesHistory: product.salesHistory,
    currentStock: product.currentStock,
    reservedStock: product.reservedStock || 0,
    incomingPoQty: product.incomingPoQty || 0,
    leadTimeDays: product.leadTimeDays,
    moq: product.moq || 100,
    serviceLevel: product.serviceLevel,
    horizonDays: 30,
    competitorPriceDeltaPct: priceIntel.maxCompetitorDrop7dPct,
  });
  const reviewIntel = await analyzeReviewsAndListing({
    productTitle: product.title,
    marketplace: product.marketplace,
    currentBullets: product.listingBullets,
    listingImagesCount: product.listingImagesCount || 5,
    reviews: product.reviews,
    useGemini: false,
  });
  const salesMetrics = computeSalesMetrics(product);

  return {
    id: product.id,
    sku: product.sku,
    title: product.title,
    marketplace: product.marketplace,
    alsoOn: product.alsoOn || [],
    asinOrFsn: product.asinOrFsn,
    category: product.category,
    yourPrice: product.yourPrice,
    costPrice: product.costPrice,
    marketplaceFee: product.marketplaceFee || 0,
    shippingFee: product.shippingFee || 0,
    packagingCost: product.packagingCost || 0,
    adSpendPerUnit: product.adSpendPerUnit || 0,
    profitPerUnit: salesMetrics.profitPerUnit,
    netMarginPct: salesMetrics.netMarginPct,
    currency: product.currency,
    listingBullets: product.listingBullets,
    listingImagesCount: product.listingImagesCount || 5,
    listingVersions: product.listingVersions || [],
    reviews: product.reviews,
    salesMetrics,
    priceIntel,
    demandForecast,
    reviewIntel,
    aiProductInsight: '',
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, brand: 'SellerSphere AI', geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

app.get('/api/overview', async (_req, res) => {
  const full = await Promise.all(products.map(buildProductIntelligence));
  const actionCentre = buildUnifiedActions(full);
  const allAlerts = full.flatMap((p) => p.priceIntel.alerts);

  const totalRevenue30d = full.reduce((s, p) => s + p.salesMetrics.revenue30d, 0);
  const totalUnits30d = full.reduce((s, p) => s + p.salesMetrics.units30d, 0);
  const totalNetProfit30d = full.reduce((s, p) => s + p.salesMetrics.netProfit30d, 0);
  const avgReturnRatePct = Number((full.reduce((s, p) => s + p.salesMetrics.returnRatePct, 0) / full.length).toFixed(1));
  const total30dForecastUnits = full.reduce((s, p) => s + p.demandForecast.metrics.forecastedTotalDemand, 0);
  const total30dForecastRevenue = full.reduce((s, p) => s + p.demandForecast.metrics.forecastedTotalDemand * p.yourPrice, 0);
  const criticalReorders = full.filter((p) => p.demandForecast.inventory.urgency === 'CRITICAL' || p.demandForecast.inventory.urgency === 'WARNING');
  const avgListingHealth = Math.round(full.reduce((s, p) => s + p.reviewIntel.listingAudit.currentScore, 0) / full.length);

  const dailyBriefing = [
    {
      title: '30-Day Business Performance',
      detail: `₹${(totalRevenue30d / 100000).toFixed(2)}L revenue across ${totalUnits30d.toLocaleString()} units (₹${totalNetProfit30d.toLocaleString()} net contribution).`,
      tone: 'positive',
    },
    {
      title: `${criticalReorders.length} SKU(s) Need Replenishment`,
      detail: criticalReorders.length
        ? `${criticalReorders.map((c) => `${c.sku} (${c.demandForecast.inventory.daysOfCover}d cover)`).join(', ')} may stock out before supplier lead time.`
        : 'All tracked SKUs have healthy stock cover above their Reorder Point.',
      tone: criticalReorders.length ? 'warning' : 'positive',
    },
    {
      title: `${allAlerts.length} Competitor Price Alert(s)`,
      detail: allAlerts.length ? allAlerts[0].message : 'No competitor price drops exceeding your threshold.',
      tone: allAlerts.length ? 'danger' : 'positive',
    },
    {
      title: 'Top Customer Complaint Theme',
      detail: `${full[0].sku}: "${full[0].reviewIntel.complaints[0]?.topic || 'Quality'}" flagged in ${full[0].reviewIntel.complaints[0]?.affectedPct || 0}% of analyzed reviews.`,
      tone: 'info',
    },
  ];

  res.json({
    kpis: {
      trackedSkus: full.length,
      totalRevenue30d,
      totalUnits30d,
      totalNetProfit30d,
      avgReturnRatePct,
      activePriceAlerts: allAlerts.length,
      reorderActionNeeded: criticalReorders.length,
      total30dForecastUnits,
      total30dForecastRevenue,
      avgListingHealth,
    },
    dailyBriefing,
    actionCentre,
    alertRules,
    alerts: allAlerts,
    skus: full.map((p) => ({
      id: p.id,
      sku: p.sku,
      title: p.title,
      marketplace: p.marketplace,
      alsoOn: p.alsoOn,
      asinOrFsn: p.asinOrFsn,
      category: p.category,
      yourPrice: p.yourPrice,
      revenue30d: p.salesMetrics.revenue30d,
      units30d: p.salesMetrics.units30d,
      netProfit30d: p.salesMetrics.netProfit30d,
      lowestCompetitorPrice: p.priceIntel.lowestCompetitorPrice,
      pricePosition: p.priceIntel.pricePosition,
      alertCount: p.priceIntel.alerts.length,
      currentStock: p.demandForecast.inventory.currentStock,
      daysOfCover: p.demandForecast.inventory.daysOfCover,
      suggestedReorderQty: p.demandForecast.inventory.suggestedReorderQty,
      urgency: p.demandForecast.inventory.urgency,
      avgDailyDemand: p.demandForecast.metrics.avgDailyDemand,
      forecastedTotalDemand: p.demandForecast.metrics.forecastedTotalDemand,
      listingScore: p.reviewIntel.listingAudit.currentScore,
      topComplaint: p.reviewIntel.complaints[0]?.topic || 'None',
      topFeatureGap: p.reviewIntel.featureGaps[0]?.feature || 'None',
      aiProductInsight: p.aiProductInsight,
    })),
  });
});

app.get('/api/products/:id', async (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product SKU not found' });
  const full = await Promise.all(products.map(buildProductIntelligence));
  buildUnifiedActions(full);
  const intel = full.find((p) => p.id === req.params.id);
  res.json(intel);
});

app.post('/api/copilot', async (req, res) => {
  const { query, selectedSkuId } = req.body || {};
  if (!query || !String(query).trim()) {
    return res.status(400).json({ error: 'Please enter a question for SellerSphere AI Copilot.' });
  }
  const full = await Promise.all(products.map(buildProductIntelligence));
  buildUnifiedActions(full);
  const response = answerCopilotQuery(query, full, selectedSkuId);
  res.json(response);
});

app.post('/api/analyze-reviews', async (req, res) => {
  const { productTitle, marketplace, currentBullets = [], reviews = [], rawReviewsText = '', useGemini = false } = req.body || {};

  let parsedReviews = Array.isArray(reviews) ? reviews : [];
  if (!parsedReviews.length && rawReviewsText) {
    parsedReviews = rawReviewsText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter((line) => line.length > 5)
      .map((line, idx) => ({
        id: `custom-${idx + 1}`,
        source: 'Imported Review',
        rating: /\b(bad|poor|worst|broken|leak|leaks|wobble|hurt|useless|scratches|drain|disappoint|loose)\b/i.test(line) ? 2 : 4,
        title: line.slice(0, 48),
        text: line,
      }));
  }

  if (!parsedReviews.length) {
    return res.status(400).json({ error: 'Provide at least one review or raw review lines.' });
  }

  const analysis = await analyzeReviewsAndListing({
    productTitle: productTitle || 'Custom Marketplace Product',
    marketplace: marketplace || 'Amazon',
    currentBullets,
    reviews: parsedReviews,
    useGemini,
  });

  res.json(analysis);
});

app.post('/api/forecast', (req, res) => {
  const { csvText, salesHistory, currentStock = 100, leadTimeDays = 14, serviceLevel = 0.95, horizonDays = 30, competitorPriceDeltaPct = 0 } = req.body || {};
  const history = csvText ? parseSalesCsv(csvText) : salesHistory;
  if (!Array.isArray(history) || history.length < 7) {
    return res.status(400).json({ error: 'Please provide at least 7 daily rows (YYYY-MM-DD,units).' });
  }
  const result = forecastDemand({
    salesHistory: history,
    currentStock: Number(currentStock),
    leadTimeDays: Number(leadTimeDays),
    serviceLevel: Number(serviceLevel),
    horizonDays: Number(horizonDays),
    competitorPriceDeltaPct: Number(competitorPriceDeltaPct),
  });
  res.json(result);
});

app.post('/api/alerts/rules', (req, res) => {
  const { priceDropThresholdPct, undercutAlertEnabled, minMarginPct } = req.body || {};
  if (typeof priceDropThresholdPct === 'number') alertRules.priceDropThresholdPct = Math.max(1, Math.min(50, priceDropThresholdPct));
  if (typeof undercutAlertEnabled === 'boolean') alertRules.undercutAlertEnabled = undercutAlertEnabled;
  if (typeof minMarginPct === 'number') alertRules.minMarginPct = Math.max(1, Math.min(70, minMarginPct));
  res.json({ alertRules });
});

app.post('/api/products/:id/simulate-price-drop', async (req, res) => {
  const product = products.find((p) => p.id === req.params.id);
  if (!product) return res.status(404).json({ error: 'Product not found' });

  const { competitorId, dropPct = 10 } = req.body || {};
  const comp = product.competitors.find((c) => c.id === competitorId) || product.competitors[0];
  if (!comp) return res.status(400).json({ error: 'No competitors found' });

  const latest = comp.priceHistory[comp.priceHistory.length - 1];
  const newPrice = Math.max(100, Math.round(latest.price * (1 - dropPct / 100)));
  comp.priceHistory[comp.priceHistory.length - 1] = { ...latest, price: newPrice };

  const full = await Promise.all(products.map(buildProductIntelligence));
  buildUnifiedActions(full);
  res.json(full.find((p) => p.id === req.params.id));
});

app.post('/api/products/:id/reset', async (req, res) => {
  const idx = products.findIndex((p) => p.id === req.params.id);
  const seed = SEED_PRODUCTS.find((p) => p.id === req.params.id);
  if (idx === -1 || !seed) return res.status(404).json({ error: 'Product not found' });
  products[idx] = structuredClone(seed);
  const full = await Promise.all(products.map(buildProductIntelligence));
  buildUnifiedActions(full);
  res.json(full.find((p) => p.id === req.params.id));
});

app.listen(PORT, () => {
  console.log(`SellerSphere AI backend listening on http://localhost:${PORT}`);
});
