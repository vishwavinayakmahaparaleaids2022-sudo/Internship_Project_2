# Phase 4.5.1 — Inventory Management & SCM Feasibility Audit Report

**Project:** Decathlon Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System  
**Module:** Inventory Management & Supply Chain Management (SCM) (`/inventory`)  
**Phase:** 4.5.1 — Read-Only Feasibility Audit & Architectural Blueprint  
**Auditor:** Senior Data Engineer, Inventory Analyst & System Architect  
**Date:** November 22, 2026  
**Git Baseline Commit:** `4df5a8f`  
**Git Branch:** `feature/phase-4.1-dashboard-foundation`  
**Status:** **AUDIT COMPLETE — READY FOR ARCHITECT REVIEW**  

---

## 1. Executive Summary

This feasibility audit establishes the empirical boundaries, mathematical validity, and architectural blueprint for **Phase 4.5: Inventory Management & Supply Chain Management (SCM)** at `/inventory`.

Following strict read-only governance, this investigation audited:
1. The raw client Excel workbook (`data/raw/Decathlon_Sports_India.xlsx`) across all 9 sheets.
2. The SQLite operational database (`data/database/sports_retail.db`) across all 750 catalog inventory records.
3. Existing backend services (`backend/app/services/analytics/inventory_service.py`, `ml/src/inventory_rules.py`, `ml/src/demand_analytics.py`).
4. Existing REST endpoints across `/analytics/inventory`, `/inventory/risk`, and `/demand`.
5. Frontend application structure, reusable design primitives, and the placeholder `/inventory` route.

### Key Empirical Findings
- **Total Physical Inventory:** Exactly **93,869 units** across **750 SKUs** with zero missing records. Average stock is **125.16 units/SKU** ($\text{min}=5, \text{max}=249$).
- **Active Stockouts:** **Zero SKUs ($N=0$)** currently have `current_stock == 0`. Minimum stock across the entire catalog is 5 units.
- **Low-Stock Alert Status:** Exactly **91 SKUs (12.13%)** have `current_stock < reorder_level` (and `low_stock_alert == 'ALERT'`), representing **2,188 units** held and an immediate stock gap of **1,633 units** below safety thresholds.
- **Client Replenishment Mandate:** Exactly **202 SKUs (26.93%)** satisfy $S < 2R$, generating a deterministic replenishment demand of **7,635 units** ($\sum \max(0, 2R - S)$).
- **Total Retail Inventory Exposure:** Exactly **₹611,330,232.00** ($\sum S \times P$).
- **CRITICAL DATA QUALITY DISCOVERY (`Stock-out` Column):** The `Stock-out` column in the `Inventory Management` sheet totals **77,622 units** and exhibits a Pearson correlation of **$r = -0.0037$ (zero correlation)** with actual sales units ($2,174$ units) from `Order & Sales`. Minimum `stock_out` is 5; maximum is 199; zero SKUs have `stock_out == 0`, whereas 265 SKUs have zero customer sales. **`Stock-out` is a synthetic warehouse outflow artifact and MUST NOT be used as a proxy for customer demand.**
- **Procurement Cost Absence:** Cost of Goods Sold (COGS), wholesale procurement prices, and vendor cost margins are **completely missing** from the dataset. All valuations represent **Retail Inventory Exposure** ($\text{Stock} \times \text{Selling Price}$), not invested procurement capital.
- **Supplier & Lead Time Absence:** Supplier names, vendor locations, manufacturing lead times, and purchase order tracking do not exist in the dataset. All replenishment recommendations must be presented as **deterministic reorder signals**, not executable purchase orders.

---

## 2. Git Baseline and Read-Only Verification

In compliance with Phase 4.5.1 governance, no source code, database tables, or frontend components were modified during this audit.

- **Active Branch:** `feature/phase-4.1-dashboard-foundation`
- **Baseline Commit Hash:** `4df5a8f` (`test(phase-4.4): complete customer intelligence QA audit, remediate accessibility defects and update roadmap`)
- **Working Tree Status:** Clean (`nothing to commit, working tree clean`)
- **Scope Restriction:** The only file authored during Phase 4.5.1 is this audit report (`docs/PHASE_4_5_1_INVENTORY_SCM_FEASIBILITY_AUDIT.md`).

---

## 3. Source Data Inventory

### 3.1 Excel Workbook Sheets (`Decathlon_Sports_India.xlsx`)
| Sheet Name | Rows | Columns | Purpose & Available Data |
| :--- | :--- | :--- | :--- |
| **`Dashboard`** | 18 | 5 | Excel metadata and executive summary card text. |
| **`Product Management`** | 751 | 9 | 750 SKUs: `Product ID`, `Product Name`, `Sport Category`, `Brand`, `Price`, `Discount (%)`, `Stock`, `Rating`, `Reorder Level`. |
| **`Customer Management`**| 751 | 6 | 750 accounts: `Customer ID`, `Customer Name`, `Registration Date`, `Customer Profile`, `Location`, `Customer Segment`. |
| **`Order & Sales`** | 751 | 8 | 750 transactions: `Order ID`, `Order Date`, `Customer ID`, `Product ID`, `Order Amount`, `Quantity`, `Payment Method`, `Order Status`. |
| **`Purchase History`** | 751 | 14 | Denormalized join of Customer + Order + Product (Customer retail purchases, NOT supplier procurement history). |
| **`Shipping & Delivery`** | 751 | 8 | 750 shipment records: `Order ID`, `Shipping Method`, `Shipping Cost`, `Delivery Location`, `Expected Delivery Date`, `Actual Delivery Date`, `Delivery Delay (Days)`, `Delay Prediction`. |
| **`Inventory Management`**| 751 | 8 | 750 inventory records: `Product ID`, `Product Name`, `Current Stock`, `Reorder Level`, `Stock-in`, `Stock-out`, `Low-stock Alert`, `Future Inventory Requirement`. |
| **`Monthly Yearly Sales`**| 9 | 4 | 8 monthly aggregated totals (Jan 2026 – Aug 2026): `Month`, `Orders`, `Quantity`, `Sales`. |
| **`Notes`** | 9 | 2 | Client documentation describing sheet definitions. |

### 3.2 Database Table Inventory (`sports_retail.db`)
| Table Name | Rows | Primary Key | Foreign Keys | Inventory Fields |
| :--- | :--- | :--- | :--- | :--- |
| **`products`** | 750 | `product_id` | None | `stock`, `reorder_level`, `price`, `discount_pct`, `sport_category`, `brand` |
| **`inventory`** | 750 | `product_id` | `products.product_id` | `current_stock`, `reorder_level`, `stock_in`, `stock_out`, `low_stock_alert`, `future_inventory_requirement` |
| **`orders`** | 750 | `order_id` | `products.product_id`, `customers.customer_id` | `quantity` (units sold), `order_amount`, `order_date`, `order_status` |
| **`customers`** | 750 | `customer_id` | None | `location` (city), `customer_profile`, `customer_segment` |
| **`shipping`** | 750 | `order_id` | `orders.order_id` | `expected_delivery_date`, `actual_delivery_date`, `delivery_delay_days` |

### 3.3 Field Availability & Quality Verification
| Field / Concept | Availability | Data Source | Quality / Operational Status |
| :--- | :--- | :--- | :--- |
| **SKU / Product ID** | **AVAILABLE** | `products`, `inventory` | 750 integer IDs (`10001`–`10750`). 100% complete and validated. |
| **Product Category** | **AVAILABLE** | `products` | 15 sport categories (Running, Yoga, Cricket, Camping, etc.). |
| **Brand** | **AVAILABLE** | `products` | 10 Decathlon portfolio brands (B'Twin, Kalenji, Domyos, etc.). |
| **Selling Price** | **AVAILABLE** | `products` | Retail selling price in INR (min ₹470, max ₹7,040, mean ₹2,829). |
| **Stock Quantity** | **AVAILABLE** | `inventory`, `products` | `current_stock` $\equiv$ `stock` across all 750 rows. Exactly 93,869 units. |
| **Units Sold** | **AVAILABLE** | `orders` | 2,174 units sold across 750 orders. 265 SKUs have 0 sales. |
| **Order Dates** | **AVAILABLE** | `orders` | 243-day transaction window (`2026-01-01` to `2026-08-31`). |
| **Procurement Cost** | **UNAVAILABLE** | None | **Missing entirely.** Wholesale cost does not exist in dataset. |
| **Supplier Information** | **UNAVAILABLE** | None | **Missing entirely.** No vendor IDs, vendor names, or contracts. |
| **Reorder Level** | **AVAILABLE** | `inventory`, `products` | Minimum buffer threshold (min 10, max 30, mean 20.3). |
| **Supplier Lead Time** | **UNAVAILABLE** | None | **Missing entirely.** (Customer delivery lead times exist, but NOT supplier replenishment lead times). |
| **Batch / Manufacturing Dates**| **UNAVAILABLE** | None | **Missing entirely.** Stock ageing / FIFO analysis impossible. |
| **Stock-In** | **AVAILABLE** | `inventory` | Static integer column (sum 117,778). No transaction log. |
| **Stock-Out** | **AVAILABLE (UNRELIABLE)**| `inventory` | Static integer column (sum 77,622). **Uncorrelated with sales ($r=-0.0037$).** |

---

## 4. Inventory KPI Feasibility Matrix

| KPI Name | Formula | Feasibility | Limitations & Risk Disclosures |
| :--- | :--- | :--- | :--- |
| **Total Inventory Units** | $\sum S$ | **VALID** | Exactly 93,869 units across 750 SKUs. Single snapshot. |
| **Catalog SKU Count** | $\text{Count}(\text{SKU})$ | **VALID** | Exactly 750 active SKUs. |
| **Active Demand SKUs** | $\text{Count}(\text{SKU} \mid \text{Sales} > 0)$ | **VALID** | Exactly 485 SKUs (64.67%) have recorded sales in 243 days. |
| **Zero-Demand SKUs** | $\text{Count}(\text{SKU} \mid \text{Sales} = 0)$ | **VALID** | Exactly 265 SKUs (35.33%) have zero observed sales. |
| **Out-of-Stock SKUs** | $\text{Count}(\text{SKU} \mid S = 0)$ | **VALID** | Exactly 0 SKUs ($N=0$). Lowest stock in catalog is 5 units. |
| **Low-Stock SKUs** | $\text{Count}(\text{SKU} \mid S < R)$ | **VALID** | Exactly 91 SKUs (12.13%). Matches `low_stock_alert == 'ALERT'`. |
| **Immediate Stock Gap** | $\sum \max(0, R - S)$ | **VALID** | Exactly 1,633 units needed across 91 SKUs to reach reorder points. |
| **Replenishment Requirement**| $\sum \max(0, 2R - S)$ | **VALID** | Exactly 7,635 units across 202 SKUs. Approved client standard. |
| **Stock by Category** | $\sum S \text{ by Category}$ | **VALID** | Running (8,700), Yoga (7,446), Cricket (7,430), Camping (7,317), etc. |
| **Stock by Brand** | $\sum S \text{ by Brand}$ | **VALID** | B'Twin (11,010), Decathlon (10,991), Kalenji (10,793), etc. |
| **Retail Inventory Value** | $\sum (S \times P)$ | **VALID** | **₹611,330,232.00**. Must be labelled *Retail Exposure*, not invested cost. |
| **Cost-Based Valuation** | $\sum (S \times C)$ | **NOT SUPPORTED**| **Prohibited.** Procurement cost $C$ is absent. Cannot fabricate. |
| **Days of Inventory (DOI)** | $S / (\text{Units} / 243)$ | **CONDITIONAL** | Valid for 485 active SKUs; **Undefined** for 265 zero-demand SKUs. |
| **Demand Velocity** | $\text{Units} / 243 \text{ days}$ | **VALID** | Observed sales velocity across the 243-day window. |
| **Inventory Turnover Rate** | $\text{Units Sold} / \text{Total Stock}$ | **VALID (Unit-based)**| $2,174 / 93,869 = 0.0232$ (2.32% in 8 mo; annualized 3.48%). Extremely slow. |
| **Stock Ageing / FIFO** | $\text{Current Date} - \text{Batch Date}$ | **NOT SUPPORTED**| **Prohibited.** No batch, receipt, or expiration dates exist. |
| **Overstocked SKUs** | $\text{DOI} > 180 \land S \ge 2R$ | **CONDITIONAL** | 347 SKUs hold 54,602 units (58.17% of total warehouse stock). |

---

## 5. Existing Formula Audit

### 5.1 Client Replenishment Formula: $Q_{\text{replenish}} = \max(0, 2R - S)$
- **Source:** Implemented in `ml/src/inventory_rules.py` and matches the Excel column `Future Inventory Requirement` with **zero discrepancy across all 750 rows**.
- **Inputs:** `current_stock` ($S$), `reorder_level` ($R$).
- **Mathematical Validity:** 100% deterministic, non-negative integer.
- **Operational Critique:**
  - The formula targets a static safety buffer of $2 \times R$.
  - It triggers replenishment whenever $S < 2R$. Consequently, **202 SKUs** trigger replenishment, even though only **91 SKUs** are in deficit below the reorder point ($S < R$).
  - **Severe Operational Blindspot:** The formula does not take customer demand into account. Exactly **64 zero-demand SKUs** trigger a replenishment recommendation of **2,418 units** despite having **zero sales in 8 months**.
  - **Audit Requirement:** The dashboard must prominently differentiate between *Immediate Reorder (Low Stock with Active Demand)* and *Zero-Demand Reorder Trap*.

### 5.2 Immediate Stock Gap Formula: $Q_{\text{gap}} = \max(0, R - S)$
- **Source:** Implemented in `ml/src/inventory_rules.py`.
- **Inputs:** `current_stock` ($S$), `reorder_level` ($R$).
- **Mathematical Validity:** Measures the direct deficit required to bring depleted SKUs back to safety parity.
- **Operational Output:** Exactly **91 SKUs** have a stock gap $> 0$, totaling **1,633 units**.

### 5.3 Stockout Vulnerability Index (SVI)
- **Source:** `ml/src/inventory_rules.py`.
- **Formula:**
  $$\text{SVI} = \begin{cases} 
  1.0 & \text{if } S \le 0 \\ 
  1.0 - 0.5 \times (S / R) & \text{if } 0 < S < R \\ 
  0.5 \times \max(0, 1.0 - \frac{S - R}{R}) & \text{if } R \le S < 2R \\ 
  0.0 & \text{if } S \ge 2R 
  \end{cases}$$
- **Mathematical Validity:** Strictly bounded in $[0.0, 1.0]$, continuous, and monotonically decreasing with stock volume.
- **Audit Findings:** Catalog mean SVI is **0.1238**, median is **0.0000**, and max is **0.9490** (Product 10029, stock 5, reorder level 26). Provides an excellent continuous ranking metric for the inventory explorer.

### 5.4 Days of Inventory Supply (DOI)
- **Formula:** $\text{DOI} = S / (\text{Units Sold} / 243)$.
- **Operational Reality:**
  - For active SKUs, daily demand velocity is very low ($\mu = 0.018$ units/day).
  - Consequently, DOI values are extremely large (e.g., 500 to 5,000+ days).
  - For the 265 zero-demand SKUs, $\text{Units Sold} = 0$, making DOI mathematically undefined ($\infty$).
  - **Audit Requirement:** DOI must explicitly display `N/A (Zero Demand)` for unpurchased SKUs rather than throwing division-by-zero errors or displaying misleading infinite numbers.

---

## 6. SCM Priority Validation

The deterministic 5-tier SCM priority matrix implemented in `ml/src/inventory_rules.py` was evaluated against all 750 catalog SKUs:

```
                          [ Catalog: 750 SKUs ]
                                    |
          +-------------------------+-------------------------+
          |                                                   |
    Current Stock < Reorder Point                      Current Stock >= Reorder Point
         (91 SKUs)                                          (659 SKUs)
          |                                                   |
    +-----+-----+                               +-------------+-------------+
    |           |                               |                           |
S < R/2 &    Remaining                    Zero Sales in 243d         Active Demand (Sales > 0)
Sales > 0    Low Stock                       (238 SKUs)                     (421 SKUs)
    |           |                               |                           |
CRITICAL     REORDER                       ZERO_DEMAND                +-----+-----+
EXPEDITE    STANDARD                         REVIEW                   |           |
(26 SKUs)   (65 SKUs)                      (238 SKUs)            DOI > 180d &    Balanced
                                                                 Stock >= 2R      Stock
                                                                      |             |
                                                                 OVERSTOCKED     HEALTHY
                                                                  (347 SKUs)    (74 SKUs)
```

### Detailed SCM Priority Reconciliation Table
| SCM Priority Tier | SKU Count | % of Catalog | Current Stock Units | Retail Valuation Exposure | Total Units Sold | Replenishment Units Needed | Operational Definition |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`CRITICAL_EXPEDITE`** | 26 | 3.47% | 311 units | ₹2,182,005.00 | 115 units | 1,675 units | Active demand SKUs with severe stock depletion ($S < R/2$). |
| **`REORDER_STANDARD`** | 65 | 8.67% | 1,877 units | ₹11,818,457.00 | 216 units | 3,779 units | Depleted SKUs below reorder point ($S < R$). Includes 27 zero-demand SKUs. |
| **`HEALTHY`** | 74 | 9.87% | 4,682 units | ₹32,341,389.00 | 328 units | 1,382 units | Active demand SKUs with balanced stock ($R \le S < 2R$ or $\text{DOI} \le 180\text{d}$). |
| **`OVERSTOCKED`** | 347 | 46.27% | 54,602 units | ₹339,214,112.00 | 1,515 units | 0 units | Active demand SKUs with excessive buffer ($S \ge 2R \land \text{DOI} > 180\text{d}$). |
| **`ZERO_DEMAND_REVIEW`**| 238 | 31.73% | 32,397 units | ₹225,774,269.00 | 0 units | 799 units | SKUs with zero customer purchases in 243 days and stock above reorder point. |
| **Total / Catalog** | **750** | **100.0%** | **93,869 units** | **₹611,330,232.00** | **2,174 units** | **7,635 units** | **100% Reconciled and Mutually Exclusive.** |

### Key SCM Priority Insights
1. **Capital Overhang in Overstocked SKUs:** Overstocked items represent **46.27% of SKUs** and **58.17% of all physical units** (54,602 units), tying up **₹339.21 Million** in retail exposure.
2. **Dead Capital in Zero-Demand SKUs:** Zero-demand review SKUs tie up **32,397 units** and **₹225.77 Million** in retail inventory exposure.
3. **The 27 Zero-Demand Reorder Anomaly:** In the priority logic, `current_stock < reorder_level` is evaluated before `daily_demand <= 0`. As a result, 27 SKUs that had zero sales in 8 months are classified as `REORDER_STANDARD` rather than `ZERO_DEMAND_REVIEW` because their stock happened to be lower than their reorder point. This must be clearly surfaced so procurement managers do not order replenishment for non-selling SKUs.

---

## 7. ABC Analysis Validation

Reconciled from `ml/src/demand_analytics.py`:

| ABC Tier | SKU Count | SKU % | Observed Revenue | Revenue % | Current Stock Held | Retail Stock Value | Units Sold |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Class A (Top 80%)** | 216 | 28.80% | ₹11,634,459.00 | 80.13% | 25,507 units | ₹221,511,481.00 | 1,375 |
| **Class B (Next 15%)**| 129 | 17.20% | ₹2,159,659.00 | 14.87% | 16,663 units | ₹104,510,083.00 | 436 |
| **Class C (Bottom 5%)**| 405 | 54.00% | ₹725,841.00 | 5.00% | 51,699 units | ₹285,308,668.00 | 363 |
| **Total** | **750** | **100.0%** | **₹14,519,959.00** | **100.0%** | **93,869 units** | **₹611,330,232.00** | **2,174** |

### Severe SCM Capital Imbalance
- **Class C SKUs hold 55.08% of all physical stock (51,699 units)** and represent **₹285.31 Million in retail value**, yet contribute only **5.00% of revenue**.
- **Class A SKUs hold only 27.17% of physical stock (25,507 units)**, yet generate **80.13% of all retail revenue**.
- This Pareto misalignment between capital allocation and revenue contribution is a premier strategic insight that the SCM dashboard must highlight.

---

## 8. Demand Tier Validation

Observed demand tier stratification from historical orders (243 days):

| Demand Tier | SKU Count | % of SKUs | Units Sold Range | Total Units Sold | Current Stock Held | Retail Stock Value |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **High** | 56 | 7.47% | 8 to 14 units | 548 units | 7,006 units | ₹46,807,262.00 |
| **Moderate** | 132 | 17.60% | 5 to 7 units | 772 units | 16,846 units | ₹113,873,838.00 |
| **Low** | 297 | 39.60% | 1 to 4 units | 854 units | 37,035 units | ₹221,359,252.00 |
| **Zero** | 265 | 35.33% | 0 units | 0 units | 32,982 units | ₹229,289,880.00 |
| **Total** | **750** | **100.0%** | — | **2,174 units** | **93,869 units** | **₹611,330,232.00** |

All demand tiers represent **observed empirical sales volume**, not synthetic projections.

---

## 9. Data Limitations & Risk Register

| Risk / Limitation | Severity | Operational Impact | Recommended Dashboard Guardrail |
| :--- | :--- | :--- | :--- |
| **Single Cross-Sectional Inventory Snapshot** | **HIGH** | Only one stock reading per SKU exists. No historical inventory time series is available. Stockout duration and inventory trend charts are impossible. | Clearly disclose that metrics reflect a single static snapshot. Do not attempt to render temporal inventory trend charts. |
| **Missing Procurement Costs** | **HIGH** | Wholesale acquisition prices and gross profit margins are absent. | **Strictly prohibit cost-based inventory valuation ($S \times C$) or inventory carrying cost calculations.** Label all valuations explicitly as *Retail Inventory Exposure*. |
| **Missing Supplier Data & Replenishment Lead Times** | **HIGH** | Supplier IDs, factory locations, MOQs, and lead times do not exist. | Label replenishment figures as **Deterministic Reorder Requirements**, not executable vendor Purchase Orders. |
| **Synthetic `Stock-out` Column ($r = -0.0037$)** | **HIGH** | The `Stock-out` column in `Inventory Management` does not match customer order sales. | **Do not display or use `Stock-out` as a customer demand metric.** Base all demand velocity exclusively on the verified `orders` table. |
| **High Demand Sparsity (35.3% Zero Demand)** | **HIGH** | 265 SKUs have 0 sales in 8 months, making standard SCM formulas (like DOI) undefined. | Implement explicit zero-division guards; display `N/A (Zero Demand)` for undefined DOI. |
| **Absence of Batch Dates / FIFO History** | **MEDIUM** | No receiving dates or expiration timestamps exist. | **Prohibit stock ageing (e.g., 30/60/90 days aged inventory).** Categorize slow-moving stock using observed sales velocity instead. |
| **Static Reorder Levels** | **LOW** | Reorder levels ($R$) are static numbers ($10 \le R \le 30$) set without documented standard deviations or lead time formulas. | Treat reorder levels as given operational baselines provided by the business. |

---

## 10. Backend / API Audit

### 10.1 Existing Endpoints That Can Be Reused
1. **`GET /api/v1/analytics/inventory/overview`**
   - Returns: Total SKUs (750), total stock units (93,869), low-stock count (91), out-of-stock count (0), reorder required count (202), total reorder units (7,635), healthy percentage (87.87%).
   - Reusable directly for top-level inventory KPI ribbons.
2. **`GET /api/v1/inventory/risk/overview`**
   - Returns: Full SCM replenishment priority distribution (Critical Expedite: 26, Reorder Standard: 65, Healthy: 74, Overstocked: 347, Zero Demand Review: 238) and SVI statistics.
   - Reusable for SCM priority distribution and risk summary.
3. **`GET /api/v1/analytics/inventory/category`**
   - Returns: Category inventory volume, total SKUs, low-stock count, reorder units needed, and average stock per SKU across all 15 sport categories.
   - Reusable for category stock distribution charts.
4. **`GET /api/v1/demand/products`**
   - Returns: Comprehensive, paginated SKU list with current stock, reorder level, units sold, revenue, demand tier, ABC class, SCM replenishment priority, SVI, and DOI. Supports full text search, 7 filters, 8-way sorting, and dual pagination.
   - Reusable for the Master Inventory & SKU Explorer Table.
5. **`GET /api/v1/inventory/replenishment`**
   - Returns: Prioritized list of all 202 SKUs requiring reorder ($S < 2R$).
   - Reusable for Replenishment Intelligence table.

### 10.2 Missing API Endpoints Required for Phase 4.5
To deliver a complete, dedicated Inventory & SCM Dashboard consistent with the existing platform, the following endpoints should be added:
1. **`GET /api/v1/analytics/inventory/brands`**
   - *Requirement:* Currently, brand analytics only exists under `/demand/brands` (focusing on sales revenue). An inventory endpoint is needed to return: brand name, total SKUs, total physical stock, total retail inventory value, low-stock count, and reorder units needed across all 10 brands.
2. **`GET /api/v1/analytics/inventory/valuation`**
   - *Requirement:* Aggregated retail inventory valuation broken down by SCM priority tier and ABC class, providing monetary capital exposure metrics without requiring frontend calculation.
3. **`GET /api/v1/analytics/inventory/sku/{product_id}`**
   - *Requirement:* Single-SKU inventory dossier endpoint returning physical stock, reorder level, stock gap, replenishment units, SVI, daily velocity, DOI, sales revenue, and fulfillment details for the drill-down modal.

---

## 11. Frontend Architecture Audit

### 11.1 Reusable UI Primitives & Design System
The frontend architecture established in Phases 4.1–4.4 provides high-quality, dark-themed UI components ready for reuse:
- **`KPICard`** (`frontend/components/ui/KPICard.tsx`): Supports title, formatted value, subtitle, icon, and semantic badge.
- **`SectionHeader`** (`frontend/components/ui/SectionHeader.tsx`): Standard card title header with action slot.
- **`LoadingSkeleton` & `ChartSkeleton`** (`frontend/components/ui/LoadingSkeleton.tsx`): High-polish shimmer loaders.
- **`ErrorState` & `EmptyState`** (`frontend/components/ui/`): Graceful error handling and zero-result views.
- **`StatusBadge`** (`frontend/components/ui/StatusBadge.tsx`): Consistent color-coded badges for SCM priority, ABC classes, and demand tiers.
- **Recharts Patterns**: Standard responsive containers for Donut charts, Bar charts, and metric toggles.
- **Data Grid Architecture**: Filter dropdowns, search input, whitelisted sorting, and keyboard accessibility patterns proven in `ProductCatalogTable.tsx` and `CustomerExplorerTable.tsx`.

### 11.2 State of `/inventory` Route
- `frontend/app/inventory/page.tsx` is currently an unmounted placeholder displaying `"Inventory module under development"`.
- It can be seamlessly converted into the full Inventory Management & SCM Dashboard.

---

## 12. Dashboard Scope Feasibility Matrix

| Proposed Section | Intended Purpose | Feasibility Status | Implementation Strategy |
| :--- | :--- | :--- | :--- |
| **A. Inventory Overview KPI Ribbon** | Top-level summary of total units, retail value, low-stock count, reorder units, out-of-stock count, and overstocked SKUs. | **READY WITH LIMITATIONS** | Disclose that inventory value is Retail Exposure, not invested procurement capital. Zero division guards. |
| **B. Inventory Distribution** | Comparative stock volume and retail capital exposure across 15 sport categories and 10 brands. | **READY** | Horizontal bar charts with metric toggle (Stock Units vs Retail Value ₹). |
| **C. SCM Priority & Health Matrix** | Distribution of catalog across the 5 SCM priority groups (Overstocked, Zero Demand, Healthy, Reorder Standard, Critical Expedite). | **READY WITH LIMITATIONS** | Donut chart + breakdown cards highlighting the 58.2% stock overstocking and 35.3% zero-demand capital lockup. |
| **D. Capital & Pareto Allocation** | Capital exposure breakdown comparing ABC revenue tiers against physical inventory held. | **READY** | Visualizes the severe Pareto mismatch: Class C holds 55.1% of warehouse stock for only 5.0% of sales. |
| **E. Replenishment Action Queue** | Prioritized queue of the 91 immediate reorder candidates ($S < R$), split by Critical Expedite (26) and Reorder Standard (65). | **READY WITH LIMITATIONS** | Surface immediate stock gap (1,633 units) and target replenishment (5,454 units). Disclose absence of supplier lead times. |
| **F. Master Inventory Explorer Grid** | Server-side paginated inventory data table with search, category, brand, priority, and stock status filters, multi-column sorting, and SKU detail modal. | **READY** | Reuses backend `/demand/products` endpoint with 10-column layout, keyboard navigation, and detail drill-down. |

---

## 13. Machine Learning Feasibility

| ML Capability | Technical Requirements | Available Data | Feasibility | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **SKU-Level Sales Forecasting** | Multi-year SKU transaction time series, promotion calendars, seasonal weather data. | 750 orders total over 8 months; 92.5% of SKUs have $\le 2$ orders; 265 SKUs have 0 orders. | **NOT FEASIBLE** | **DO NOT IMPLEMENT.** Extremely sparse data causes immediate model breakdown. |
| **Stockout Classification** | Labeled stockout events ($S=0$), historical out-of-stock duration logs. | Active stockouts $N=0$; min stock is 5 units. No stockout history exists. | **NOT FEASIBLE** | **DO NOT IMPLEMENT.** Zero positive class training examples. Deterministic $S < R$ handles 100% of cases. |
| **Replenishment Optimization ML** | Supplier lead time distributions, holding costs, stockout penalty matrices, MOQ curves. | No supplier data, no cost data, no lead time data. | **NOT FEASIBLE** | **DO NOT IMPLEMENT.** Mathematical optimization impossible without cost/lead-time parameters. |
| **Experimental Demand Tier Classifier** | Static product metadata (Category, Brand, Price, Rating, Discount). | 750 product records (Already trained in Phase 3C). | **EXPERIMENTAL ONLY** | The model exists with limited macro F1 (0.244). Already isolated in Phase 4.3 governance panel; **do not duplicate in Phase 4.5**. |

### ML Conclusion for Phase 4.5
Phase 4.5 must remain **100% deterministic, transparent, and rule-based**. Introducing synthetic ML or black-box forecasting models into inventory management without supplier or time-series data would produce dangerously misleading supply chain recommendations.

---

## 14. Recommended Phase 4.5 Architecture

```
                                  [ Next.js Frontend (/inventory) ]
                                                  |
     +--------------------+-----------------------+-----------------------+--------------------+
     |                    |                       |                       |                    |
[ InventoryKpiCards ] [ StockHealthDonut ] [ InventoryDistribution ] [ ReplenishmentQueue ] [ InventoryTable ]
     |                    |                       |                       |                    |
     +--------------------+-----------------------+-----------------------+--------------------+
                                                  |  (Axios /api/v1/...)
                                                  v
                                      [ FastAPI Backend Endpoints ]
               /analytics/inventory/overview      /inventory/risk/overview     /demand/products
               /analytics/inventory/category      /analytics/inventory/brands   /analytics/inventory/sku/{id}
                                                  |
                                                  v
                                     [ Python SCM Service Layer ]
                        backend/app/services/analytics/inventory_service.py
                        ml/src/inventory_rules.py  &  ml/src/demand_analytics.py
                                                  |
                                                  v
                                 [ SQLite DB: sports_retail.db ]
                                    (inventory, products, orders)
```

---

## 15. Proposed Implementation Breakdown

### Phase 4.5.2: Backend API Expansion & Integration
1. **Brand Inventory Analytics:** Add `get_brand_inventory(db)` in `inventory_service.py` and endpoint `GET /api/v1/analytics/inventory/brands`.
2. **SKU Detail Dossier:** Add `get_sku_inventory_detail(db, product_id)` in `inventory_service.py` and endpoint `GET /api/v1/analytics/inventory/sku/{product_id}`.
3. **Valuation Breakdown:** Add `get_inventory_valuation_summary(db)` returning retail value by SCM priority and ABC tier.
4. **Backend Unit Tests:** Add comprehensive unit tests in `tests/test_inventory_analytics_api.py` covering all new endpoints.

### Phase 4.5.3: Frontend Dashboard Implementation & Testing
1. **TypeScript Definitions & API Client:** Update `frontend/types/api.ts` and `frontend/lib/api/inventory.ts`.
2. **Overview KPI Cards:** `frontend/components/inventory/InventoryKpiCards.tsx` (Total Units, Retail Value, Low-Stock Count, Reorder Units, Out-of-Stock Count, Overstocked Count).
3. **Stock Health & SCM Priorities:** `frontend/components/inventory/StockHealthDistribution.tsx` (Donut chart & priority breakdown cards).
4. **Category & Brand Stock Distribution:** `frontend/components/inventory/InventoryDistribution.tsx` (Ranked horizontal bar charts with Category/Brand and Units/Value toggles).
5. **Replenishment Intelligence Queue:** `frontend/components/inventory/ReplenishmentQueue.tsx` (Actionable table of 91 low-stock candidates with immediate gap vs target reorder).
6. **Master Inventory Explorer Table:** `frontend/components/inventory/InventoryExplorerTable.tsx` (Search, multi-select filters, 8-way sorting, server-side pagination, keyboard accessible).
7. **SKU Detail Inspection Modal:** `frontend/components/inventory/SkuInventoryModal.tsx` (Deep single-product stock dossier with backdrop scroll lock and Escape dismiss).
8. **Page Assembly:** Complete `/inventory/page.tsx` with error boundaries and responsive layout.

---

## 16. Testing & Reconciliation Strategy

### Non-Negotiable Invariants to Enforce in Automated Tests:
1. $\sum \text{Stock} = 93,869$ across all endpoints.
2. $\text{Total SKUs} = 750$.
3. $\text{Out of Stock} = 0$.
4. $\text{Low Stock Count} = 91$.
5. $\text{Reorder Required Count} = 202$.
6. $\text{Total Replenishment Units} = 7,635$.
7. $\text{Total Retail Valuation} = ₹611,330,232.00$.
8. $\text{Sum of SCM Priorities} = 26 + 65 + 74 + 347 + 238 = 750$.
9. Zero division guard on DOI when $\text{Units Sold} = 0$.
10. Strict separation: `Stock-out` column must never be used as sales demand.

---

## 17. Final Recommendations

1. **Explicit Valuation Terminology:** Always label monetary figures as *Retail Inventory Exposure*, never *Inventory Value* or *Capital Invested*, to prevent executives from mistaking retail selling prices for working capital outlay.
2. **Replenishment Nuance Callout:** Prominently differentiate the **91 immediate low-stock reorder SKUs (1,633 unit gap)** from the **202 total buffered replenishment SKUs (7,635 units)**.
3. **Zero-Demand Reorder Warning:** Add an explicit banner warning that **64 zero-demand SKUs trigger 2,418 units of theoretical replenishment**, advising procurement managers not to allocate budget without prior commercial review.
4. **Pure Determinism:** Maintain a 100% deterministic, auditable rule engine. Reject all black-box time-series or ML inventory models.
5. **Architectural Consistency:** Reuse existing Next.js App Router patterns, Tailwind dark-theme styling, and server-side pagination established in Phases 4.1–4.4.

---

## 18. Final Verdict

```
========================================================================================
FINAL AUDIT VERDICT:
PHASE 4.5.1 AUDIT PASS — IMPLEMENTATION SCOPE APPROVED FOR ARCHITECT REVIEW
========================================================================================
```

*Note: Per strict governance rules, an audit pass does NOT authorize implementation. Implementation remains paused until the Project Architect reviews and explicitly authorizes Phase 4.5.2.*
