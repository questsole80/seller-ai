import React, { useState } from 'react';
import { PackageCheck, TrendingUp, UploadCloud } from 'lucide-react';
import { DemandForecast, ProductIntelligence } from '../types';
import { DemandForecastChart } from './Charts';

interface Props {
  product: ProductIntelligence;
}

const SAMPLE_CSV = `date,units
2026-11-01,24
2026-11-02,29
2026-11-03,21
2026-11-04,20
2026-11-05,23
2026-11-06,27
2026-11-07,31
2026-11-08,26
2026-11-09,32
2026-11-10,22
2026-11-11,21
2026-11-12,25
2026-11-13,29
2026-11-14,34
2026-11-15,28
2026-11-16,35`;

export const DemandForecastTab: React.FC<Props> = ({ product }) => {
  const [customForecast, setCustomForecast] = useState<DemandForecast | null>(null);
  const [csvText, setCsvText] = useState('');
  const [stock, setStock] = useState(165);
  const [leadTime, setLeadTime] = useState(15);
  const [serviceLevel, setServiceLevel] = useState(0.95);
  const [horizon, setHorizon] = useState(30);
  const [error, setError] = useState('');

  const active = customForecast || product.demandForecast;
  const { metrics, inventory } = active;

  const urgencyBadge =
    inventory.urgency === 'CRITICAL'
      ? 'badge badge-rose'
      : inventory.urgency === 'WARNING'
        ? 'badge badge-amber'
        : inventory.urgency === 'OVERSTOCK'
          ? 'badge badge-indigo'
          : 'badge badge-emerald';

  const runCustomForecast = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const resp = await fetch('/api/forecast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        csvText,
        currentStock: stock,
        leadTimeDays: leadTime,
        serviceLevel,
        horizonDays: horizon,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) {
      setError(data.error || 'Failed to run forecast');
      return;
    }
    setCustomForecast(data);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Expected {active.horizonDays}d Demand</div>
          <div className="kpi-value">{metrics.forecastedTotalDemand.toLocaleString()} units</div>
          <div className="kpi-sub">Likely range: {metrics.likelyRange} · Confidence: {active.confidence}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Avg Daily Demand</div>
          <div className="kpi-value">{metrics.avgDailyDemand} / day</div>
          <div className="kpi-sub">
            Trend: {metrics.trendDirection} ({metrics.trendPct30d >= 0 ? '+' : ''}{metrics.trendPct30d}%)
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Estimated Stockout</div>
          <div className="kpi-value">{inventory.daysOfCover} days</div>
          <div className="kpi-sub">Lead time: {inventory.leadTimeDays} days · {inventory.projectedStockoutDate}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Suggested Reorder Qty</div>
          <div className="kpi-value" style={{ color: inventory.suggestedReorderQty > 0 ? 'var(--amber)' : 'var(--emerald)' }}>
            {inventory.suggestedReorderQty.toLocaleString()} units
          </div>
          <div className="kpi-sub">
            <span className={urgencyBadge}>{inventory.urgency}</span> (MOQ {inventory.moq})
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <TrendingUp size={18} color="var(--primary)" />
            Time-Series Demand Forecast — Selected: {active.model}
          </h2>
          {customForecast && (
            <button type="button" className="btn" onClick={() => setCustomForecast(null)}>
              Reset to {product.sku}
            </button>
          )}
        </div>
        {active.stockoutDaysAdjusted > 0 && (
          <div className="bullet-item" style={{ marginBottom: '0.85rem', fontSize: '0.81rem' }}>
            <strong>Stockout-Aware Adjustment:</strong> {active.stockoutDaysAdjusted} zero-sales stockout day(s) were imputed from neighboring demand so stockouts don&apos;t falsely pull down the forecast.
          </div>
        )}
        {metrics.elasticityAppliedPct !== 0 && (
          <div className="alert-card medium" style={{ marginBottom: '0.85rem' }}>
            <div style={{ fontSize: '0.82rem' }}>
              <strong>Cross-Pillar Price Elasticity Active:</strong> Competitor price drops triggered a{' '}
              <span className="mono">{metrics.elasticityAppliedPct}%</span> demand adjustment in this forecast.
            </div>
          </div>
        )}
        <DemandForecastChart forecast={active} />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <PackageCheck size={18} color="var(--emerald)" />
              Reorder Quantity &amp; Model Comparison
            </h2>
          </div>
          <div className="table-scroll" style={{ marginBottom: '1rem' }}>
            <table>
              <tbody>
                <tr><td className="muted">Available Inventory (On-hand - Reserved + PO)</td><td className="mono" style={{ fontWeight: 700 }}>{inventory.availableInventory} units</td></tr>
                <tr><td className="muted">Safety Stock ({Math.round(inventory.serviceLevel * 100)}% Service Level)</td><td className="mono">{inventory.safetyStock} units</td></tr>
                <tr><td className="muted">Reorder Point (ROP)</td><td className="mono" style={{ fontWeight: 700, color: 'var(--amber)' }}>{inventory.reorderPoint} units</td></tr>
                <tr><td className="muted">Recommended Purchase Order</td><td className="mono" style={{ fontWeight: 700, color: 'var(--emerald)' }}>+{inventory.suggestedReorderQty} units</td></tr>
              </tbody>
            </table>
          </div>

          <div className="kpi-label" style={{ marginBottom: '0.4rem' }}>Forecast Model Benchmark (14-Day Holdout)</div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Model</th><th>MAPE</th><th>RMSE</th></tr>
              </thead>
              <tbody>
                {active.modelComparison.map((m, i) => (
                  <tr key={m.name}>
                    <td style={{ fontWeight: i === 0 ? 700 : 400 }}>{m.name} {i === 0 ? '★' : ''}</td>
                    <td className="mono">{m.mape}%</td>
                    <td className="mono">{m.rmse}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <UploadCloud size={18} color="var(--primary)" />
              Custom CSV Time-Series Forecaster
            </h2>
            <button type="button" className="btn" onClick={() => setCsvText(SAMPLE_CSV)}>
              Load Sample CSV
            </button>
          </div>
          <form onSubmit={runCustomForecast} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <textarea
              className="textarea-input mono"
              rows={5}
              placeholder="Paste daily sales CSV (YYYY-MM-DD,units)..."
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
            />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.6rem' }}>
              <label style={{ fontSize: '0.78rem' }}>
                <span className="muted" style={{ display: 'block', marginBottom: 4 }}>Current Stock</span>
                <input className="text-input" type="number" value={stock} onChange={(e) => setStock(Number(e.target.value))} style={{ inlineSize: '100%' }} />
              </label>
              <label style={{ fontSize: '0.78rem' }}>
                <span className="muted" style={{ display: 'block', marginBottom: 4 }}>Lead Time (days)</span>
                <input className="text-input" type="number" value={leadTime} onChange={(e) => setLeadTime(Number(e.target.value))} style={{ inlineSize: '100%' }} />
              </label>
              <label style={{ fontSize: '0.78rem' }}>
                <span className="muted" style={{ display: 'block', marginBottom: 4 }}>Service Level</span>
                <select className="select-input" value={serviceLevel} onChange={(e) => setServiceLevel(Number(e.target.value))} style={{ inlineSize: '100%' }}>
                  <option value={0.9}>90%</option>
                  <option value={0.95}>95%</option>
                  <option value={0.99}>99%</option>
                </select>
              </label>
              <label style={{ fontSize: '0.78rem' }}>
                <span className="muted" style={{ display: 'block', marginBottom: 4 }}>Horizon (days)</span>
                <select className="select-input" value={horizon} onChange={(e) => setHorizon(Number(e.target.value))} style={{ inlineSize: '100%' }}>
                  <option value={14}>14 days</option>
                  <option value={30}>30 days</option>
                  <option value={60}>60 days</option>
                </select>
              </label>
            </div>
            {error && <div style={{ color: 'var(--rose)', fontSize: '0.82rem' }}>{error}</div>}
            <div>
              <button type="submit" className="btn btn-primary" disabled={!csvText.trim()}>
                Run Forecast &amp; Reorder Plan
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
