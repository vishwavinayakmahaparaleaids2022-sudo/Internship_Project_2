# Phase 4.2.1 — Sales Analytics Audit & Implementation Planning Report

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Phase:** 4.2.1 — Sales Analytics Audit & Implementation Planning  
**Role:** Senior Data Engineer, Analytics Architect & Frontend Architect  
**Date:** November 2026  
**Status:** ✅ Complete (Audit & Planning Only — No Code Modified)  

---

## 1. Executive Summary

Phase 4.1 established the production frontend foundation, design system, and the primary Executive Dashboard (`/`), successfully reconciled and verified against the SQLite relational database (`data/database/sports_retail.db`).

The objective of **Phase 4.2.1** is to perform a comprehensive audit of the backend analytics services, database structures, API schemas, and frontend UI primitives to design a robust, mathematically sound implementation plan for **Phase 4.2 — Sales Analytics** (`/sales`).

### Key Audit Conclusions:
1. **Mathematical Invariant & Zero Double-Counting:** In the client dataset, each order line in `orders` ($N=750$) maps to exactly one customer, one product SKU, one sport category, one brand, and one payment method. Category, brand, payment method, and monthly order sums each reconcile perfectly to **750 orders** and **₹14,519,959.00 gross revenue**.
2. **High API Coverage:** Over 85% of the proposed Sales Analytics features are directly supported by existing, fully tested endpoints in `backend/app/api/v1/analytics/sales.py` and `backend/app/api/v1/demand.py`.
3. **Identified Minor API Gaps:**
   - Dedicated Brand Sales route: Brand performance is currently served via `GET /api/v1/demand/brands`. To maintain REST API symmetry with `/analytics/sales/category`, Phase 4.2.2 can optionally introduce `GET /api/v1/analytics/sales/brand` or consume `/demand/brands`.
   - Top Products Sort Criterion: `GET /api/v1/analytics/sales/top-products` currently supports `sort_by="revenue"` and `sort_by="quantity"`. Adding `sort_by="orders"` provides full three-dimensional ranking.
4. **Data Horizon Governance:** The dataset spans exactly 243 calendar days (Jan 1, 2026 to Aug 31, 2026). Without prior year (2025) data, Year-over-Year (YoY) metrics are mathematically impossible. Trend analysis is governed strictly as 8-month sequential Month-over-Month (MoM) observations.

---

## 2. Existing Architecture Inspection

### 2.1 Backend Analytics Services (`backend/app/services/analytics/`)
- `sales_service.py`:
  - `get_monthly_sales(db)`: Aggregates `order_date` via SQLite `strftime('%Y-%m')` $\rightarrow$ orders, units, gross sales.
  - `get_category_sales(db)`: Joins `Product` on `Order.product_id` $\rightarrow$ category orders, units, gross sales, % contribution.
  - `get_top_products(db, limit, sort_by)`: Ranks products by `gross_revenue` or `quantity_sold`.
  - `get_payment_method_sales(db)`: Aggregates by `payment_method` $\rightarrow$ orders, gross sales, % contribution.
- `overview_service.py`:
  - `get_overview_kpis(db)`: Returns total orders (750), gross sales (₹14.52M), units sold (2,174), AOV (₹19,360), customer count (750), catalog SKU count (750), and operational status rates (delivered 66.8%, returned 3.73%, cancelled 4.93%).
- `demand_analytics.py` (`ml/src/`):
  - `calculate_brand_demand_analytics(source)`: Groupby `Product.brand` across catalog $\rightarrow$ SKU counts, zero-demand SKUs, total orders, units sold, gross revenue, % contribution, and velocity.
  - `get_product_demand_list(source, limit, offset, category, brand, abc_class, demand_tier)`: Full paginated catalog demand table with multi-attribute filtering.

### 2.2 FastAPI Routes & Endpoints Inventory
| Endpoint URL | Method | Response Model | Description | Status |
|---|---|---|---|---|
| `/api/v1/analytics/overview` | GET | `OverviewKPIsResponse` | Executive sales and operational KPIs | Operational |
| `/api/v1/analytics/sales/monthly` | GET | `List[MonthlySalesItem]` | Monthly revenue, orders, units (Jan–Aug 2026) | Operational |
| `/api/v1/analytics/sales/category` | GET | `List[CategorySalesItem]` | Category revenue, orders, units, % share | Operational |
| `/api/v1/analytics/sales/top-products` | GET | `List[TopProductItem]` | Ranked products (revenue or quantity) | Operational |
| `/api/v1/analytics/sales/payment-methods` | GET | `List[PaymentMethodSalesItem]` | Payment channel revenue, order count, % share | Operational |
| `/api/v1/demand/brands` | GET | `List[BrandDemandItemSchema]` | Brand-level revenue, units, orders, velocity | Operational |
| `/api/v1/demand/products` | GET | `ProductDemandListResponse` | Paginated product demand list with filters | Operational |

### 2.3 Database Schema & Data Models
- **`orders` table ($N=750$ rows):** `order_id` (PK), `order_date` (Date, indexed), `customer_id` (FK), `product_id` (FK), `order_amount` (Float), `quantity` (Integer), `payment_method` (String, indexed), `order_status` (String, indexed).
- **`products` table ($N=750$ rows):** `product_id` (PK), `product_name` (String), `sport_category` (String, indexed), `brand` (String, indexed), `price` (Float), `discount_pct` (Float), `stock` (Integer), `rating` (Float), `reorder_level` (Integer).
- **Relational Invariant:** Each order contains exactly one item line. Order amounts represent gross transaction values ($\text{Price} \times \text{Quantity}$).

### 2.4 Frontend Architecture & UI Primitives
- **Framework:** Next.js 16 (App Router), TypeScript 5 (strict), Tailwind CSS 4, Recharts, Lucide React, Axios.
- **Routing:** `/sales/page.tsx` currently contains a placeholder with `EmptyState`.
- **Reusable Primitives:** `PageHeader`, `SectionHeader`, `StatusBadge`, `LoadingSkeleton`, `ErrorState`, `EmptyState`.
- **Hooks & API Client:** `useApiData` hook provides independent asynchronous state management `{ data, loading, error, refetch }`.

---

## 3. Detailed Scope Evaluation & Metric Definitions

### 3.1 Section A — Sales Overview KPIs
| Metric | Database Field(s) | Calculation Formula | Authoritative Value | Backend Availability | Frontend Action |
|---|---|---|---|---|---|
| **Total Gross Revenue** | `orders.order_amount` | $\sum \text{order\_amount}$ | ₹14,519,959.00 | Available (`/analytics/overview`) | Direct render with `formatCurrency` |
| **Total Orders** | `orders.order_id` | $\text{COUNT}(\text{order\_id})$ | 750 | Available (`/analytics/overview`) | Direct render with `formatNumber` |
| **Units Sold** | `orders.quantity` | $\sum \text{quantity}$ | 2,174 | Available (`/analytics/overview`) | Direct render with `formatNumber` |
| **Average Order Value (AOV)** | `order_amount`, `order_id` | $\frac{\sum \text{order\_amount}}{\text{COUNT}(\text{order\_id})}$ | ₹19,359.95 | Available (`/analytics/overview`) | Direct render with `formatCurrency` |
| **Revenue per Unit** | `order_amount`, `quantity` | $\frac{\sum \text{order\_amount}}{\sum \text{quantity}}$ | ₹6,678.91 | Derived | Compute in frontend ($14,519,959 / 2,174$) |

*Audit Finding:* Revenue per unit provides high analytical value in sports retail merchandising, representing the realized yield per physical piece sold across high-ticket equipment and apparel.

---

### 3.2 Section B — Sales Trends (Temporal Analysis)
The client dataset spans Jan 1, 2026 to Aug 31, 2026 (8 calendar months, 243 days, 231 active order days).

#### Verified Monthly Progression:
| Month | Orders | Units Sold | Gross Revenue | Revenue MoM % | Orders MoM % | Units MoM % |
|---|---|---|---|---|---|---|
| **2026-01** | 89 | 259 | ₹1,600,144.00 | — | — | — |
| **2026-02** | 81 | 222 | ₹1,222,198.00 | -23.62% | -8.99% | -14.29% |
| **2026-03** | 103 | 296 | ₹2,163,811.00 | +77.04% | +27.16% | +33.33% |
| **2026-04** | 92 | 276 | ₹1,934,914.00 | -10.58% | -10.68% | -6.76% |
| **2026-05** | 93 | 273 | ₹1,718,389.00 | -11.19% | +1.09% | -1.09% |
| **2026-06** | 93 | 279 | ₹1,975,042.00 | +14.94% | 0.00% | +2.20% |
| **2026-07** | 99 | 280 | ₹2,083,909.00 | +5.51% | +6.45% | +0.36% |
| **2026-08** | 100 | 289 | ₹1,821,552.00 | -12.59% | +1.01% | +3.21% |
| **Total** | **750** | **2,174** | **₹14,519,959.00** | — | — | — |

#### Timeframe Governance & Statistical Boundaries:
1. **No YoY Comparison:** With zero records prior to 2026-01, Year-over-Year calculations cannot be performed.
2. **MoM Interpretability:** MoM percentage changes are strictly sequential observations across 7 transition points.
3. **Data Completeness:** All 8 months represent full, complete monthly recording windows (no partial boundary truncations).

---

### 3.3 Section C — Category Performance (15 Sport Categories)
All 15 sport categories reconcile to 100.00% of revenue and orders:
| Rank | Sport Category | Orders | Units Sold | Gross Revenue | Share % | Cumulative % |
|---|---|---|---|---|---|---|
| **1** | Yoga | 67 | 209 | ₹1,519,802.00 | 10.47% | 10.47% |
| **2** | Running | 66 | 189 | ₹1,263,526.00 | 8.70% | 19.17% |
| **3** | Camping | 58 | 166 | ₹1,189,063.00 | 8.19% | 27.36% |
| **4** | Cricket | 62 | 185 | ₹1,181,736.00 | 8.14% | 35.50% |
| **5** | Skating | 55 | 148 | ₹1,113,114.00 | 7.67% | 43.16% |
| **6** | Fitness | 44 | 126 | ₹1,096,621.00 | 7.55% | 50.72% |
| **7** | Hiking | 54 | 146 | ₹1,033,815.00 | 7.12% | 57.84% |
| **8** | Table Tennis | 37 | 122 | ₹1,010,401.00 | 6.96% | 64.79% |
| **9** | Badminton | 52 | 158 | ₹944,954.00 | 6.51% | 71.30% |
| **10** | Swimming | 57 | 154 | ₹870,901.00 | 6.00% | 77.30% |
| **11** | Boxing | 43 | 136 | ₹839,154.00 | 5.78% | 83.08% |
| **12** | Football | 46 | 114 | ₹768,132.00 | 5.29% | 88.37% |
| **13** | Basketball | 34 | 98 | ₹609,660.00 | 4.20% | 92.57% |
| **14** | Cycling | 44 | 131 | ₹553,432.00 | 3.81% | 96.38% |
| **15** | Tennis | 31 | 92 | ₹525,648.00 | 3.62% | 100.00% |
| **Total** | **15 Categories** | **750** | **2,174** | **₹14,519,959.00** | **100.00%** | — |

*Backend Availability:* Fully served via `GET /api/v1/analytics/sales/category`.

---

### 3.4 Section D — Brand Performance (10 In-House & Partner Brands)
All 10 brands reconcile to 100.00% of revenue and orders:
| Rank | Brand | Orders | Units Sold | Gross Revenue | Share % | Avg Price |
|---|---|---|---|---|---|---|
| **1** | Domyos | 79 | 222 | ₹1,767,585.00 | 12.17% | ₹7,251.29 |
| **2** | Decathlon | 89 | 261 | ₹1,701,936.00 | 11.72% | ₹6,494.78 |
| **3** | B'Twin | 86 | 240 | ₹1,610,368.00 | 11.09% | ₹6,419.34 |
| **4** | Quechua | 78 | 229 | ₹1,592,307.00 | 10.97% | ₹6,575.89 |
| **5** | WEDZE | 81 | 240 | ₹1,470,437.00 | 10.13% | ₹6,688.08 |
| **6** | Kalenji | 70 | 206 | ₹1,390,135.00 | 9.57% | ₹6,979.62 |
| **7** | Nabaiji | 72 | 211 | ₹1,382,156.00 | 9.52% | ₹6,550.50 |
| **8** | Artengo | 68 | 209 | ₹1,367,718.00 | 9.42% | ₹6,544.11 |
| **9** | Perfly | 62 | 165 | ₹1,178,699.00 | 8.12% | ₹7,143.63 |
| **10** | Kipsta | 65 | 191 | ₹1,058,618.00 | 7.29% | ₹5,542.50 |
| **Total** | **10 Brands** | **750** | **2,174** | **₹14,519,959.00** | **100.00%** | — |

*Backend Availability:* Fully served via `GET /api/v1/demand/brands`.

---

### 3.5 Section E — Product Performance (Catalog & Ranking)
- **Top Products Ranking:**
  - `GET /api/v1/analytics/sales/top-products` ranks SKUs by revenue or quantity.
  - Revenue leader: SKU 10417 (*Inline Skates*, Skating, Nabaiji) — 7 orders, 18 units, ₹235,296.00.
  - Quantity leader: SKU 10417 (*Inline Skates*) — 18 units; SKU 10192 (*Table Tennis Set*) — 15 units.
- **Product Catalog Demand Table:**
  - Supported via `GET /api/v1/demand/products?limit=25&offset=0`.
  - Includes product attributes, units sold, gross revenue, average selling price, demand tier (Zero, Low, Moderate, High), and Pareto ABC classification (A, B, C).

---

### 3.6 Section F — Payment Channel Analytics
All 6 payment channels reconcile to 100.00%:
| Payment Method | Orders | Units Sold | Gross Revenue | Share % | Avg Order Amount |
|---|---|---|---|---|---|
| **Net Banking** | 133 | 401 | ₹2,743,243.00 | 18.89% | ₹20,625.89 |
| **Cash on Delivery** | 128 | 391 | ₹2,659,547.00 | 18.32% | ₹20,777.71 |
| **Wallet** | 142 | 404 | ₹2,525,747.00 | 17.40% | ₹17,786.95 |
| **Credit Card** | 115 | 335 | ₹2,283,619.00 | 15.73% | ₹19,857.56 |
| **UPI** | 121 | 339 | ₹2,268,356.00 | 15.62% | ₹18,746.74 |
| **Debit Card** | 111 | 304 | ₹2,039,447.00 | 14.05% | ₹18,373.40 |
| **Total** | **750** | **2,174** | **₹14,519,959.00** | **100.00%** | **₹19,359.95** |

*Backend Availability:* Fully served via `GET /api/v1/analytics/sales/payment-methods`.

---

### 3.7 Section G — Filter Support Feasibility Analysis

| Filter Dimension | Domain Values | Feasibility Status | Recommended Integration Approach |
|---|---|---|---|
| **Date Range / Month** | 8 months (Jan–Aug 2026) | ✅ Feasible | **Temporal Selector / Month Pill Bar**: Allows filtering trend view or highlighting specific months without invalidating overall totals. |
| **Sport Category** | 15 distinct categories | ✅ Feasible | **Catalog & Table Filter**: Direct dropdown filtering in Product Table (`/demand/products?category=...`); click-to-filter category row interaction. |
| **Brand** | 10 distinct brands | ✅ Feasible | **Catalog & Table Filter**: Direct dropdown filtering in Product Table (`/demand/products?brand=...`); click-to-filter brand row interaction. |
| **Payment Method** | 6 methods | ⚠️ Contextual | Best visualized as an analytical breakdown rather than a global cross-filter, as summary endpoints do not accept payment filters. |
| **Product Search** | 750 SKUs | ✅ Feasible | Real-time client-side text filter on Top Products table and paginated search. |

*Architectural Recommendation on Filtering:*
To maintain data integrity and avoid Cartesian query explosion on summary endpoints:
- Top-level KPI cards and trend charts represent **Total Sales Performance (Jan–Aug 2026)**.
- Category and Brand charts act as interactive drill-down selectors that filter the comprehensive **Product Catalog Performance Table** below.
- This hybrid pattern provides fluid user interactivity while preserving 100% test-backed backend stability.

---

## 4. API Gap Analysis

| Scope Requirement | Existing API Endpoint | Data Available | Gap Status | Backend Action Required |
|---|---|---|---|---|
| **Sales Overview KPIs** | `GET /api/v1/analytics/overview` | Revenue, Orders, Units, AOV | **No Gap** | None (Compute `revenue_per_unit` in frontend) |
| **Monthly Trend (Revenue/Units/Orders)** | `GET /api/v1/analytics/sales/monthly` | Month, orders, units, gross sales | **No Gap** | None (MoM % derived sequentially in frontend) |
| **Category Sales & % Share** | `GET /api/v1/analytics/sales/category` | Category, orders, units, sales, % | **No Gap** | None |
| **Brand Sales & % Share** | `GET /api/v1/demand/brands` | Brand, orders, units, revenue, % | **No Gap** | None (Can optionally add `/analytics/sales/brand` alias) |
| **Payment Method Analytics** | `GET /api/v1/analytics/sales/payment-methods` | Method, orders, revenue, % share | **No Gap** | None (Compute AOV in frontend) |
| **Top Products by Revenue & Units** | `GET /api/v1/analytics/sales/top-products` | Top 10-100 by revenue or units | **No Gap** | None |
| **Top Products by Orders** | `GET /api/v1/analytics/sales/top-products` | Only `revenue` and `quantity` | **Minor Gap** | Add `orders` to `sort_by` parameter in Phase 4.2.2 |
| **Full Product Catalog with Filters** | `GET /api/v1/demand/products` | 750 SKUs, category/brand filters | **No Gap** | Create `frontend/lib/api/demand.ts` client wrapper |

---

## 5. UI/UX Implementation Plan

### 5.1 Design & Visual Structure (Dark Enterprise Navy/Slate Theme)
The Sales Analytics page (`/sales`) will follow the approved design system established in Phase 4.1:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ PageHeader: Sales Analytics | Live API v1.0.0 Badge | Jan 1, 2026 – Aug 31, 2026 Scope │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ Filter / Timeframe Ribbon: Metric Toggle [Gross Revenue | Units Sold | Order Volume]   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ KPI Cards (5 Grid):                                                                    │
│ [ Total Revenue ]  [ Total Orders ]  [ Units Sold ]  [ Avg Order Value ]  [ Rev/Unit ] │
│   ₹14,519,959            750              2,174           ₹19,360           ₹6,679     │
├───────────────────────────────────────────────────┬────────────────────────────────────┤
│ Monthly Sales Trajectory (Area & Bar Chart)       │ Payment Methods Share (Donut/Bar)  │
│ - Monthly gross revenue curve                     │ - 6 payment channels               │
│ - Monthly order volume & units sold bars          │ - Revenue & contribution %         │
│ - MoM growth indicator badges                     │ - Average ticket size comparison   │
├───────────────────────────────────────────────────┼────────────────────────────────────┤
│ Category Performance (Ranked Bar Chart 1-15)      │ Brand Performance (Ranked Bar 1-10)│
│ - Revenue & unit volume by category               │ - Revenue & units by brand         │
│ - Percentage contribution share                   │ - Brand contribution share         │
├───────────────────────────────────────────────────┴────────────────────────────────────┤
│ Product Performance Table (Interactive Catalog Explorer):                              │
│ - Controls: [Search Product] [Category Filter] [Brand Filter] [Sort: Revenue/Qty/Orders]│
│ - Columns: Rank | Product Name | Category | Brand | Price | Orders | Units | Revenue  │
│ - Pagination & loading skeleton                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Reusable Component Architecture
1. **`frontend/components/sales/SalesKPIRibbon.tsx`:** 5 KPI cards with custom icons and currency formatting.
2. **`frontend/components/sales/MonthlySalesTrajectory.tsx`:** Recharts AreaChart with dual metrics and MoM deltas.
3. **`frontend/components/sales/PaymentMethodBreakdown.tsx`:** Recharts Bar/Donut chart with payment distribution.
4. **`frontend/components/sales/CategorySalesChart.tsx`:** Horizontal bar chart displaying 15 categories ranked with contribution percentages.
5. **`frontend/components/sales/BrandSalesChart.tsx`:** Horizontal bar chart displaying 10 brands ranked with contribution percentages.
6. **`frontend/components/sales/ProductPerformanceTable.tsx`:** Searchable, filterable table consuming `/demand/products` and `/analytics/sales/top-products`.

---

## 6. Implementation Breakdown & Milestones

### 6.1 Phase 4.2.2 — Implementation Tasks
- **Task 4.2.2a (Minor Backend Enhancement):**
  - Update `backend/app/services/analytics/sales_service.py` to allow `sort_by="orders"` in `get_top_products`.
  - Add optional route `GET /api/v1/analytics/sales/brand` mirroring `get_category_sales` for brand symmetry.
- **Task 4.2.2b (Frontend API & Types Layer):**
  - Create `frontend/lib/api/demand.ts` with `fetchDemandBrands()` and `fetchDemandProducts()`.
  - Update `frontend/types/api.ts` with `BrandDemandItem` and `ProductDemandItem` interfaces.
- **Task 4.2.2c (Sales Analytics Components):**
  - Build `SalesKPIRibbon.tsx`, `MonthlySalesTrajectory.tsx`, `CategorySalesChart.tsx`, `BrandSalesChart.tsx`, `PaymentMethodBreakdown.tsx`, and `ProductPerformanceTable.tsx`.
- **Task 4.2.2d (Sales Page Integration):**
  - Assemble `/sales/page.tsx` with responsive desktop/tablet/mobile grid layout, section-level loading skeletons, and error retry states.

### 6.2 Phase 4.2.3 — QA & Validation Tasks
- **SQL Reconciliations:** Verify all frontend metrics match raw SQL aggregations (Total: ₹14,519,959, Orders: 750, Units: 2,174).
- **Backend Test Suite:** Verify 99+ backend tests pass without regression.
- **TypeScript & Build:** Verify `npx tsc --noEmit` and `npm run build` succeed with zero errors.
- **Interactive Verification:** Test sorting, category/brand filtering, and responsiveness across viewports.

---

## 7. Risks, Limitations & Mitigations

1. **Short Observation Horizon (8 Months):**
   - *Risk:* Users might expect 12-month annual seasonality or YoY comparisons.
   - *Mitigation:* Explicit page-level disclosure badge: *"Sales data reflects historical recording window: Jan 1, 2026 – Aug 31, 2026 (243 calendar days)"*.
2. **Gross vs. Discounted Net Sales:**
   - *Risk:* Confusion over whether sales reflect promotional discounts.
   - *Mitigation:* Context subtitle explicitly labeling values as Gross Revenue ($\text{Price} \times \text{Quantity}$).
3. **Cartesian Filter Over-Engineering:**
   - *Risk:* Introducing complex multi-dimensional database filters that degrade performance on small static datasets.
   - *Mitigation:* Filter controls scoped contextually to the Product Catalog Table where filtering provides genuine operational value.

---

## 8. Final Recommendation

The architecture audit proves that **Phase 4.2 Sales Analytics is 100% feasible with exceptional data integrity**. The existing database and API endpoints provide complete coverage of required metrics with zero fabricated numbers.

**Status:** Audit complete. Working tree clean. Standing by for project architect review and authorization to proceed to Phase 4.2.2.
