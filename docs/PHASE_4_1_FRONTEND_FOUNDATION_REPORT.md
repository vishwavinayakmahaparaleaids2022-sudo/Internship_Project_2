# Phase 4.1 — Frontend Foundation, Design System & Executive Dashboard

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Phase:** 4.1 — Frontend Foundation  
**Date:** November 2026  
**Status:** ✅ Complete  

---

## 1. Objective

Build the frontend foundation, application shell, reusable design system, API integration layer, and a fully functional Executive Dashboard that renders real data from the existing FastAPI backend.

---

## 2. Technology Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Next.js (App Router) | 16.4.6 |
| Language | TypeScript | 5.x (strict) |
| Styling | Tailwind CSS | 4.x |
| Charts | Recharts | 2.x |
| Icons | Lucide React | Latest |
| HTTP Client | Axios | 1.x |
| Runtime | Node.js | 24.x |

---

## 3. Architecture

### 3.1 Directory Structure

```
frontend/
├── app/
│   ├── layout.tsx              # Root layout (AppShell, fonts, metadata)
│   ├── page.tsx                # Executive Dashboard (/)
│   ├── globals.css             # Global styles, dark theme, scrollbar
│   ├── sales/page.tsx          # Placeholder
│   ├── products/page.tsx       # Placeholder
│   ├── customers/page.tsx      # Placeholder
│   ├── inventory/page.tsx      # Placeholder
│   ├── shipping/page.tsx       # Placeholder
│   ├── returns/page.tsx        # Placeholder
│   └── intelligence/page.tsx   # Placeholder
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx         # Collapsible navigation sidebar
│   │   ├── Topbar.tsx          # Sticky header bar
│   │   └── AppShell.tsx        # Layout orchestrator
│   ├── dashboard/
│   │   ├── KPICard.tsx         # Reusable KPI metric card
│   │   ├── SalesTrendChart.tsx  # Monthly sales area chart
│   │   ├── CategoryPerformance.tsx  # Category bar chart
│   │   ├── TopProductsTable.tsx # Top 10 products data table
│   │   ├── InventoryHealth.tsx  # Inventory mini-stats grid
│   │   ├── ShippingPerformance.tsx  # Shipping mini-stats grid
│   │   └── ReturnsSummary.tsx   # Returns mini-stats grid
│   └── ui/
│       ├── PageHeader.tsx      # Page title + status indicator
│       ├── SectionHeader.tsx   # Section title + action slot
│       ├── StatusBadge.tsx     # Semantic color-coded badge
│       ├── LoadingSkeleton.tsx  # Pulse animation placeholders
│       ├── ErrorState.tsx      # Error + retry button
│       └── EmptyState.tsx      # Empty/placeholder state
├── hooks/
│   └── useApiData.ts           # Generic fetch hook with loading/error/retry
├── lib/
│   ├── api/
│   │   ├── client.ts           # Axios instance (base URL, timeout, interceptors)
│   │   ├── analytics.ts        # Analytics API functions (11 endpoints)
│   │   ├── inventory.ts        # Inventory risk API functions
│   │   └── intelligence.ts     # Intelligence API functions
│   └── utils/
│       └── formatting.ts       # Currency (₹), number, percent, date formatters
├── types/
│   └── api.ts                  # TypeScript interfaces matching backend schemas
├── .env.local                  # Local environment variables
└── .env.example                # Documented env template
```

### 3.2 Design System

- **Palette:** Deep navy/slate enterprise theme (slate-900, slate-800, slate-950)
- **Accent Colors:** Blue-400 (primary), Emerald-400 (success), Amber-400 (warning), Red-400 (danger)
- **Charts:** Monochromatic blue/indigo/violet palette — no rainbow charts
- **Typography:** Geist Sans (variable font), tracking-tight headings
- **Animations:** Pulse skeleton loaders, smooth sidebar collapse transitions
- **Responsiveness:** 2-col mobile, 3-col tablet, 6-col desktop KPI grid

---

## 4. Executive Dashboard — Data Sources

| Dashboard Section | API Endpoint | Key Metrics |
|---|---|---|
| KPI Cards | `GET /api/v1/analytics/overview` | Revenue ₹14,519,959 · 750 orders · 2,174 units · AOV ₹19,360 · 66.8% delivery · 3.73% returns |
| Sales Trend | `GET /api/v1/analytics/sales/monthly` | Monthly gross sales area chart |
| Category Performance | `GET /api/v1/analytics/sales/category` | Horizontal bar chart by sport category |
| Top Products | `GET /api/v1/analytics/sales/top-products` | Top 10 products by gross revenue |
| Inventory Health | `GET /api/v1/analytics/inventory/overview` + `GET /api/v1/inventory/risk/overview` | Stock units, low-stock SKUs, out-of-stock, reorder needs |
| Shipping Performance | `GET /api/v1/analytics/shipping/overview` | Total shipments, on-time rate, delayed, avg delay |
| Returns Summary | `GET /api/v1/analytics/returns` | 28 returned orders, 3.73% rate, returned sales value ₹630,493 |
| Backend Status | `GET /api/v1/health` | API connectivity indicator with version badge |

**Data Integrity:** All dashboard values are real API responses from the SQLite database. No fabricated metrics, no fake growth percentages, no hardcoded values.

---

## 5. Section-Level Error Handling

Each dashboard section independently fetches its data via the `useApiData` hook:
- **Loading state:** Animated pulse skeleton placeholders
- **Error state:** Error message + "Retry" button — one failed endpoint does not break the entire dashboard
- **Empty state:** Clean placeholder message

---

## 6. Navigation & Routes

| Route | Status | Description |
|-------|--------|-------------|
| `/` | ✅ Live | Executive Dashboard with real data |
| `/sales` | 🔲 Placeholder | "Coming in Phase 4.2" |
| `/products` | 🔲 Placeholder | "Coming in Phase 4.2" |
| `/customers` | 🔲 Placeholder | "Coming in Phase 4.2" |
| `/inventory` | 🔲 Placeholder | "Coming in Phase 4.2" |
| `/shipping` | 🔲 Placeholder | "Coming in Phase 4.2" |
| `/returns` | 🔲 Placeholder | "Coming in Phase 4.2" |
| `/intelligence` | 🔲 Placeholder | "Coming in Phase 4.2" |

**Sidebar Navigation Groups:** OVERVIEW → ANALYTICS → OPERATIONS → INTELLIGENCE

---

## 7. Build & Verification

| Check | Result |
|-------|--------|
| `npx tsc --noEmit` | ✅ 0 errors |
| `npm run build` | ✅ All 9 routes compiled (33.7s compile + 9.3s TypeScript + 2.7s static gen) |
| Backend tests (`pytest`) | ✅ 99/99 passing — zero regressions |
| Backend modifications | None required — CORS was already configured (`allow_origins=["*"]`) |

---

## 8. Setup Instructions

```bash
# Backend (from project root)
uvicorn backend.app.main:app --reload

# Frontend (separate terminal)
cd frontend
cp .env.example .env.local   # Already configured for localhost:8000
npm install
npm run dev                  # → http://localhost:3000
```

---

## 9. What Was NOT Built (Phase 4.2+)

- Full Sales Analytics dashboard page
- Full Products catalog page with demand tiers
- Full Customer segmentation page
- Full Inventory management page with SCM rules
- Full Shipping & logistics page
- Full Returns analysis page
- Full Intelligence & ML governance page
- Frontend testing suite (Jest/Vitest)
- State management (Zustand) — not needed at current scale
- Authentication or user management

---

## 10. Constraints Observed

1. ✅ No backend business logic modified
2. ✅ No database schema changes
3. ✅ No ML model modifications
4. ✅ No fabricated data or fake growth percentages
5. ✅ Currency formatted as INR (₹) throughout
6. ✅ Section-level error isolation implemented
7. ✅ All 99 backend tests still passing
8. ✅ Dark enterprise design palette (no rainbow/gradient excess)
