# Phase 4.3.1 — Product Catalog & Demand Tiers Feasibility Audit & Implementation Plan

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Document Version:** 1.0.0  
**Audit Target:** Phase 4.3 — Product Catalog & Demand Tiers Module  
**Auditors:** Senior Data Engineer, ML Systems Architect, Analytics Architect & Frontend Architect  
**Audit Date:** November 22, 2026  
**Status:** **AUDIT & PLANNING COMPLETE — Awaiting Project Architect Approval**  

---

## 1. Architecture Inspected

An exhaustive forensic inspection of the existing data models, backend services, ML artifacts, schemas, and frontend components was conducted across the codebase:

| Subsystem | Inspected Files / Components | Purpose & Scope |
| :--- | :--- | :--- |
| **Relational Database** | `data/database/sports_retail.db` (tables: `products`, `inventory`, `orders`, `customers`, `shipping`) | Schema constraints, foreign keys, row counts (750 products, 750 inventory, 750 orders). |
| **ORM Domain Models** | `backend/app/models/product.py`, `backend/app/models/inventory.py` | SQLAlchemy 2.0 entity mappings and relationships. |
| **Demand Analytics Engine** | `ml/src/demand_analytics.py`, `backend/app/api/v1/demand.py`, `backend/app/schemas/demand.py` | 243-day sales window, SKU demand velocity, 80/15/5 Pareto ABC, zero-demand exposure. |
| **Inventory Risk & SCM Engine** | `ml/src/inventory_rules.py`, `backend/app/api/v1/inventory_risk.py`, `backend/app/schemas/inventory_risk.py` | Deterministic SCM formulas: $\max(0, 2R - S)$, Stockout Vulnerability Index (SVI), Days of Supply (DOI), 5-tier Priority Matrix. |
| **Experimental ML Classifier** | `ml/src/models/demand_classifier.py`, `backend/app/api/v1/ml_demand.py`, `backend/app/schemas/ml_demand.py` | Random Forest cross-sectional demand classifier, 5-fold CV metrics, feature whitelists, metadata. |
| **Unified Intelligence Service** | `backend/app/services/intelligence_service.py`, `backend/app/api/v1/intelligence.py`, `backend/app/schemas/intelligence.py` | Central intelligence orchestrator, health checks, real-time inference endpoints (`/predict/demand-tier`). |
| **Frontend API Clients & Types** | `frontend/types/api.ts`, `frontend/lib/api/demand.ts`, `frontend/lib/api/analytics.ts` | Existing TypeScript interfaces and Axios client wrappers. |
| **Design System & Shell** | `frontend/components/ui/`, `frontend/components/layout/AppShell.tsx`, `frontend/app/sales/` | Reusable UI primitives (`KPICard`, `SectionHeader`, `StatusBadge`, `EmptyState`, `LoadingSkeleton`, `ErrorState`). |

---

## 2. Product Data Availability & Entity Mapping

### 2.1 Database Schema Audit
All 750 products in `Decathlon_Sports_India.xlsx` are persisted across two normalized tables in SQLite:

1. **`products` Table (750 rows):**
   - `product_id` (INTEGER, PK, Index)
   - `product_name` (VARCHAR(150), Not Null)
   - `sport_category` (VARCHAR(50), Not Null, Index — 15 categories)
   - `brand` (VARCHAR(50), Not Null, Index — 10 brands)
   - `price` (FLOAT, Not Null — range: ₹499.00 to ₹14,999.00)
   - `discount_pct` (FLOAT, Not Null — range: 0.0 to 0.30)
   - `stock` (INTEGER, Not Null — initial catalog stock)
   - `rating` (FLOAT, Not Null — customer rating 1.0 to 5.0)
   - `reorder_level` (INTEGER, Not Null — threshold for replenishment)

2. **`inventory` Table (750 rows, 1:1 relationship with `products`):**
   - `product_id` (INTEGER, PK, FK `products.product_id` ondelete CASCADE)
   - `product_name` (VARCHAR(150), Not Null)
   - `current_stock` (INTEGER, Not Null — actual on-hand stock)
   - `reorder_level` (INTEGER, Not Null — matches product reorder point)
   - `stock_in` (INTEGER, Not Null — inbound warehouse receipts)
   - `stock_out` (INTEGER, Not Null — outbound shipments)
   - `low_stock_alert` (VARCHAR(20), Not Null — values: `"Yes"` [91 SKUs] or `"No"` [659 SKUs])
   - `future_inventory_requirement` (INTEGER, Not Null — $\max(0, 2R - S)$ [202 SKUs $> 0$, 7,635 units])

3. **`orders` Table Aggregates (750 total transactions):**
   - Exactly **485 distinct SKUs** have $\ge 1$ customer orders.
   - Exactly **265 SKUs** have **0 customer orders** (Zero-Demand SKUs).
   - Total Units Sold: **2,174 units**.
   - Total Gross Revenue: **₹14,519,959.00**.

### 2.2 Field Availability Classification
| Target Product Catalog Field | Available Directly | Requires Aggregation | Source Entity / Service |
| :--- | :---: | :---: | :--- |
| **Product ID** (`product_id`) | **Yes** | No | `products.product_id` |
| **Product Name** (`product_name`) | **Yes** | No | `products.product_name` |
| **Sport Category** (`sport_category`) | **Yes** | No | `products.sport_category` (15 sports) |
| **Brand** (`brand`) | **Yes** | No | `products.brand` (10 brands) |
| **Catalog Price** (`price`) | **Yes** | No | `products.price` |
| **Discount %** (`discount_pct`) | **Yes** | No | `products.discount_pct` |
| **Customer Rating** (`rating`) | **Yes** | No | `products.rating` |
| **Current Stock** (`current_stock`) | **Yes** | No | `inventory.current_stock` |
| **Reorder Level** (`reorder_level`) | **Yes** | No | `inventory.reorder_level` |
| **Total Orders** (`total_orders`) | No | **Yes** | `COUNT(orders.order_id)` |
| **Total Units Sold** (`total_units_sold`) | No | **Yes** | `SUM(orders.quantity)` |
| **Total Gross Revenue** (`total_gross_revenue`) | No | **Yes** | `SUM(orders.order_amount)` |
| **Average Selling Price** (`average_selling_price`) | No | **Yes** | `gross_revenue / units_sold` |
| **Daily Sales Velocity** (`units_per_day`) | No | **Yes** | `total_units_sold / 243 days` |
| **Monthly Sales Velocity** (`units_per_month`) | No | **Yes** | `units_per_day * 30.4375` |
| **ABC Classification** (`abc_classification`) | No | **Yes** | Cumulative revenue sort (A: $\le 80\%$, B: $\le 95\%$, C: $> 95\%$) |
| **Demand Tier** (`demand_tier`) | No | **Yes** | Order count tier (Zero: 0, Low: 1, Moderate: 2, High: 3+) |
| **Low-Stock Alert** (`is_low_stock`) | **Yes** | No | `current_stock < reorder_level` (91 SKUs) |
| **Replenishment Need** (`required_replenishment_units`) | **Yes** | No | $\max(0, 2R - S)$ (202 SKUs, 7,635 units) |
| **Stockout Vulnerability Index** (`svi`) | No | **Yes** | Monotonic bounded index $[0.0, 1.0]$ |
| **Days of Inventory Supply** (`doi_days`) | No | **Yes** | `current_stock / units_per_day` (if demand $> 0$) |
| **SCM Priority Tag** (`replenishment_priority`) | No | **Yes** | 5-tier deterministic rule engine |

---

## 3. Demand Tiers & Classification Methodology

### 3.1 Deterministic Demand Tiers (Ground Truth)
The demand classification is based on actual transaction counts over the 243-calendar-day observation window (January 1 – August 31, 2026):

$$\text{Demand Tier} = \begin{cases} 
\text{Zero} & \text{if } \text{orders} = 0 \quad (265 \text{ SKUs, } 35.33\%) \\
\text{Low} & \text{if } \text{orders} = 1 \quad (297 \text{ SKUs, } 39.60\%) \\
\text{Moderate} & \text{if } \text{orders} = 2 \quad (132 \text{ SKUs, } 17.60\%) \\
\text{High} & \text{if } \text{orders} \ge 3 \quad (56 \text{ SKUs, } 7.47\%)
\end{cases}$$

#### Breakdown of High Demand SKUs ($N=56$):
- **3 orders:** 42 SKUs
- **4 orders:** 9 SKUs
- **5 orders:** 4 SKUs (SKU 10472 Boxing Gloves, SKU 10573 Yoga Mat, SKU 10543 Table Tennis Set, SKU 10609 Running Shoes)
- **7 orders:** 1 SKU (SKU 10417 Inline Skates)

### 3.2 Experimental ML Demand Classifier (Phase 3C.2 Artifact)
- **Model:** Random Forest Classifier (`ml/models/demand_classifier.joblib`)
- **Features Whitelist:** Pre-order catalog attributes only — `sport_category`, `brand`, `price`, `discount_pct`, `rating`. *(Zero future sales data or inventory leakage allowed).*
- **Target:** 4-class multi-class categorization (`Zero`, `Low`, `Moderate`, `High`).
- **Validation:** 5-Fold Stratified Cross-Validation on all 750 SKUs.
- **Model Metrics vs Majority Baseline:**
  - **Random Forest Accuracy:** **24.40%** ($\pm 3.52\%$)
  - **Random Forest Balanced Accuracy:** **24.03%**
  - **Random Forest Macro F1:** **0.2225**
  - **Logistic Regression Accuracy:** **21.60%**
  - **Majority Class Dummy Baseline Accuracy:** **39.60%** (predicts "Low" for all samples)
- **Root Cause of Low ML Accuracy:** Severe SKU-level transaction sparsity across 750 products over 750 total orders (mean 1.0 order/SKU), combined with weak correlation between static catalog attributes (`price`, `rating`, `category`) and actual discrete order arrivals.
- **Governance Mandate:** The ML model is designated **EXPERIMENTAL DEMONSTRATION ONLY**. It must NEVER be used to dictate replenishment orders or override deterministic inventory rules.

---

## 4. ABC Pareto Analysis Verification

The ABC classification follows the approved Pareto distribution where products are sorted descending by `total_gross_revenue`:
- **Class A:** Top revenue drivers contributing up to ~80% cumulative gross sales.
- **Class B:** Intermediate contributors contributing the next ~15% cumulative gross sales (80% to 95%).
- **Class C:** Long-tail and zero-revenue SKUs contributing the remaining ~5% of gross sales (including all 265 zero-demand SKUs).

### 4.1 Verification Against Live Database & Services
The live response from `GET /api/v1/demand/abc-analysis` was audited and reconciles with the SQLite database:

| ABC Class | SKU Count | Catalog Share (%) | Gross Revenue (INR) | Revenue Share (%) | Physical Units Sold | Cumulative Rev (%) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Class A** | **216** | 28.80% | **₹11,634,459.00** | **80.13%** | 1,375 | 80.13% |
| **Class B** | **129** | 17.20% | **₹2,159,659.00** | **14.87%** | 436 | 95.00% |
| **Class C** | **405** | 54.00% | **₹725,841.00** | **5.00%** | 363 | 100.00% |
| **Total** | **750** | **100.00%** | **₹14,519,959.00** | **100.00%** | **2,174** | **100.00%** |

*Verification Verdict:* The baseline figures (216 A, 129 B, 405 C; 80.13% / 14.87% / 5.00%) are mathematically verified against `sports_retail.db`.

---

## 5. Inventory Risk & Replenishment Verification

The deterministic Supply Chain Management (SCM) engine in `ml/src/inventory_rules.py` enforces bounded inventory rules. The live response from `GET /api/v1/inventory/risk/overview` was audited:

### 5.1 Verification Table
| Inventory Metric / Rule | Baseline Value | Live API Value | Database SQL Check | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Total Catalog SKUs** | 750 | 750 | `COUNT(*) FROM products` = 750 | **VERIFIED** |
| **Low-Stock SKUs** (`current_stock < reorder_level`) | 91 (12.1%) | 91 (12.13%) | `COUNT(*) WHERE current_stock < reorder_level` = 91 | **VERIFIED** |
| **Reorder Required SKUs** ($\max(0, 2R - S) > 0$) | 202 (26.9%) | 202 (26.93%) | `COUNT(*) WHERE current_stock < 2 * reorder_level` = 202 | **VERIFIED** |
| **Total Replenishment Units Needed** | 7,635 units | 7,635 units | `SUM(MAX(0, 2*reorder_level - current_stock))` = 7,635 | **VERIFIED** |
| **Total Inventory Stock Units Held** | 93,869 units | 93,869 units | `SUM(current_stock) FROM inventory` = 93,869 | **VERIFIED** |
| **Zero-Demand SKUs** (`orders = 0`) | 265 (35.3%) | 265 (35.33%) | `COUNT(*) WHERE product_id NOT IN (SELECT DISTINCT product_id FROM orders)` = 265 | **VERIFIED** |
| **Zero-Demand Held Units** | 32,982 units | 32,982 units | `SUM(current_stock) WHERE zero_orders` = 32,982 | **VERIFIED** |
| **Zero-Demand Retail Value Exposure** | ₹229,289,880.00 | ₹229,289,880.00 | `SUM(current_stock * price) WHERE zero_orders` = ₹22.93 Cr | **VERIFIED** |
| **Active Stockouts** (`current_stock = 0`) | 0 | 0 | `COUNT(*) WHERE current_stock <= 0` = 0 | **VERIFIED** |

### 5.2 Deterministic 5-Tier Priority Matrix Verification
Every SKU is categorized by `classify_replenishment_priority()`:

| SCM Priority Classification | SKU Count | Catalog Share (%) | SCM Rule Definition & Operational Meaning |
| :--- | :---: | :---: | :--- |
| **`CRITICAL_EXPEDITE`** | **26** | 3.47% | Severe stock deficit ($S < R / 2$) on an SKU with **active customer demand** ($D > 0$). Requires immediate purchase order placement. |
| **`REORDER_STANDARD`** | **65** | 8.67% | Standard low-stock condition ($S < R$) on an SKU with active turnover. Routine supplier reorder needed. |
| **`HEALTHY`** | **74** | 9.87% | Balanced inventory: stock is above reorder level ($S \ge R$) with active sales and safe Days of Supply ($\text{DOI} \le 180$ days). |
| **`OVERSTOCKED`** | **347** | 46.27% | Stock exceeds $2 \times R$ with active demand, but excessive inventory ($\text{DOI} > 180$ days). Risk of holding costs and obsolescence. |
| **`ZERO_DEMAND_REVIEW`** | **238** | 31.73% | Stock is above reorder level ($S \ge R$), but **zero sales were observed** across the entire 243-day window. Capital tie-up; markdown candidate. |
| **Sum Total** | **750** | **100.00%** | Reconciles across all 750 catalog SKUs. |

*Note on Zero-Demand SKUs (265 total):*
- 27 zero-demand SKUs happen to have low stock ($S < R$): 6 in `CRITICAL_EXPEDITE` ($S < R/2$, but zero sales), 21 in `REORDER_STANDARD`.
- 238 zero-demand SKUs have adequate stock ($S \ge R$) and are classified as `ZERO_DEMAND_REVIEW`.
- Total: $27 + 238 = 265$ zero-demand SKUs.

---

## 6. API Gap Analysis

| Feature | Existing API Endpoint | Available Fields | Frontend Ready | Identified Gap | Required Backend Work |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **Product Overview KPIs** | `GET /api/v1/demand/overview`<br>`GET /api/v1/inventory/risk/overview` | `total_skus`, `total_revenue`, `total_units_sold`, `low_stock_skus`, `total_required_replenishment_units`, `zero_demand_sku_count` | **Yes** | None. Fully supported. | Reusable directly without modification. |
| **Demand Tier Distribution** | `GET /api/v1/demand/overview` | `demand_tier` breakdown in products list and intelligence overview | **Yes** | Aggregated counts in overview schema could be made explicit. | Minor: Add `tier_distribution` dict to `DemandOverviewResponse`. |
| **ABC Pareto Analysis** | `GET /api/v1/demand/abc-analysis` | `classes.A`, `classes.B`, `classes.C` with SKU counts, revenues, units, shares | **Yes** | None. Complete and production-ready. | Reusable directly without modification. |
| **Zero-Demand Analytics** | `GET /api/v1/demand/zero-demand` | `zero_demand_sku_count`, `total_inventory_units_held`, `total_retail_inventory_value_exposure`, category/brand splits | **Yes** | None. Complete. | Reusable directly without modification. |
| **SCM Priority Matrix** | `GET /api/v1/inventory/risk/overview` | `replenishment_priority_distribution` (all 5 tiers), `stockout_vulnerability_stats` | **Yes** | None. Complete. | Reusable directly without modification. |
| **ML Demand Classifier Status & Metrics** | `GET /api/v1/ml/demand-model/status`<br>`GET /api/v1/ml/demand-model/evaluation` | Model name, CV accuracy (24.4%), baseline accuracy (39.6%), confusion matrix, governance warnings | **Yes** | None. Complete. | Reusable directly without modification. |
| **Interactive Demand Simulation** | `POST /api/v1/intelligence/predict/demand-tier` | Real-time inference: returns `predicted_tier`, `confidence`, `tier_probabilities` for input attributes | **Yes** | None. Fully functional. | Reusable directly without modification. |
| **Product Catalog Explorer (Master Table)** | `GET /api/v1/demand/products`<br>*(and `/inventory/risk/products`)* | Returns 24 demand fields per SKU.<br>Currently supports `category`, `brand`, `abc_class`, `demand_tier`. | **Partial** | 1. Missing query params: `search`, `priority`, `is_low_stock`, `sort_by`, `sort_dir`.<br>2. Missing SCM fields in response: `replenishment_priority`, `required_replenishment_units`, `is_low_stock`, `svi`. | **Targeted Backend Enhancement (Phase 4.3.2):**<br>Add `is_low_stock`, `required_replenishment_units`, `replenishment_priority`, `svi` to `ProductDemandItemSchema`, and add `search`, `priority`, `is_low_stock`, `sort_by`, `sort_dir` parameters to `get_product_demand_list`. |

---

## 7. ML Governance & Presentation Strategy

### 7.1 Model Reliability Audit
- The Random Forest classifier achieves **24.40% cross-validation accuracy** across 4 balanced classes ($25\%$ random chance), underperforming the majority-class Dummy baseline (**39.60%**).
- Precision on `High` demand is **8.23%** (F1-score 0.1215). Precision on `Moderate` demand is **15.74%** (F1-score 0.1884).

### 7.2 UI Presentation Guidelines
1. **Explicit Visual Differentiation:**
   - Display a dedicated **ML Governance Advisory Card** on the Products page.
   - Distinctly format ML output with an `EXPERIMENTAL` badge.
   - Use distinct color tokens: Blue/Indigo for deterministic analytics, Amber/Warning borders for ML models.
2. **Never Override Deterministic SCM Rules:**
   - The catalog table's "Demand Tier" column must display the **deterministic ground truth** (`Zero`, `Low`, `Moderate`, `High` derived from actual transaction counts).
   - The ML model prediction may be viewed inside an interactive **"What-If SKU Demand Simulator"** or within the **Product Detail Modal**, explicitly labeled as *"Experimental Model Prediction (CV Accuracy: 24.4%)"*.
3. **No Automated Replenishment Triggers:**
   - All replenishment quantities (`required_replenishment_units`), low-stock indicators, and priority ranks (`CRITICAL_EXPEDITE`, `REORDER_STANDARD`) are 100% deterministic and mathematically bounded. ML output will not touch these calculations.

---

## 8. Proposed UI/UX Architecture (`/products`)

The Product Catalog & Demand Tiers module should be structured into **5 visual zones** designed for clarity and operational efficiency:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ Page Header: Product Catalog & Demand Intelligence  [750 SKUs] [API v1.0.0] │
└─────────────────────────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────────┐
│ Zone A: 6-Card Executive Product & SCM KPI Ribbon                           │
│ [Total SKUs 750] [Stock 93.8K] [Revenue ₹14.5M] [Low Stock 91] [Reorder 202] [Zero Demand 265] │
└─────────────────────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────┬──────────────────────────────────────┐
│ Zone B: Pareto ABC Classification    │ Zone C: SCM Inventory Priority Risk  │
│ - Donut Chart (A: 80% | B: 15% | C: 5%)  │ - Horizontal Stack Bar (5 Tiers)     │
│ - SKU Count & Revenue Pill Strip     │ - Critical Expedite & Low-Stock Tag  │
│ - 216 Class A / 129 Class B / 405 C  │ - SVI Indicator (Mean: 0.12, Max: 0.95) │
└──────────────────────────────────────┴──────────────────────────────────────┘
┌──────────────────────────────────────┬──────────────────────────────────────┐
│ Zone D: Deterministic Demand Tiers   │ Zone E: ML Governance & Simulation   │
│ - 4 Tiers: Zero / Low / Mod / High   │ - Governance Warning Badge (24.4%)   │
│ - Velocity Metrics (Units/Day)       │ - Interactive What-If SKU Simulator  │
│ - Zero-Demand Capital Exposure       │ - Real-Time Inference Probability    │
└──────────────────────────────────────┴──────────────────────────────────────┘
┌─────────────────────────────────────────────────────────────────────────────┐
│ Zone F: Interactive Product Catalog Explorer (Master Table)                 │
│ [Search SKU/Name] [Category ▼] [Brand ▼] [Demand Tier ▼] [ABC ▼] [Priority ▼]│
│ [Sort: Revenue | Stock | Orders | Units | Price | SVI]                      │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │ Rank │ SKU Name │ Category │ Brand │ Price │ Stock │ Orders │ Tier │ ABC │ Priority │ Actions │
│ ├──────┼──────────┼──────────┼───────┼───────┼───────┼────────┼──────┼─────┼──────────┼─────────┤
│ │ #1   │ Inline.. │ Skating  │ Nab.. │ ₹13K  │ 35    │ 7      │ High │ A   │ HEALTHY  │ View    │
│ └─────────────────────────────────────────────────────────────────────────┘ │
│ [Showing 1-20 of 750]                                      [< Prev  1 / 38  Next >] │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 8.1 Component Drilldown & Modal Specification
- **Product Detail Modal / Slide-over Drawer:**
  - Clicking any product row opens an in-depth SKU inspection modal displaying:
    - Basic Info: SKU ID, Product Name, Sport Category, Brand, Price, Discount, Rating.
    - SCM Health: Current Stock, Reorder Level, Stock Gap, Replenishment Quantity, SVI score, Days of Supply (DOI).
    - Demand Analytics: Total Orders, Units Sold, Gross Revenue, ASP, Daily/Monthly Velocity, ABC Class, Deterministic Demand Tier.
    - ML Comparison: Real-time inference prediction with class probability distribution, placed alongside deterministic ground truth for governance review.

---

## 9. Implementation Breakdown & Sequencing

### Phase 4.3.2 — Implementation Plan
1. **Task 4.11a — Targeted Backend Enhancement (`demand_analytics.py`, `demand.py`, `schemas/demand.py`):**
   - Add `is_low_stock`, `stock_gap`, `required_replenishment_units`, `stockout_vulnerability_index`, `days_of_inventory_supply`, `doi_status`, `replenishment_priority` to `ProductDemandItemSchema`.
   - Update `calculate_product_demand_dataframe()` to attach deterministic SCM fields directly from `inventory_rules.py`.
   - Add query parameters to `GET /api/v1/demand/products`: `search: Optional[str]`, `priority: Optional[str]`, `is_low_stock: Optional[bool]`, `reorder_required: Optional[bool]`, `sort_by: Optional[str]`, `sort_dir: Optional[str]`.
   - Add automated backend test assertions in `tests/test_analytics_endpoints.py` or `tests/test_ml_demand_inventory_audit.py`.
2. **Task 4.11b — Frontend API Clients & Types Expansion:**
   - Update `ProductDemandItem` in `frontend/types/api.ts` to include SCM fields.
   - Update `fetchDemandProducts` in `frontend/lib/api/demand.ts` to accept all search, filter, and sort parameters.
   - Add `fetchABCAnalysis`, `fetchZeroDemandAnalysis`, `fetchInventoryRiskOverview`, and `predictDemandTier` API wrappers.
3. **Task 4.11c — Product & SCM KPI Ribbon Component (`ProductKpiCards.tsx`):**
   - 6 KPI cards with zero-division guards and verified figures.
4. **Task 4.11d — ABC Pareto Analysis Component (`ABCParetoAnalysis.tsx`):**
   - Recharts Donut/Bar chart for 80/15/5 revenue split with instant rendering (`isAnimationActive={false}`).
5. **Task 4.11e — SCM Replenishment Priority Component (`InventoryPriorityMatrix.tsx`):**
   - Visual distribution of 5 priority classes with SVI and replenishment volume callouts.
6. **Task 4.11f — Demand Tiers & Zero-Demand Component (`DemandTierDistribution.tsx`):**
   - 4-tier distribution bars with velocity rates and ₹22.93 Cr zero-demand capital exposure callout.
7. **Task 4.11g — ML Governance & What-If Simulation Component (`MLDemandGovernanceCard.tsx`):**
   - Prominent governance disclosure banner (24.4% vs 39.6%) and interactive SKU prediction tester.
8. **Task 4.11h — Interactive Product Catalog Table (`ProductCatalogTable.tsx`):**
   - Real-time search, 6 filter dropdowns, multi-column sorting, pagination, empty states, and responsive scrolling.
9. **Task 4.11i — Product Detail Modal (`ProductDetailModal.tsx`):**
   - Deep dive SKU dialog comparing deterministic metrics with experimental ML predictions.
10. **Task 4.11j — Page Assembly (`frontend/app/products/page.tsx`):**
    - Compose layout with section-level loading skeletons and error boundaries.

### Phase 4.3.3 — QA & Validation Plan
1. **Data Reconciliation:** Verify that catalog counts sum to 750, revenue sums to ₹14,519,959.00, stock sums to 93,869 units, and replenishment sums to 7,635 units.
2. **Filter & Sort Permutation Testing:** Test search, category, brand, ABC, tier, and priority combinations.
3. **Multi-Resolution Visual QA:** Validate Desktop (1440px), Laptop (1280px), Tablet (768px), and Mobile (375px).
4. **Automated Test Suite:** Re-run `pytest tests/ -q` (all 99 tests passing) and `npm run build` (0 TypeScript errors).

---

## 10. Technical Risks & Mitigation Strategies

| Risk Identified | Severity | Mitigation Strategy |
| :--- | :---: | :--- |
| **Dual Endpoint Pagination Desynchronization:** If frontend attempts to merge `/demand/products` with `/inventory/risk/products` across pages, records will desynchronize. | High | **Mitigated:** Enhance `ProductDemandItemSchema` in `demand.py` to deliver all SCM fields natively in one query. |
| **Table Width Congestion on Tablet/Mobile:** Table has 11 potential columns, which will overflow small screens. | Medium | **Mitigated:** Implement responsive column hiding (`hidden md:table-cell`, `hidden lg:table-cell`) and wrap table in `overflow-x-auto`. |
| **Recharts Headless Animation Stalling:** Animated SVG charts can freeze in snapshot tools or initial frame mounts. | Medium | **Mitigated:** Set `isAnimationActive={false}` across all chart components as established in Phase 4.2.3. |
| **User Confusion Between Deterministic Tier and ML Tier:** Users might assume ML prediction is the official stock category. | High | **Mitigated:** Clearly label table column as *"Observed Demand Tier (Ground Truth)"*, and isolate ML predictions in a governance card / modal with explicit disclaimer badges. |

---

## 11. Final Recommendation

The architecture for **Phase 4.3 — Product Catalog & Demand Tiers** is thoroughly audited, mathematically verified, and feasible.

- The database and analytics services already compute all required metrics.
- A targeted backend enhancement to `GET /api/v1/demand/products` is recommended to cleanly unify SCM fields into the catalog response.
- All numbers reconcile 100% with `sports_retail.db`.
- The working tree remains clean with zero unintended modifications.

**Current Working Tree Status:** `nothing to commit, working tree clean` on branch `feature/phase-4.1-dashboard-foundation`.

*Standing by for Project Architect approval before commencing Phase 4.3.2 implementation.*
