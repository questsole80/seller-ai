import { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Bot,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Command,
  FileText,
  LayoutDashboard,
  LineChart,
  Menu,
  MessageSquareText,
  Moon,
  PackageCheck,
  Search,
  Sparkles,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { AlertRules, OverviewData, ProductIntelligence } from './types';
import { OverviewTab } from './components/OverviewTab';
import { ProductIntelligenceTab } from './components/ProductIntelligenceTab';
import { ReviewListingTab } from './components/ReviewListingTab';
import { DemandForecastTab } from './components/DemandForecastTab';
import { PriceSentimentTab } from './components/PriceSentimentTab';
import { CopilotTab } from './components/CopilotTab';

type TabKey =
  | 'overview'
  | 'product'
  | 'reviews'
  | 'listing'
  | 'sales'
  | 'forecast'
  | 'pricing'
  | 'inventory'
  | 'copilot';

export function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [selectedSkuId, setSelectedSkuId] = useState<string>('sku-steel-bottle');
  const [productDetail, setProductDetail] = useState<ProductIntelligence | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fetchOverview = useCallback(async () => {
    const resp = await fetch('/api/overview');
    if (!resp.ok) throw new Error('Failed to load overview');
    const data: OverviewData = await resp.json();
    setOverview(data);
    return data;
  }, []);

  const fetchProduct = useCallback(async (skuId: string) => {
    const resp = await fetch(`/api/products/${skuId}`);
    if (!resp.ok) throw new Error('Failed to load product intelligence');
    const data: ProductIntelligence = await resp.json();
    setProductDetail(data);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        await Promise.all([fetchOverview(), fetchProduct(selectedSkuId)]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to connect to SellerSphere backend');
      } finally {
        setLoading(false);
      }
    })();
  }, [fetchOverview, fetchProduct, selectedSkuId]);

  const handleSelectSku = (skuId: string, targetTab?: 'product' | 'reviews' | 'forecast' | 'pricing') => {
    setSelectedSkuId(skuId);
    if (targetTab) setActiveTab(targetTab);
    setMobileNavOpen(false);
  };

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
  };

  const handleSimulatePriceDrop = async (competitorId: string, dropPct: number) => {
    const resp = await fetch(`/api/products/${selectedSkuId}/simulate-price-drop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ competitorId, dropPct }),
    });
    if (resp.ok) {
      const updated = await resp.json();
      setProductDetail(updated);
      await fetchOverview();
      showToast(`Simulated -${dropPct}% competitor price drop`);
    }
  };

  const handleResetProduct = async () => {
    const resp = await fetch(`/api/products/${selectedSkuId}/reset`, { method: 'POST' });
    if (resp.ok) {
      const updated = await resp.json();
      setProductDetail(updated);
      await fetchOverview();
      showToast('Prices reset to baseline snapshot');
    }
  };

  const handleUpdateRules = async (rules: AlertRules) => {
    const resp = await fetch('/api/alerts/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rules),
    });
    if (resp.ok) {
      await Promise.all([fetchOverview(), fetchProduct(selectedSkuId)]);
      showToast('Alert rules updated');
    }
  };

  const filteredCmdSkus = (overview?.skus || []).filter(
    (s) =>
      s.title.toLowerCase().includes(cmdQuery.toLowerCase()) ||
      s.sku.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="brand" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div className="brand-icon">
              <Sparkles size={19} />
            </div>
            <div>
              <h1>SellerSphere</h1>
              <span>AI Intelligence</span>
            </div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn btn"
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', padding: 4 }}
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          <button type="button" className={`nav-btn ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => switchTab('overview')}>
            <LayoutDashboard size={16} /> Overview
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'product' ? 'active' : ''}`} onClick={() => switchTab('product')}>
            <Boxes size={16} /> Products
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'reviews' ? 'active' : ''}`} onClick={() => switchTab('reviews')}>
            <MessageSquareText size={16} /> Review Intelligence
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'listing' ? 'active' : ''}`} onClick={() => switchTab('listing')}>
            <FileText size={16} /> Listing Optimizer
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'sales' ? 'active' : ''}`} onClick={() => switchTab('sales')}>
            <LineChart size={16} /> Sales Analytics
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'forecast' ? 'active' : ''}`} onClick={() => switchTab('forecast')}>
            <TrendingUp size={16} /> Demand Forecast
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'pricing' ? 'active' : ''}`} onClick={() => switchTab('pricing')}>
            <BellRing size={16} /> Competitor Tracker
            {overview && overview.kpis.activePriceAlerts > 0 && (
              <span className="nav-badge">{overview.kpis.activePriceAlerts}</span>
            )}
          </button>
          <button type="button" className={`nav-btn ${activeTab === 'inventory' ? 'active' : ''}`} onClick={() => switchTab('inventory')}>
            <PackageCheck size={16} /> Inventory Planner
          </button>

          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', marginBlock: '0.45rem' }} />

          <button type="button" className={`nav-btn ${activeTab === 'copilot' ? 'active' : ''}`} onClick={() => switchTab('copilot')}>
            <Bot size={16} /> AI Copilot
          </button>
        </nav>

        <div
          style={{
            marginTop: 'auto',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            padding: '0.65rem 0.7rem',
            borderRadius: '10px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <div
            style={{
              inlineSize: 32,
              blockSize: 32,
              borderRadius: '50%',
              background: '#1e293b',
              display: 'grid',
              placeItems: 'center',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: '#e2e8f0',
              flexShrink: 0,
            }}
          >
            SS
          </div>
          <div style={{ minInlineSize: 0 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#f8fafc' }}>My Workspace</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--sidebar-muted)' }}>Growth plan</div>
          </div>
          <ChevronDown size={14} color="#94a3b8" style={{ marginInlineStart: 'auto' }} />
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flex: '1 1 280px' }}>
            <button
              type="button"
              className="btn mobile-menu-btn"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={16} />
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setCmdOpen(true)}
              style={{
                flex: '0 1 340px',
                justifyContent: 'space-between',
                color: 'var(--text-dim)',
                fontWeight: 400,
                background: 'var(--bg-subtle)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Search size={14} /> Search products, SKUs, or insights...
              </span>
              <span className="mono" style={{ fontSize: '0.72rem' }}><Command size={11} style={{ verticalAlign: 'middle' }} />K</span>
            </button>
          </div>

          <div className="sku-selector-wrap">
            {overview && (
              <select
                id="sku-select"
                className="select-input"
                aria-label="Active Product SKU"
                value={selectedSkuId}
                onChange={(e) => setSelectedSkuId(e.target.value)}
              >
                {overview.skus.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.sku} — {s.title.slice(0, 30)}…
                  </option>
                ))}
              </select>
            )}

            {overview && overview.kpis.activePriceAlerts > 0 && (
              <button type="button" className="btn btn-danger" onClick={() => setActiveTab('pricing')}>
                <BellRing size={14} /> {overview.kpis.activePriceAlerts} Alerts
              </button>
            )}

            <button
              type="button"
              className="btn"
              onClick={() => setDarkMode((d) => !d)}
              aria-label="Toggle theme"
              title="Toggle Light / Dark mode"
            >
              {darkMode ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>

        <section className="content-body">
          {error && (
            <div className="alert-card">
              <strong>Connection Error:</strong> {error}
            </div>
          )}

          {loading || !overview || !productDetail ? (
            <div className="card muted">Loading SellerSphere AI intelligence…</div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewTab
                  overview={overview}
                  onSelectSku={handleSelectSku}
                  onOpenCopilot={() => setActiveTab('copilot')}
                />
              )}
              {activeTab === 'product' && (
                <ProductIntelligenceTab
                  product={productDetail}
                  onJumpTab={(t) => setActiveTab(t)}
                />
              )}
              {(activeTab === 'reviews' || activeTab === 'listing') && (
                <ReviewListingTab product={productDetail} />
              )}
              {(activeTab === 'sales' || activeTab === 'forecast' || activeTab === 'inventory') && (
                <DemandForecastTab product={productDetail} />
              )}
              {activeTab === 'pricing' && (
                <PriceSentimentTab
                  product={productDetail}
                  alertRules={overview.alertRules}
                  onSimulatePriceDrop={handleSimulatePriceDrop}
                  onResetProduct={handleResetProduct}
                  onUpdateRules={handleUpdateRules}
                />
              )}
              {activeTab === 'copilot' && <CopilotTab product={productDetail} />}
            </>
          )}
        </section>
      </main>

      {toastMsg && (
        <div className="toast" role="status">
          <CheckCircle2 size={16} color="#10b981" />
          <span>{toastMsg}</span>
        </div>
      )}

      {cmdOpen && (
        <div className="modal-backdrop" onClick={() => setCmdOpen(false)}>
          <div className="cmd-palette" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid var(--border)' }}>
              <input
                autoFocus
                className="text-input"
                style={{ inlineSize: '100%', border: 'none', padding: 0, boxShadow: 'none' }}
                placeholder="Search products or SKUs..."
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
              />
            </div>
            <div style={{ maxBlockSize: '280px', overflowY: 'auto', padding: '0.5rem' }}>
              {filteredCmdSkus.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="btn"
                  style={{ inlineSize: '100%', justifyContent: 'space-between', border: 'none', marginBottom: '0.2rem' }}
                  onClick={() => {
                    handleSelectSku(s.id, 'product');
                    setCmdOpen(false);
                    setCmdQuery('');
                  }}
                >
                  <span><strong>{s.sku}</strong> — {s.title.slice(0, 44)}</span>
                  <span className="badge badge-indigo">Unified View</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
