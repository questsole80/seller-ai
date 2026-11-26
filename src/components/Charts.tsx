import React, { useState } from 'react';
import { CompetitorSummary, DemandForecast, FeatureSentiment } from '../types';

export const SalesPerformanceChart: React.FC<{
  series: { date: string; revenue: number; units: number }[];
}> = ({ series }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  if (!series.length) return null;

  const width = 820;
  const height = 250;
  const pad = { top: 20, right: 24, bottom: 32, left: 56 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = series.map((s) => s.revenue);
  const minV = Math.floor(Math.min(...values) * 0.85);
  const maxV = Math.ceil(Math.max(...values) * 1.08);

  const xFor = (i: number) => pad.left + (i / Math.max(1, series.length - 1)) * innerW;
  const yFor = (v: number) => pad.top + innerH - ((v - minV) / Math.max(1, maxV - minV)) * innerH;

  const linePath = series
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yFor(pt.revenue)}`)
    .join(' ');

  const areaPath = `${linePath} L ${xFor(series.length - 1)} ${height - pad.bottom} L ${xFor(0)} ${height - pad.bottom} Z`;
  const hovered = hoverIdx !== null ? series[hoverIdx] : null;

  return (
    <div className="chart-wrap">
      {hoverIdx !== null && hovered && (
        <div
          className="chart-tooltip"
          style={{
            left: `${Math.min(78, Math.max(8, ((xFor(hoverIdx) / width) * 100) - 6))}%`,
            right: 'auto',
            top: '14px',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 2 }}>{hovered.date}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ inlineSize: 8, blockSize: 8, borderRadius: '50%', background: '#3b82f6', display: 'inline-block' }} />
            <span style={{ color: '#cbd5e1' }}>Revenue</span>
            <strong className="mono">₹{(hovered.revenue / 1000).toFixed(1)}K</strong>
          </div>
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label="Sales performance chart">
        <defs>
          <linearGradient id="salesBlueGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2563eb" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const val = Math.round(minV + (maxV - minV) * t);
          const y = yFor(val);
          return (
            <g key={t}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--border)" />
              <text x={pad.left - 10} y={y + 4} textAnchor="end" fill="var(--text-dim)" fontSize="11">
                ₹{(val / 1000).toFixed(1)}K
              </text>
            </g>
          );
        })}

        {hoverIdx !== null && (
          <line x1={xFor(hoverIdx)} y1={pad.top} x2={xFor(hoverIdx)} y2={height - pad.bottom} stroke="var(--border-strong)" />
        )}

        <path d={areaPath} fill="url(#salesBlueGrad)" />
        <path d={linePath} fill="none" stroke="#1d4ed8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        {series.map((pt, i) => (
          <g key={pt.date}>
            <circle
              cx={xFor(i)}
              cy={yFor(pt.revenue)}
              r={hoverIdx === i ? 5.5 : 3.5}
              fill={hoverIdx === i ? '#1d4ed8' : '#334155'}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
            <rect
              x={xFor(i) - innerW / series.length / 2}
              y={pad.top}
              width={innerW / series.length}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          </g>
        ))}

        {series.map((pt, i) => {
          const step = Math.max(1, Math.floor(series.length / 6));
          if (i % step !== 0 && i !== series.length - 1) return null;
          return (
            <text key={pt.date} x={xFor(i)} y={height - 8} textAnchor="middle" fill="var(--text-dim)" fontSize="11">
              {pt.date.slice(5)}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

export const Sparkline: React.FC<{ values: number[]; color?: string }> = ({ values, color = '#4f46e5' }) => {
  if (values.length < 2) return null;
  const w = 72;
  const h = 24;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = Math.max(1, max - min);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - min) / range) * (h - 4)}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <polyline fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
};

export const ScoreRing: React.FC<{ score: number; label?: string; size?: number }> = ({
  score,
  label = 'Score',
  size = 86,
}) => {
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.max(0, Math.min(100, score)) / 100) * circ;
  const color = score >= 80 ? 'var(--emerald)' : score >= 65 ? 'var(--primary)' : 'var(--amber)';

  return (
    <div style={{ position: 'relative', inlineSize: size, blockSize: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div>
          <div className="mono" style={{ fontWeight: 700, fontSize: '1.05rem', lineHeight: 1 }}>{score}</div>
          <div style={{ fontSize: '0.62rem', color: 'var(--text-dim)', marginTop: 2 }}>{label}</div>
        </div>
      </div>
    </div>
  );
};

export const DemandForecastChart: React.FC<{ forecast: DemandForecast }> = ({ forecast }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const history = forecast.historyWithFit.slice(-45);
  const future = forecast.forecastSeries;

  const combined = [
    ...history.map((h) => ({
      date: h.date,
      actual: h.actualUnits,
      predicted: null as number | null,
      lower: null as number | null,
      upper: null as number | null,
    })),
    ...future.map((f) => ({
      date: f.date,
      actual: null as number | null,
      predicted: f.predictedUnits,
      lower: f.lowerBound,
      upper: f.upperBound,
    })),
  ];

  const width = 760;
  const height = 240;
  const pad = { top: 18, right: 20, bottom: 32, left: 42 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxVal = Math.max(
    10,
    ...combined.map((d) => Math.max(d.actual ?? 0, d.upper ?? 0, d.predicted ?? 0))
  ) * 1.12;

  const xFor = (i: number) => pad.left + (i / Math.max(1, combined.length - 1)) * innerW;
  const yFor = (v: number) => pad.top + innerH - (v / maxVal) * innerH;

  const actualPoints = combined
    .map((d, i) => (d.actual !== null ? { i, val: d.actual } : null))
    .filter((x): x is { i: number; val: number } => x !== null);

  const actualPath = actualPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(p.i)} ${yFor(p.val)}`)
    .join(' ');

  const actualAreaPath = actualPoints.length > 1
    ? `${actualPath} L ${xFor(actualPoints[actualPoints.length - 1].i)} ${height - pad.bottom} L ${xFor(actualPoints[0].i)} ${height - pad.bottom} Z`
    : '';

  const forecastPoints = combined
    .map((d, i) => (d.predicted !== null ? { i, d } : null))
    .filter((x): x is { i: number; d: typeof combined[0] } => x !== null);

  const forecastPath = forecastPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(p.i)} ${yFor(p.d.predicted!)}`)
    .join(' ');

  const ciAreaPath =
    forecastPoints.length > 1
      ? [
          ...forecastPoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(p.i)} ${yFor(p.d.upper!)}`),
          ...forecastPoints.slice().reverse().map((p) => `L ${xFor(p.i)} ${yFor(p.d.lower!)}`),
          'Z',
        ].join(' ')
      : '';

  const splitX = xFor(history.length - 1);
  const hovered = hoverIdx !== null ? combined[hoverIdx] : null;

  return (
    <div className="chart-wrap">
      {hoverIdx !== null && hovered && (
        <div className="chart-tooltip mono">
          <strong>{hovered.date}</strong> ·{' '}
          {hovered.actual !== null
            ? `${hovered.actual} units sold`
            : `${hovered.predicted} expected (${hovered.lower}–${hovered.upper})`}
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label="Demand forecast chart">
        <defs>
          <linearGradient id="histGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75, 1].map((t) => {
          const val = Math.round(maxVal * t);
          const y = yFor(val);
          return (
            <g key={t}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fill="var(--text-dim)" fontSize="11">
                {val}
              </text>
            </g>
          );
        })}

        <line x1={splitX} y1={pad.top} x2={splitX} y2={height - pad.bottom} stroke="var(--text-dim)" strokeDasharray="4 4" />
        <text x={splitX + 6} y={pad.top + 12} fill="var(--text-muted)" fontSize="11">
          Forecast →
        </text>

        {actualAreaPath && <path d={actualAreaPath} fill="url(#histGrad)" />}
        {ciAreaPath && <path d={ciAreaPath} fill="rgba(8, 145, 178, 0.14)" />}
        {actualPath && <path d={actualPath} fill="none" stroke="#4f46e5" strokeWidth="2.4" strokeLinecap="round" />}
        {forecastPath && <path d={forecastPath} fill="none" stroke="#0891b2" strokeWidth="2.4" strokeDasharray="6 4" />}

        {combined.map((d, i) => (
          <rect
            key={d.date}
            x={xFor(i) - innerW / combined.length / 2}
            y={pad.top}
            width={innerW / combined.length}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
          />
        ))}

        {hoverIdx !== null && hovered && (
          <g>
            <line x1={xFor(hoverIdx)} y1={pad.top} x2={xFor(hoverIdx)} y2={height - pad.bottom} stroke="var(--text-muted)" strokeWidth="1" />
            <circle
              cx={xFor(hoverIdx)}
              cy={yFor(hovered.actual ?? hovered.predicted ?? 0)}
              r="5"
              fill={hovered.actual !== null ? '#4f46e5' : '#0891b2'}
              stroke="var(--bg-card)"
              strokeWidth="2"
            />
          </g>
        )}

        <text x={pad.left} y={height - 8} fill="var(--text-dim)" fontSize="11">{combined[0]?.date}</text>
        <text x={splitX} y={height - 8} textAnchor="middle" fill="var(--text-dim)" fontSize="11">{history[history.length - 1]?.date}</text>
        <text x={width - pad.right} y={height - 8} textAnchor="end" fill="var(--text-dim)" fontSize="11">{combined[combined.length - 1]?.date}</text>
      </svg>

      <div style={{ display: 'flex', gap: '1.1rem', color: 'var(--text-muted)', marginTop: '0.45rem', fontSize: '0.78rem', flexWrap: 'wrap' }}>
        <span><strong style={{ color: '#4f46e5' }}>━━</strong> Historical Units</span>
        <span><strong style={{ color: '#0891b2' }}>┅┅</strong> Predicted Demand</span>
        <span><strong style={{ color: 'rgba(8,145,178,0.5)' }}>■</strong> Prediction Interval</span>
      </div>
    </div>
  );
};

const COMP_COLORS = ['#dc2626', '#d97706', '#059669', '#7c3aed'];

export const PriceHistoryChart: React.FC<{
  competitors: CompetitorSummary[];
  yourPrice: number;
  floorPrice: number;
}> = ({ competitors, yourPrice, floorPrice }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hiddenIds, setHiddenIds] = useState<Record<string, boolean>>({});
  const dates = competitors[0]?.priceHistory.map((p) => p.date) || [];
  if (!dates.length) return null;

  const visibleComps = competitors.filter((c) => !hiddenIds[c.id]);

  const width = 760;
  const height = 230;
  const pad = { top: 18, right: 20, bottom: 32, left: 52 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const allPrices = [
    yourPrice,
    floorPrice,
    ...visibleComps.flatMap((c) => c.priceHistory.map((p) => p.price)),
  ];
  const minP = Math.floor(Math.min(...allPrices) * 0.9);
  const maxP = Math.ceil(Math.max(...allPrices) * 1.06);

  const xFor = (i: number) => pad.left + (i / Math.max(1, dates.length - 1)) * innerW;
  const yFor = (p: number) => pad.top + innerH - ((p - minP) / Math.max(1, maxP - minP)) * innerH;

  return (
    <div className="chart-wrap">
      {hoverIdx !== null && (
        <div className="chart-tooltip mono">
          <strong>{dates[hoverIdx]}</strong> ·{' '}
          {visibleComps.map((c) => `${c.name.split(' ')[0]} ₹${c.priceHistory[hoverIdx]?.price}`).join(' · ')}
        </div>
      )}

      <svg viewBox={`0 0 ${width} ${height}`} className="chart-svg" role="img" aria-label="Competitor price history chart">
        {[0, 0.33, 0.66, 1].map((t) => {
          const val = Math.round(minP + (maxP - minP) * t);
          const y = yFor(val);
          return (
            <g key={t}>
              <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
              <text x={pad.left - 8} y={y + 4} textAnchor="end" fill="var(--text-dim)" fontSize="11">
                ₹{val}
              </text>
            </g>
          );
        })}

        <line x1={pad.left} y1={yFor(yourPrice)} x2={width - pad.right} y2={yFor(yourPrice)} stroke="#4f46e5" strokeWidth="2" strokeDasharray="6 4" />
        <line x1={pad.left} y1={yFor(floorPrice)} x2={width - pad.right} y2={yFor(floorPrice)} stroke="var(--text-dim)" strokeWidth="1.2" strokeDasharray="2 3" />

        {competitors.map((comp, cIdx) => {
          if (hiddenIds[comp.id]) return null;
          const path = comp.priceHistory
            .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${xFor(i)} ${yFor(pt.price)}`)
            .join(' ');
          return <path key={comp.id} d={path} fill="none" stroke={COMP_COLORS[cIdx % COMP_COLORS.length]} strokeWidth="2.3" strokeLinecap="round" />;
        })}

        {dates.map((d, i) => (
          <rect
            key={d}
            x={xFor(i) - innerW / dates.length / 2}
            y={pad.top}
            width={innerW / dates.length}
            height={innerH}
            fill="transparent"
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
          />
        ))}

        {hoverIdx !== null && (
          <line x1={xFor(hoverIdx)} y1={pad.top} x2={xFor(hoverIdx)} y2={height - pad.bottom} stroke="var(--text-muted)" strokeWidth="1" />
        )}

        <text x={pad.left} y={height - 8} fill="var(--text-dim)" fontSize="11">{dates[0]}</text>
        <text x={width - pad.right} y={height - 8} textAnchor="end" fill="var(--text-dim)" fontSize="11">{dates[dates.length - 1]}</text>
      </svg>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.45rem', fontSize: '0.77rem', color: 'var(--text-muted)' }}>
        <span><strong style={{ color: '#4f46e5' }}>┅┅</strong> Your Price (₹{yourPrice})</span>
        <span><strong style={{ color: 'var(--text-dim)' }}>···</strong> Margin Floor (₹{floorPrice})</span>
        {competitors.map((c, idx) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setHiddenIds((prev) => ({ ...prev, [c.id]: !prev[c.id] }))}
            style={{
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              opacity: hiddenIds[c.id] ? 0.4 : 1,
              color: 'inherit',
            }}
          >
            <strong style={{ color: COMP_COLORS[idx % COMP_COLORS.length] }}>━━</strong> {c.name.split('(')[0].trim()}
          </button>
        ))}
      </div>
    </div>
  );
};

export const SentimentBarChart: React.FC<{ items: FeatureSentiment[] }> = ({ items }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {items.map((item) => {
        const color =
          item.sentimentScore >= 65 ? 'var(--emerald)' : item.sentimentScore >= 45 ? 'var(--amber)' : 'var(--rose)';
        return (
          <div key={item.aspect}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.83rem', marginBottom: '0.3rem' }}>
              <span style={{ fontWeight: 600 }}>{item.aspect}</span>
              <span className="mono" style={{ color, fontWeight: 600 }}>
                {item.positivePct}% Pos / {item.negativePct}% Neg
              </span>
            </div>
            <div style={{ inlineSize: '100%', blockSize: '8px', background: 'var(--bg-subtle)', borderRadius: '999px', overflow: 'hidden', display: 'flex' }}>
              <div style={{ inlineSize: `${item.positivePct}%`, blockSize: '100%', background: 'var(--emerald)' }} />
              <div style={{ inlineSize: `${item.negativePct}%`, blockSize: '100%', background: 'var(--rose)' }} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
