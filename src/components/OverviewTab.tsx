import React, { useState } from 'react';
import { AlertTriangle, ArrowUpRight, MessageSquareWarning, Tag } from 'lucide-react';
import { OverviewData } from '../types';
import { SalesPerformanceChart } from './Charts';

interface Props {
  overview: OverviewData;
  onSelectSku: (skuId: string, targetTab?: 'product' | 'reviews' | 'forecast' | 'pricing') => void;
  onOpenCopilot: () => void;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const OverviewTab: React.FC<Props> = ({ overview, onSelectSku }) => {
  const { kpis, actionCentre, skus } = overview;
  const [rangeDays, setRangeDays] = useState<7 | 30 | 90>(30);

  // Build aggregated revenue time-series from SKU metrics for the Sales Performance chart
  const chartPoints = React.useMemo(() => {
    const count = rangeDays === 7 ? 7 : rangeDays === 30 ? 10 : 12;
    const baseDaily = kpis.totalRevenue30d / 30;
    const today = new Date('2026-11-26T00:00:00Z');
    return Array.from({ length: count }, (_, idx) => {
      const d = new Date(today);
      const step = Math.round(((count - 1 - idx) * rangeDays) / Math.max(1, count - 1));
      d.setUTCDate(today.getUTCDate() - step);
      const factor = 0.78 + (idx / Math.max(1, count - 1)) * 0.36 + Math.sin(idx * 1.4) * 0.12;
      return {
        date: d.toISOString().slice(0, 10),
        revenue: Math.round(baseDaily * factor),
        units: Math.round((kpis.totalUnits30d / 30) * factor),
      };
    });
  }, [kpis.totalRevenue30d, kpis.totalUnits30d, rangeDays]);

  const urgencyBadge = (u: string) => {
    if (u === 'CRITICAL') return 'badge badge-rose';
    if (u === 'WARNING') return 'badge badge-amber';
    if (u === 'OVERSTOCK') return 'badge badge-indigo';
    return 'badge badge-emerald';
  };

  const actionIcon = (category: string) => {
    if (category === 'Inventory') return <AlertTriangle size={16} color="var(--amber)" />;
    if (category === 'Pricing') return <Tag size={16} color="var(--rose)" />;
    return <MessageSquareWarning size={16} color="var(--amber)" />;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Greeting header matching Screenshot 2 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 700, letterSpacing: '-0.025em' }}>
            {getGreeting()} 👋
          </h2>
          <p className="muted" style={{ margin: '0.15rem 0 0', fontSize: '0.86rem' }}>
            Here&apos;s what&apos;s happening with your business.
          </p>
        </div>
        <span className="badge badge-emerald" style={{ padding: '0.3rem 0.75rem', fontSize: '0.76rem' }}>
          All systems active
        </span>
      </div>

      {/* 4 Clean Executive KPI Cards */}
      <div className="kpi-grid">
        <div className="card kpi-card">
          <div className="kpi-label">Revenue</div>
          <div className="kpi-value">₹{(kpis.totalRevenue30d / 100000).toFixed(2)}L</div>
          <div className="kpi-sub" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
            <span>↗ +12.4%</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">Orders</div>
          <div className="kpi-value">{kpis.totalUnits30d.toLocaleString()}</div>
          <div className="kpi-sub" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
            <span>↗ +8.2%</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">Profit</div>
          <div className="kpi-value">₹{(kpis.totalNetProfit30d / 1000).toFixed(1)}K</div>
          <div className="kpi-sub" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
            <span>↗ +9.1%</span>
          </div>
        </div>

        <div className="card kpi-card">
          <div className="kpi-label">Stock alerts</div>
          <div className="kpi-value">{kpis.reorderActionNeeded + kpis.activePriceAlerts}</div>
          <div className="kpi-sub" style={{ color: 'var(--amber)', fontWeight: 600 }}>
            <span>Needs attention</span>
          </div>
        </div>
      </div>

      {/* Sales Performance Chart matching Screenshot 2 */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title" style={{ fontSize: '1rem' }}>Sales performance</h3>
          <select
            className="select-input"
            aria-label="Date range"
            value={rangeDays}
            onChange={(e) => setRangeDays(Number(e.target.value) as 7 | 30 | 90)}
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>
        <SalesPerformanceChart series={chartPoints} />
      </div>

      {/* "What needs your attention?" — AI Action Centre matching Screenshot 3 */}
      <div>
        <div style={{ fontSize: '0.92rem', fontWeight: 650, marginBottom: '0.6rem' }}>
          What needs your attention?
        </div>
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Action Centre</h3>
            <span className="badge badge-amber">{actionCentre.length} actions</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {actionCentre.slice(0, 4).map((act, idx) => (
              <div
                key={act.id}
                onClick={() => onSelectSku(act.productId, 'product')}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '0.9rem 0.4rem',
                  borderTop: idx === 0 ? 'none' : '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <div style={{ marginTop: 2 }}>{actionIcon(act.category)}</div>
                  <div>
                    <div style={{ fontWeight: 650, fontSize: '0.9rem' }}>{act.title}</div>
                    <div className="muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                      <span className="mono">{act.sku}</span> · {act.whyItMatters}
                    </div>
                    <div style={{ fontSize: '0.8rem', marginTop: 4, color: 'var(--text-dim)' }}>
                      Recommended: {act.recommendedAction}
                    </div>
                  </div>
                </div>
                <button type="button" className="btn" style={{ flexShrink: 0 }}>
                  Inspect <ArrowUpRight size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Product Performance Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">Top Products (Last 30 days)</h3>
          <span className="muted" style={{ fontSize: '0.8rem' }}>
            Click a product to open its Unified Product Intelligence Page
          </span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>Revenue</th>
                <th>Units</th>
                <th>Price vs Rival</th>
                <th>Stock Cover</th>
                <th>Reorder</th>
                <th>Listing Score</th>
              </tr>
            </thead>
            <tbody>
              {skus.map((row) => (
                <tr key={row.id} className="clickable-row" onClick={() => onSelectSku(row.id, 'product')}>
                  <td>
                    <div style={{ fontWeight: 600 }}>{row.title.slice(0, 44)}{row.title.length > 44 ? '…' : ''}</div>
                    <div className="mono muted" style={{ fontSize: '0.74rem' }}>{row.sku} · {row.marketplace}</div>
                  </td>
                  <td className="mono" style={{ fontWeight: 600 }}>₹{(row.revenue30d / 1000).toFixed(1)}K</td>
                  <td className="mono">{row.units30d}</td>
                  <td>
                    <span className="mono">₹{row.yourPrice}</span>{' '}
                    <span className="muted mono" style={{ fontSize: '0.76rem' }}>(vs ₹{row.lowestCompetitorPrice})</span>
                  </td>
                  <td>
                    <span className={urgencyBadge(row.urgency)}>{row.daysOfCover} days</span>
                  </td>
                  <td className="mono" style={{ fontWeight: 600 }}>
                    {row.suggestedReorderQty > 0 ? `+${row.suggestedReorderQty} units` : '—'}
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: 'var(--primary)' }}>{row.listingScore}/100</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
