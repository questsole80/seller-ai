import React, { useState } from 'react';
import { Calculator, Sparkles } from 'lucide-react';
import { ProductIntelligence } from '../types';
import { DemandForecastChart, PriceHistoryChart, ScoreRing, SentimentBarChart } from './Charts';

interface Props {
  product: ProductIntelligence;
  onJumpTab: (tab: 'reviews' | 'forecast' | 'pricing' | 'copilot') => void;
}

export const ProductIntelligenceTab: React.FC<Props> = ({ product, onJumpTab }) => {
  const { salesMetrics, demandForecast, priceIntel, reviewIntel } = product;
  const [simPrice, setSimPrice] = useState(product.yourPrice);

  // Sync simulated price when product changes
  React.useEffect(() => {
    setSimPrice(product.yourPrice);
  }, [product.id, product.yourPrice]);

  const unitExpenses =
    product.costPrice +
    product.marketplaceFee +
    product.shippingFee +
    product.packagingCost +
    product.adSpendPerUnit;
  const simProfitPerUnit = simPrice - unitExpenses;
  const simMarginPct = Number(((simProfitPerUnit / Math.max(1, simPrice)) * 100).toFixed(1));
  const currentTotalProfit = salesMetrics.profitPerUnit * salesMetrics.units30d;
  const requiredUnitsForSameProfit =
    simProfitPerUnit > 0 ? Math.ceil(currentTotalProfit / simProfitPerUnit) : Infinity;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Unified Header Card */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
              <span className="badge badge-indigo mono">{product.sku}</span>
              <span className="badge badge-slate">{product.marketplace} {product.alsoOn.length ? `· ${product.alsoOn.join(', ')}` : ''}</span>
              <span className={`badge ${demandForecast.inventory.urgency === 'CRITICAL' ? 'badge-rose' : demandForecast.inventory.urgency === 'WARNING' ? 'badge-amber' : 'badge-emerald'}`}>
                {demandForecast.inventory.daysOfCover}d Stock Cover
              </span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>{product.title}</h2>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="btn" onClick={() => onJumpTab('reviews')}>Listing &amp; Reviews</button>
            <button type="button" className="btn" onClick={() => onJumpTab('forecast')}>Forecast &amp; Reorder</button>
            <button type="button" className="btn" onClick={() => onJumpTab('pricing')}>Price Tracker</button>
            <button type="button" className="btn btn-primary" onClick={() => onJumpTab('copilot')}>
              <Sparkles size={14} /> Ask Copilot
            </button>
          </div>
        </div>

        <div className="kpi-grid" style={{ marginTop: '1rem' }}>
          <div className="bullet-item">
            <div className="kpi-label">30-Day Revenue</div>
            <div className="kpi-value" style={{ fontSize: '1.25rem' }}>₹{salesMetrics.revenue30d.toLocaleString()}</div>
            <div className="kpi-sub">{salesMetrics.units30d} units ({salesMetrics.unitsGrowthPct >= 0 ? '+' : ''}{salesMetrics.unitsGrowthPct}%)</div>
          </div>
          <div className="bullet-item">
            <div className="kpi-label">30-Day Forecast</div>
            <div className="kpi-value" style={{ fontSize: '1.25rem' }}>{demandForecast.metrics.forecastedTotalDemand} units</div>
            <div className="kpi-sub">Range: {demandForecast.metrics.likelyRange} ({demandForecast.confidence})</div>
          </div>
          <div className="bullet-item">
            <div className="kpi-label">Current Price vs Rival</div>
            <div className="kpi-value" style={{ fontSize: '1.25rem' }}>₹{product.yourPrice}</div>
            <div className="kpi-sub">Lowest rival: ₹{priceIntel.lowestCompetitorPrice} ({priceIntel.pricePosition})</div>
          </div>
          <div className="bullet-item">
            <div className="kpi-label">Inventory &amp; Reorder</div>
            <div className="kpi-value" style={{ fontSize: '1.25rem' }}>{demandForecast.inventory.daysOfCover} days</div>
            <div className="kpi-sub">Suggested order: {demandForecast.inventory.suggestedReorderQty} units</div>
          </div>
        </div>

        {/* Unified AI Product Insight */}
        <div className="alert-card medium" style={{ marginTop: '1rem' }}>
          <div style={{ fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Sparkles size={15} /> Unified AI Product Insight
          </div>
          <div style={{ fontSize: '0.85rem' }}>{product.aiProductInsight}</div>
        </div>
      </div>

      {/* Charts: Forecast + Competitor Price History */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Demand Forecast ({demandForecast.model})</h3>
            <span className="badge badge-indigo">MAPE {demandForecast.metrics.mape}%</span>
          </div>
          <DemandForecastChart forecast={demandForecast} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Competitor Price History</h3>
            <span className="badge badge-slate">Floor ₹{priceIntel.floorPrice}</span>
          </div>
          <PriceHistoryChart
            competitors={priceIntel.competitors}
            yourPrice={priceIntel.yourPrice}
            floorPrice={priceIntel.floorPrice}
          />
        </div>
      </div>

      {/* Feature Sentiment + Profit & Price Simulator */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Feature-Wise Review Sentiment &amp; Gaps</h3>
            <ScoreRing score={reviewIntel.listingAudit.currentScore} label="Listing" size={64} />
          </div>
          <SentimentBarChart items={reviewIntel.featureSentiment} />
          {reviewIntel.aiSummary && (
            <div style={{ marginTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.8rem' }}>
              <div className="bullet-item">
                <strong style={{ color: 'var(--emerald)' }}>What Customers Love</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem' }}>
                  {reviewIntel.aiSummary.whatCustomersLove.slice(0, 3).map((l, i) => <li key={i}>{l}</li>)}
                </ul>
              </div>
              <div className="bullet-item">
                <strong style={{ color: 'var(--rose)' }}>What Customers Dislike</strong>
                <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.1rem' }}>
                  {reviewIntel.aiSummary.whatCustomersDislike.slice(0, 3).map((d, i) => <li key={i}>{d}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Calculator size={17} color="var(--primary)" />
              Profit &amp; Price Simulation Calculator
            </h3>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <label style={{ fontSize: '0.83rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.35rem' }}>
                <span>Simulate Selling Price:</span>
                <strong className="mono">₹{simPrice} (Current: ₹{product.yourPrice})</strong>
              </div>
              <input
                type="range"
                min={Math.max(100, Math.round(unitExpenses * 0.85))}
                max={Math.round(product.yourPrice * 1.4)}
                value={simPrice}
                onChange={(e) => setSimPrice(Number(e.target.value))}
                style={{ inlineSize: '100%' }}
              />
            </label>

            <div className="table-scroll">
              <table>
                <tbody>
                  <tr><td className="muted">Product Cost (COGS)</td><td className="mono">₹{product.costPrice}</td></tr>
                  <tr><td className="muted">Marketplace Fees + Shipping + Packaging</td><td className="mono">₹{product.marketplaceFee + product.shippingFee + product.packagingCost}</td></tr>
                  <tr><td className="muted">Ad Spend / Unit</td><td className="mono">₹{product.adSpendPerUnit}</td></tr>
                  <tr>
                    <td style={{ fontWeight: 600 }}>Simulated Net Contribution / Unit</td>
                    <td className="mono" style={{ fontWeight: 700, color: simProfitPerUnit > 0 ? 'var(--emerald)' : 'var(--rose)' }}>
                      ₹{simProfitPerUnit} ({simMarginPct}%)
                    </td>
                  </tr>
                  <tr>
                    <td className="muted">Units needed for same 30d profit</td>
                    <td className="mono">
                      {Number.isFinite(requiredUnitsForSameProfit) ? `${requiredUnitsForSameProfit} units (vs ${salesMetrics.units30d})` : 'Unprofitable'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
