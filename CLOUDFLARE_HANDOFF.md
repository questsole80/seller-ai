# SellerSphere AI — Cloudflare Deployment & `buildingshop` Data Handoff

> **Project Directory:** `C:\Users\sanja\.gemini\antigravity\scratch\sellerpulse-ai`  
> **Tagline:** *Know your market. Predict your sales. Grow your business.*  
> **Target Environment:** Cloudflare Workers (Frontend Static Assets + API Worker) connected to existing **`buildingshop`** Cloudflare cloud data (D1 / R2 / KV).

---

## 1. Current Application Inventory

The application is a unified 4-system e-commerce seller intelligence platform (Amazon & Flipkart) with a React + TypeScript + Vite frontend and a pure-ESM Node.js/Express backend.

### Frontend (`src/`)
- **Entry & Shell:** `src/App.tsx`, `src/index.css`, `src/types.ts`
- **Views:**
  - `src/components/OverviewTab.tsx` — Executive KPIs, Sales Performance chart, AI Action Centre (*"What needs your attention?"*), Top Products table
  - `src/components/ProductIntelligenceTab.tsx` — Unified Product Intelligence page + Profit & Price Simulation Calculator
  - `src/components/ReviewListingTab.tsx` — Review Sentiment, Emotional Tones, Feature Gaps, Rule-Based Listing Quality Score, Listing Version History
  - `src/components/DemandForecastTab.tsx` — Multi-model Forecasting (Holt-Winters 7d / Exponential Smoothing / Moving Average), Stockout-aware imputation, Reorder Quantity & ROP calculator, CSV uploader
  - `src/components/PriceSentimentTab.tsx` — 30-day Competitor Price History, Price-Drop & Undercut Alert Rules, Feature-Level Sentiment
  - `src/components/CopilotTab.tsx` — Grounded AI Seller Copilot chat
  - `src/components/Charts.tsx` — Custom SVG charts (`SalesPerformanceChart`, `DemandForecastChart`, `PriceHistoryChart`, `SentimentBarChart`, `ScoreRing`, `Sparkline`)

### Backend Engines (`server/`)
All four intelligence engines are **pure JavaScript** (no native Node.js binary dependencies; `reviewAnalyzer.js` uses standard `fetch` for optional Gemini API calls), making them **100% compatible with Cloudflare Workers**:
- `server/engines/reviewAnalyzer.js` — Aspect-based NLP, sentiment & emotional tone, complaint clustering, feature gaps, rule-based listing score, optional `GEMINI_API_KEY` enhancement
- `server/engines/demandForecaster.js` — Moving Average, Exponential Smoothing, Holt-Winters 7-day Seasonal, stockout-day imputation, Safety Stock & Reorder Point (ROP)
- `server/engines/priceIntelligence.js` — 30d competitor price tracking, margin floor, price-drop & undercut alert rules
- `server/engines/copilotEngine.js` — Grounded Q&A and cross-pillar action synthesis (`buildUnifiedActions`, `answerCopilotQuery`)
- `server/index.js` — Current Express REST API (`/api/health`, `/api/overview`, `/api/products/:id`, `/api/copilot`, `/api/analyze-reviews`, `/api/forecast`, `/api/alerts/rules`, `/api/products/:id/simulate-price-drop`, `/api/products/:id/reset`)
- `server/data/seedData.js` — Mock catalog (`SB-100`, `SP-ANC-402`, `SP-ERG-118`, `SP-LIT-209`) to be replaced/augmented by **`buildingshop`** data.

---

## 2. Target Cloudflare Architecture (Connecting `buildingshop`)

```text
Browser ──▶ Cloudflare Worker (Static Assets from dist/ + /api/* Hono Router)
                ├──▶ Existing `buildingshop` D1 Database (Products, Orders, Prices, Reviews, Alerts)
                ├──▶ Existing `buildingshop` R2 Bucket (CSV/Excel imports, PDF/CSV exports)
                ├──▶ Cloudflare KV (Cached SP-API LWA tokens & forecast snapshots)
                └──▶ Cron Trigger (Periodic Amazon SP-API / Flipkart sync & alert checks)
```

### Recommended `wrangler.jsonc` Template
Create `wrangler.jsonc` in the project root and fill in your existing `buildingshop` IDs:

```jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "sellersphere-ai",
  "main": "worker/index.ts",
  "compatibility_date": "2026-11-01",
  "compatibility_flags": ["nodejs_compat"],
  "assets": {
    "directory": "./dist",
    "binding": "ASSETS",
    "not_found_handling": "single-page-application"
  },
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "buildingshop",
      "database_id": "<YOUR_EXISTING_BUILDINGSHOP_D1_ID>"
    }
  ],
  "r2_buckets": [
    {
      "binding": "STORAGE",
      "bucket_name": "<YOUR_EXISTING_BUILDINGSHOP_R2_BUCKET>"
    }
  ],
  "kv_namespaces": [
    {
      "binding": "CACHE",
      "id": "<YOUR_KV_NAMESPACE_ID>"
    }
  ],
  "triggers": {
    "crons": ["0 */6 * * *"]
  }
}
```

---

## 3. Secrets & Environment Variables (Cloudflare Workers)

Never put API keys in `wrangler.jsonc` or `src/`. Store them as Worker Secrets:

```bash
# Amazon SP-API (India: A21TJRUUN4KGV / EU endpoint)
npx wrangler secret put SP_API_CLIENT_ID
npx wrangler secret put SP_API_CLIENT_SECRET
npx wrangler secret put SP_API_REFRESH_TOKEN

# Optional: Gemini AI for enhanced review & listing copy
npx wrangler secret put GEMINI_API_KEY
```

---

## 4. Mapping `buildingshop` Data to SellerSphere AI

When inspecting your existing `buildingshop` D1 database, map your existing tables/queries to the data shape expected by the 4 engines:

| SellerSphere AI Field | Source in `buildingshop` / Marketplace | Used By |
|---|---|---|
| `sku`, `title`, `yourPrice`, `costPrice`, `currentStock`, `leadTimeDays` | `buildingshop` products / inventory table | All 4 engines |
| `salesHistory` (`[{ date, units, inStock }]`) | `buildingshop` daily orders aggregated by SKU | `demandForecaster.js` |
| `competitors[].priceHistory` (`[{ date, price }]`) | `buildingshop` price snapshots / SP-API Pricing | `priceIntelligence.js` |
| `reviews` (`[{ rating, title, text, date, source }]`) | `buildingshop` imported/permitted reviews | `reviewAnalyzer.js` |

### Suggested Additional D1 Tables (if not already in `buildingshop`)
```sql
CREATE TABLE IF NOT EXISTS price_snapshots (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  competitor_name TEXT NOT NULL,
  marketplace TEXT NOT NULL,
  price REAL NOT NULL,
  captured_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS forecasts (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  forecast_date TEXT NOT NULL,
  predicted_units REAL NOT NULL,
  lower_bound REAL NOT NULL,
  upper_bound REAL NOT NULL,
  model_name TEXT NOT NULL,
  generated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL,
  type TEXT NOT NULL,
  severity TEXT NOT NULL,
  message TEXT NOT NULL,
  recommended_action TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Step-by-Step Handoff Checklist for Next Session

1. **Discover existing `buildingshop` resources on Cloudflare:**
   ```bash
   npx wrangler whoami
   npx wrangler d1 list
   npx wrangler r2 bucket list
   npx wrangler kv namespace list
   ```
2. **Inspect `buildingshop` D1 schema:**
   ```bash
   npx wrangler d1 execute buildingshop --remote --command "SELECT name, sql FROM sqlite_master WHERE type='table';"
   ```
3. **Create Worker API entrypoint (`worker/index.ts` or `worker/index.js`):**
   - Install `hono` (`npm install hono`) and port the routes from `server/index.js`.
   - Import the existing engines directly from `server/engines/*.js`.
   - Replace `SEED_PRODUCTS` reads with D1 queries against `env.DB` (`buildingshop`).
4. **Build & Deploy:**
   ```bash
   npm run build
   npx wrangler deploy
   ```
5. **Verify:**
   - Run `npm test` (5/5 engine tests) before deploying.
   - Hit `https://<your-worker>.workers.dev/api/health` and `/api/overview` to confirm live `buildingshop` data is flowing into all 4 modules.
