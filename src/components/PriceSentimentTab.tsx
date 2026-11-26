import React, { useState } from 'react';
import { BellRing, Flame, RotateCcw, SlidersHorizontal, TrendingDown } from 'lucide-react';
import { AlertRules, ProductIntelligence } from '../types';
import { PriceHistoryChart, SentimentBarChart } from './Charts';

interface Props {
  product: ProductIntelligence;
  alertRules: AlertRules;
  onSimulatePriceDrop: (competitorId: string, dropPct: number) => Promise<void>;
  onResetProduct: () => Promise<void>;
  onUpdateRules: (rules: AlertRules) => Promise<void>;
}

export const PriceSentimentTab: React.FC<Props> = ({
  product,
  alertRules,
  onSimulatePriceDrop,
  onResetProduct,
  onUpdateRules,
}) => {
  const { priceIntel, reviewIntel } = product;
  const [dropThreshold, setDropThreshold] = useState(alertRules.priceDropThresholdPct);
  const [minMargin, setMinMargin] = useState(alertRules.minMarginPct);
  const [undercutEnabled, setUndercutEnabled] = useState(alertRules.undercutAlertEnabled);
  const [busy, setBusy] = useState(false);

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onUpdateRules({
        priceDropThresholdPct: dropThreshold,
        minMarginPct: minMargin,
        undercutAlertEnabled: undercutEnabled,
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Your Listing Price</div>
          <div className="kpi-value">₹{priceIntel.yourPrice}</div>
          <div className="kpi-sub">Gross Margin: {priceIntel.yourMarginPct}% (Floor ₹{priceIntel.floorPrice})</div>
        </div>
        <div className="card">
          <div className="kpi-label">Lowest Competitor Price</div>
          <div className="kpi-value" style={{ color: priceIntel.lowestCompetitorPrice < priceIntel.yourPrice ? 'var(--rose)' : 'var(--emerald)' }}>
            ₹{priceIntel.lowestCompetitorPrice}
          </div>
          <div className="kpi-sub">Position: {priceIntel.pricePosition}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Max 7d Competitor Drop</div>
          <div className="kpi-value" style={{ color: 'var(--amber)' }}>{priceIntel.maxCompetitorDrop7dPct}%</div>
          <div className="kpi-sub">{priceIntel.alerts.length} active alert(s) on this SKU</div>
        </div>
        <div className="card">
          <div className="kpi-label">Overall Feature Sentiment</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>{reviewIntel.overallSentimentScore}/100</div>
          <div className="kpi-sub">Across {reviewIntel.featureSentiment.length} tracked product aspects</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <TrendingDown size={18} color="var(--rose)" />
            30-Day Competitor Price History &amp; Margin Floor
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {priceIntel.competitors[0] && (
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onSimulatePriceDrop(priceIntel.competitors[0].id, 12)}
              >
                <Flame size={14} /> Simulate Rival -12% Price Drop
              </button>
            )}
            <button type="button" className="btn" onClick={onResetProduct}>
              <RotateCcw size={14} /> Reset Prices
            </button>
          </div>
        </div>
        <PriceHistoryChart
          competitors={priceIntel.competitors}
          yourPrice={priceIntel.yourPrice}
          floorPrice={priceIntel.floorPrice}
        />
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <BellRing size={18} color="var(--rose)" />
              Competitor Comparison &amp; Price Alerts
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginBottom: '1rem' }}>
            {priceIntel.alerts.length === 0 ? (
              <div className="muted" style={{ fontSize: '0.84rem' }}>No alerts triggered under current threshold rules.</div>
            ) : (
              priceIntel.alerts.map((a) => (
                <div key={a.id} className={`alert-card ${a.severity === 'MEDIUM' ? 'medium' : ''}`}>
                  <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{a.message}</div>
                  <div style={{ fontSize: '0.8rem' }}>
                    <strong>Recommended:</strong> {a.recommendedAction}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Competitor</th>
                  <th>Price</th>
                  <th>7d</th>
                  <th>Rating</th>
                  <th>Main Weakness</th>
                  <th>Listing</th>
                </tr>
              </thead>
              <tbody>
                {priceIntel.competitors.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      <div className="muted" style={{ fontSize: '0.73rem' }}>{c.marketplace}</div>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>₹{c.currentPrice}</td>
                    <td className="mono" style={{ color: c.drop7dPct < 0 ? 'var(--rose)' : 'var(--emerald)' }}>
                      {c.drop7dPct > 0 ? `+${c.drop7dPct}%` : `${c.drop7dPct}%`}
                    </td>
                    <td className="mono">{c.rating}★</td>
                    <td style={{ fontSize: '0.8rem' }}>{c.mainWeakness}</td>
                    <td className="mono">{c.listingScore}/100</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Feature-Level Review Sentiment</h2>
            </div>
            <SentimentBarChart items={reviewIntel.featureSentiment} />
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">
                <SlidersHorizontal size={17} color="var(--primary)" />
                Price Drop Alert Rules
              </h2>
            </div>
            <form onSubmit={handleSaveRules} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
                <label style={{ fontSize: '0.8rem' }}>
                  <span className="muted" style={{ display: 'block', marginBottom: 4 }}>Price Drop Threshold (%)</span>
                  <input
                    className="text-input"
                    type="number"
                    min={1}
                    max={50}
                    value={dropThreshold}
                    onChange={(e) => setDropThreshold(Number(e.target.value))}
                    style={{ inlineSize: '100%' }}
                  />
                </label>
                <label style={{ fontSize: '0.8rem' }}>
                  <span className="muted" style={{ display: 'block', marginBottom: 4 }}>Min Gross Margin Floor (%)</span>
                  <input
                    className="text-input"
                    type="number"
                    min={5}
                    max={70}
                    value={minMargin}
                    onChange={(e) => setMinMargin(Number(e.target.value))}
                    style={{ inlineSize: '100%' }}
                  />
                </label>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={undercutEnabled}
                  onChange={(e) => setUndercutEnabled(e.target.checked)}
                />
                Alert whenever a competitor prices below my listing price
              </label>
              <div>
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving...' : 'Save Alert Rules'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
