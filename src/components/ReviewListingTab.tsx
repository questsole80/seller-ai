import React, { useState } from 'react';
import { Check, Copy, History, Image as ImageIcon, Lightbulb, MessageSquareWarning, Sparkles } from 'lucide-react';
import { ProductIntelligence, ReviewIntel } from '../types';
import { ScoreRing } from './Charts';

interface Props {
  product: ProductIntelligence;
}

const SAMPLE_CUSTOM_REVIEWS = `Attractive design and keeps water cold, but the lid leaks after a few days when kept in a bag.
Steel material feels premium, however the closing mechanism stopped working tightly.
Difficult to clean the inner cap ring; needs a removable silicone seal.
Very lightweight and portable for gym and office commute.`;

export const ReviewListingTab: React.FC<Props> = ({ product }) => {
  const [customTitle, setCustomTitle] = useState('');
  const [customMarketplace, setCustomMarketplace] = useState<'Amazon' | 'Flipkart'>('Amazon');
  const [rawReviews, setRawReviews] = useState('');
  const [customResult, setCustomResult] = useState<ReviewIntel | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const activeIntel = customResult || product.reviewIntel;
  const { sentimentBreakdown, emotionalTones, aiSummary, listingAudit } = activeIntel;

  const handleAnalyzeCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawReviews.trim()) return;
    setLoading(true);
    try {
      const resp = await fetch('/api/analyze-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productTitle: customTitle || 'Custom Marketplace Product',
          marketplace: customMarketplace,
          rawReviewsText: rawReviews,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setCustomResult(data);
      }
    } finally {
      setLoading(false);
    }
  };

  const copyText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Sentiment Distribution</div>
          <div className="kpi-value" style={{ fontSize: '1.15rem' }}>
            <span style={{ color: 'var(--emerald)' }}>{sentimentBreakdown.positivePct}% Pos</span> ·{' '}
            <span style={{ color: 'var(--rose)' }}>{sentimentBreakdown.negativePct}% Neg</span>
          </div>
          <div className="kpi-sub">
            {sentimentBreakdown.neutralPct}% Neutral · {sentimentBreakdown.mixedPct}% Mixed ({activeIntel.reviewCount} reviews)
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Listing Quality Score (Rule-Based)</div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            {listingAudit.currentScore} <span className="muted" style={{ fontSize: '1rem' }}>→ {listingAudit.projectedScore}/100</span>
          </div>
          <div className="kpi-sub">Title {listingAudit.subScores.titleQuality} · Keywords {listingAudit.subScores.keywordCoverage} · Images {listingAudit.subScores.imageQuality}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Dominant Emotional Tone</div>
          <div className="kpi-value" style={{ fontSize: '1.25rem' }}>
            {emotionalTones[0]?.tone || 'Satisfied'} ({emotionalTones[0]?.pct || 0}%)
          </div>
          <div className="kpi-sub">
            {emotionalTones.slice(1, 3).map((t) => `${t.tone} ${t.pct}%`).join(' · ')}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Top Complaint Theme</div>
          <div className="kpi-value" style={{ fontSize: '1.1rem', color: 'var(--rose)' }}>
            {activeIntel.complaints[0]?.topic || 'None'}
          </div>
          <div className="kpi-sub">{activeIntel.complaints[0]?.affectedPct || 0}% of reviews affected</div>
        </div>
      </div>

      {/* AI Review Summary + Complaints & Feature Gaps */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <MessageSquareWarning size={18} color="var(--rose)" />
              AI Review Summary &amp; Complaints
            </h2>
            {customResult && (
              <button type="button" className="btn" onClick={() => setCustomResult(null)}>
                Reset to {product.sku}
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '0.9rem' }}>
            <div className="bullet-item">
              <strong style={{ color: 'var(--emerald)', fontSize: '0.82rem' }}>What Customers Love</strong>
              <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.05rem', fontSize: '0.8rem' }}>
                {aiSummary.whatCustomersLove.slice(0, 3).map((l, i) => <li key={i}>{l}</li>)}
              </ul>
            </div>
            <div className="bullet-item">
              <strong style={{ color: 'var(--rose)', fontSize: '0.82rem' }}>What Customers Dislike</strong>
              <ul style={{ margin: '0.3rem 0 0', paddingLeft: '1.05rem', fontSize: '0.8rem' }}>
                {aiSummary.whatCustomersDislike.slice(0, 3).map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {activeIntel.complaints.map((c) => (
              <div key={c.topic} className="bullet-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.3rem' }}>
                  <strong>{c.topic}</strong>
                  <span className={`badge ${c.severity === 'High' ? 'badge-rose' : c.severity === 'Medium' ? 'badge-amber' : 'badge-slate'}`}>
                    {c.severity} · {c.frequency} mentions ({c.affectedPct}%)
                  </span>
                </div>
                {c.sampleComplaints.map((q, idx) => (
                  <div key={idx} className="muted" style={{ fontSize: '0.79rem', fontStyle: 'italic' }}>“{q}”</div>
                ))}
              </div>
            ))}
          </div>

          <h3 style={{ fontSize: '0.88rem', marginTop: '1rem', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Lightbulb size={15} color="var(--amber)" /> Discovered Feature Gaps &amp; Improvements
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {activeIntel.featureGaps.map((g) => (
              <div key={g.feature} className="bullet-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.6rem' }}>
                <span>{g.feature}</span>
                <span className={`badge ${g.impact === 'High' ? 'badge-emerald' : 'badge-indigo'}`}>{g.impact} Impact</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Sparkles size={18} color="var(--primary)" />
              AI Listing Optimizer &amp; Score Breakdown
            </h2>
            <ScoreRing score={listingAudit.currentScore} label="Quality" size={72} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem', marginBottom: '1rem' }}>
            <div className="bullet-item"><div className="kpi-label">Title</div><strong className="mono">{listingAudit.subScores.titleQuality}/100</strong></div>
            <div className="bullet-item"><div className="kpi-label">Keywords</div><strong className="mono">{listingAudit.subScores.keywordCoverage}/100</strong></div>
            <div className="bullet-item"><div className="kpi-label">Images</div><strong className="mono">{listingAudit.subScores.imageQuality}/100</strong></div>
            <div className="bullet-item"><div className="kpi-label">Feature Clarity</div><strong className="mono">{listingAudit.subScores.featureClarity}/100</strong></div>
            <div className="bullet-item"><div className="kpi-label">Concerns Addressed</div><strong className="mono">{listingAudit.subScores.concernsAddressed}/100</strong></div>
          </div>

          <div style={{ marginBottom: '0.9rem' }}>
            <div className="kpi-label" style={{ marginBottom: '0.3rem' }}>Optimized SEO Title</div>
            <div className="bullet-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
              <span style={{ fontWeight: 600 }}>{listingAudit.optimizedTitle}</span>
              <button type="button" className="btn" onClick={() => copyText(listingAudit.optimizedTitle, 999)}>
                {copiedIdx === 999 ? <Check size={14} /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '0.9rem' }}>
            <div className="kpi-label" style={{ marginBottom: '0.3rem' }}>Review-Driven Bullet Points</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {listingAudit.suggestedBullets.map((bullet, idx) => (
                <div key={idx} className="bullet-item" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.6rem' }}>
                  <span>{bullet}</span>
                  <button type="button" className="btn" onClick={() => copyText(bullet, idx)}>
                    {copiedIdx === idx ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '0.9rem' }}>
            <div className="kpi-label" style={{ marginBottom: '0.3rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <ImageIcon size={14} /> Visual &amp; Image Recommendations
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.82rem' }}>
              {listingAudit.imageRecommendations.map((rec, i) => <li key={i}>{rec}</li>)}
            </ul>
          </div>

          <div>
            <div className="kpi-label" style={{ marginBottom: '0.3rem' }}>Suggested Search Keywords</div>
            <div className="pill-list">
              {listingAudit.backendKeywords.map((kw) => (
                <span key={kw} className="badge badge-indigo mono">{kw}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Listing Version History + Custom Review Import */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <History size={17} color="var(--primary)" />
              Listing Version History
            </h2>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Version</th><th>Date</th><th>Conversion</th><th>Status</th></tr>
              </thead>
              <tbody>
                {product.listingVersions.map((v) => (
                  <tr key={v.version}>
                    <td style={{ fontWeight: 600 }}>{v.version}</td>
                    <td className="mono muted">{v.date}</td>
                    <td className="mono">{v.conversionRate}%</td>
                    <td><span className={`badge ${v.status === 'Published' ? 'badge-emerald' : 'badge-slate'}`}>{v.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Import / Paste Reviews (Amazon or Flipkart)</h2>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setCustomTitle('ThermoCore 1L Stainless Steel Water Bottle');
                setRawReviews(SAMPLE_CUSTOM_REVIEWS);
              }}
            >
              Load Sample Reviews
            </button>
          </div>
          <form onSubmit={handleAnalyzeCustom} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <input
                className="text-input"
                style={{ flex: '1 1 220px' }}
                placeholder="Product Title or ASIN/FSN"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
              />
              <select
                className="select-input"
                value={customMarketplace}
                onChange={(e) => setCustomMarketplace(e.target.value as 'Amazon' | 'Flipkart')}
              >
                <option value="Amazon">Amazon India</option>
                <option value="Flipkart">Flipkart</option>
              </select>
            </div>
            <textarea
              className="textarea-input"
              rows={3}
              placeholder="Paste customer or competitor reviews (one per line)..."
              value={rawReviews}
              onChange={(e) => setRawReviews(e.target.value)}
            />
            <div>
              <button type="submit" className="btn btn-primary" disabled={loading || !rawReviews.trim()}>
                <Sparkles size={15} />
                {loading ? 'Analyzing...' : 'Analyze Reviews & Generate Listing'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
