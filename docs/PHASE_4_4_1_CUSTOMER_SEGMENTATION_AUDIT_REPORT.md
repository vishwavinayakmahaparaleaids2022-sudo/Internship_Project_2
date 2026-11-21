# Phase 4.4.1 — Customer Segmentation & Customer Intelligence Feasibility Audit Report

**Project:** Decathlon Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System  
**Phase:** 4.4.1 — Customer Segmentation & Customer Intelligence Feasibility Audit  
**Role:** Senior Data Scientist, Data Engineer, ML Architect, Analytics Architect, and Frontend Architect  
**Status:** ✅ Complete — Audit & Planning Only (Strictly Read-Only)  
**Target Module:** `/customers` (Customer Segmentation & Customer Intelligence Dashboard)  
**Authorizing Phase:** Phase 4.3 Closed; Phase 4.4 Authorized by Project Architect  
**Active Branch:** `feature/phase-4.1-dashboard-foundation`  
**Base Commit:** `28bbc1c`  

---

## 1. Executive Summary

A comprehensive, evidence-based feasibility audit of customer data quality, relational schemas, analytical distributions, machine learning clustering feasibility, and API readiness was conducted for **Phase 4.4 — Customer Segmentation & Customer Intelligence**.

### Core Audit Findings:
1. **The Single-Order Dataset Constraint (Strict 1:1 Bijection):**
   - The database contains **exactly 750 customer records** (`customers.customer_id` 20001 to 20750) and **exactly 750 order records** (`orders.order_id` 50001 to 50750).
   - Every single customer placed **exactly 1 order** during the 243-day observation window (January 1 – August 31, 2026).
   - The orders-per-customer distribution is completely degenerate: $\text{Min} = 1$, $\text{Max} = 1$, $\text{Mean} = 1.0000$, $\text{Std Dev} = 0.0000$.
2. **Traditional RFM Analysis Limitations:**
   - **Frequency ($F$):** Zero variance across all 750 records. Frequency provides **zero discriminatory or analytical value**. Traditional $3\times3\times3$ RFM scoring grids or frequency quintiles collapse entirely into an $R \times M$ 2D space.
   - **Customer Lifetime Value (CLV):** In this historical window, historical CLV is mathematically identical to single-order monetary spend ($CLV \equiv \text{Order Amount}$).
   - **Retention & Churn Predictions:** Unsupportable. Without a single repeat purchase in the recorded history, computing cohort retention curves, churn hazard rates, or repeat-purchase probabilities (e.g., BG/NBD models) is methodologically impossible without fabricating synthetic transactions. In strict compliance with client rules, **no fabricated repeat purchases will be introduced**.
3. **High-Value Analytically Viable Segmentation Dimensions:**
   - **Monetary Value Stratification ($M$):** Customer spend spans ₹470.00 to ₹70,405.00 (Mean: ₹19,359.95, Median: ₹16,613.00). An asymmetric Pareto/percentile tiering (**VIP Top 20%**, **Mid-Tier 50%**, **Core Shopper 30%**) cleanly stratifies customer value.
   - **Geographic Distribution:** Exactly 10 Tier 1 and Tier 2 Indian metropolitan cities with remarkably balanced representation (64 to 82 customers each).
   - **Life-Stage Demographics:** `customer_profile` provides 3 distinct demographic cohorts: **Mature** (357, 47.6%), **Adult** (267, 35.6%), and **Young Adult** (126, 16.8%). (Note: No raw `age` or `gender` columns exist in the database).
   - **Sport Discipline Affinities:** 15 sport categories (led by Yoga, Running, Cricket, Camping, Swimming) and 10 portfolio brands.
   - **Recency Timing ($R$):** Order dates span January 1 to August 31, 2026 (0 to 242 days since purchase relative to the reference date of August 31, 2026).
4. **Machine Learning Clustering Verdict:**
   - Evaluated K-Means clustering on normalized feature vectors `[order_amount, quantity, days_since_order, catalog_price, shipping_cost]`.
   - Resulting Silhouette scores for $k=2..6$ remain consistently low (**0.21 to 0.25**), indicating an absence of compact, separated geometric clusters.
   - **Verdict:** Unsupervised ML clustering is **NOT defensible as an authoritative segmentation system**. Segmenting customers deterministically via statistical percentiles and demographic/category affinities provides far superior explainability, stability, and operational value for Decathlon store managers.
5. **Existing API Readiness & Gap Analysis:**
   - Existing endpoints in `backend/app/api/v1/analytics/customers.py` provide:
     - `GET /segments`: Pre-existing catalog segments (`Regular`, `New`, `Occasional`, `Premium`).
     - `GET /cities`: 10-city geographic aggregation.
     - `GET /profiles`: Demographic profile tier distribution (`Mature`, `Adult`, `Young Adult`).
   - Necessary enhancements for Phase 4.4.2:
     - `GET /api/v1/analytics/customers/overview`: 6-KPI customer overview summary.
     - `GET /api/v1/analytics/customers/value-tiers`: Empirical spend segmentation (VIP Top 20%, Mid 50%, Core 30%).
     - `GET /api/v1/analytics/customers/recency`: Recency distribution cohorts.
     - `GET /api/v1/analytics/customers/list`: Paginated master customer explorer with search, multi-filter composability, and sorting.

---

## 2. Initial Git State & Safety Check

- **Active Branch:** `feature/phase-4.1-dashboard-foundation`
- **Current Commit:** `28bbc1c` (`fix(phase-4.3): remediate QA accessibility defects and reconcile ABC documentation`)
- **Working Tree:** Clean, verified zero unstaged changes.
- **Operating Policy:** Strictly read-only audit. No production source files, database records, or frontend modules are modified.

---

## 3. Data Engineering & Schema Inspection

### 3.1 Relational Schema Analysis
The relational SQLite database ([`data/database/sports_retail.db`](file:///d:/Sports-Retail-Analytics/data/database/sports_retail.db)) was inspected directly via `PRAGMA table_info`:

```sql
-- Customers Table Schema (750 rows)
customer_id          INTEGER PRIMARY KEY (20001 - 20750)
customer_name        VARCHAR(100) NOT NULL (e.g. 'Customer 20001')
registration_date    DATE NOT NULL (2025-01-01 to 2026-09-02)
customer_profile     VARCHAR(50) NOT NULL ('Mature', 'Adult', 'Young Adult')
location             VARCHAR(50) NOT NULL (10 Indian metropolitan cities)
customer_segment     VARCHAR(50) NOT NULL ('Regular', 'New', 'Occasional', 'Premium')

-- Orders Table Schema (750 rows)
order_id             INTEGER PRIMARY KEY (50001 - 50750)
order_date           DATE NOT NULL (2026-01-01 to 2026-08-31)
customer_id          INTEGER NOT NULL (Foreign Key -> customers.customer_id)
product_id           INTEGER NOT NULL (Foreign Key -> products.product_id)
order_amount         FLOAT NOT NULL (Gross sales in INR)
quantity             INTEGER NOT NULL (Units purchased: 1 to 5)
payment_method       VARCHAR(50) NOT NULL (6 payment channels)
order_status         VARCHAR(50) NOT NULL ('Delivered', 'Processing', 'Shipped', 'Cancelled', 'Returned')

-- Shipping Table Schema (750 rows)
order_id             INTEGER PRIMARY KEY (Foreign Key -> orders.order_id)
shipping_method      VARCHAR(50) NOT NULL ('Standard', 'Express', 'Next Day', 'Same Day')
shipping_cost        FLOAT NOT NULL (₹50.00 to ₹250.00)
delivery_location    VARCHAR(50) NOT NULL (Matches customer location)
expected_delivery_date DATE NOT NULL
actual_delivery_date   DATE NOT NULL
delivery_delay_days  INTEGER NOT NULL (-3 to 14 days)
delay_prediction     VARCHAR(50) NOT NULL ('Low Risk', 'Medium Risk', 'High Risk')
```

### 3.2 Customer Demographic Quality Assessment
1. **Missing Values:** Zero nulls across all 6 columns of the `customers` table.
2. **Missing Demographic Fields:**
   - **No `age` column** exists in the table.
   - **No `gender` column** exists in the table.
   - Instead, the schema stores `customer_profile`, which acts as an engineered proxy for demographic life-stage cohorts:
     - `Mature`: **357 customers (47.6%)** — Gross sales: ₹6,716,224.00, AOV: ₹18,812.95
     - `Adult`: **267 customers (35.6%)** — Gross sales: ₹5,213,137.00, AOV: ₹19,524.86
     - `Young Adult`: **126 customers (16.8%)** — Gross sales: ₹2,590,598.00, AOV: ₹20,560.30
3. **Anonymized Customer Identifiers:**
   - `customer_name` follows an anonymized synthetic pattern: `"Customer 20001"` through `"Customer 20750"`.
   - This ensures full compliance with client privacy guidelines and zero exposure of personally identifiable information (PII).
4. **Geographic Distribution:**
   - Exactly 10 Indian cities are represented, with remarkable national balance:
     - Bengaluru: 82 customers (10.93%) | ₹16,93,539.00 (AOV: ₹20,652.91)
     - Kolkata: 82 customers (10.93%) | ₹15,67,529.00 (AOV: ₹19,116.21)
     - Hyderabad: 81 customers (10.80%) | ₹14,28,248.00 (AOV: ₹17,632.69)
     - Nagpur: 79 customers (10.53%) | ₹16,50,636.00 (AOV: ₹20,894.13)
     - Chennai: 79 customers (10.53%) | ₹14,78,190.00 (AOV: ₹18,711.27)
     - Mumbai: 76 customers (10.13%) | ₹12,53,949.00 (AOV: ₹16,499.33)
     - Pune: 70 customers (9.33%) | ₹15,77,026.00 (AOV: ₹22,528.94 — Highest City AOV!)
     - Delhi: 69 customers (9.20%) | ₹11,85,011.00 (AOV: ₹17,174.07)
     - Jaipur: 68 customers (9.07%) | ₹14,65,835.00 (AOV: ₹21,556.40)
     - Ahmedabad: 64 customers (8.53%) | ₹12,19,996.00 (AOV: ₹19,062.44)

---

## 4. Customer-Order Relationship & The "Single-Order" Constraint

### 4.1 Relationship Cardinality
- Unique customer IDs in `customers`: **750**
- Unique customer IDs in `orders`: **750**
- Join intersection: **750 (100% matched)**
- Customers with 0 orders: **0**
- Customers with > 1 order: **0**
- Orders per customer distribution: Exactly **1 order per customer**.

```text
Orders per Customer Distribution:
  1 order:  750 customers (100.0%)
  2+ orders:   0 customers (0.0%)
  Mean:     1.0000 orders
  Std Dev:  0.0000 orders
```

### 4.2 Data Quality Finding: Registration vs Order Date Asynchrony
An analysis of elapsed calendar days between `customers.registration_date` and `orders.order_date` revealed:
- `orders.order_date` range: January 1, 2026 – August 31, 2026
- `customers.registration_date` range: January 1, 2025 – September 2, 2026
- **Mean Elapsed Days:** 184.8 days
- **Same-Day Order & Registration:** 2 customers (0.3%)
- **Purchased After Registration ($\Delta > 0$):** 589 customers (78.5%)
- **Purchased Before Registration Date ($\Delta < 0$):** **159 customers (21.2%)**
  - *Root Cause Analysis:* In retail e-commerce, it is standard practice for guest shoppers to place an order first, and subsequently register or claim their customer account weeks or months later. Alternatively, this reflects batch ETL synchronization artifacts from legacy Decathlon store registers.
  - *Analytical Recommendation:* The dashboard must document this as an empirical data observation and avoid claiming that registration strictly precedes purchasing.

---

## 5. RFM Analysis Feasibility Assessment

The classical RFM model is evaluated against the Decathlon data:

| RFM Dimension | Data Source | Feasibility in Current Dataset | Mathematical & Analytical Verdict |
| :--- | :--- | :--- | :--- |
| **Recency ($R$)** | `orders.order_date` relative to anchor date `2026-08-31` | ✅ **Fully Viable** | Spans 0 to 242 days. Mean: 121.7 days, Median: 122.0 days. Bimonthly recency cohorts provide strong operational re-engagement signals. |
| **Frequency ($F$)** | `orders.order_id` count per customer | ❌ **Completely Inviable** | Constant value of 1.0 across all 750 records ($\text{Variance} = 0.000$). Any quintile or binning algorithm fails or yields a single degenerate bucket. |
| **Monetary ($M$)** | `orders.order_amount` | ✅ **Highly Viable** | Spans ₹470.00 to ₹70,405.00. Standard deviation: ₹12,795.53. Exhibits wide commercial variance suitable for high-value stratification. |

### The "Frequency Collapse" Architectural Verdict:
Traditional RFM segmentation (e.g., Champions, Loyal Customers, At Risk, Can't Lose Them) requires $F > 1$ to identify repeat buying loyalty. Applying standard RFM logic to a single-order dataset produces artificial or misleading classifications.

**Proposed Methodological Solution:**  
Replace traditional RFM with a **Modified RM-B Model (Recency + Monetary + Basket/Discipline)**:
1. **Recency ($R$):** Elapsed days relative to the dataset boundary (August 31, 2026).
2. **Monetary Spend Tier ($M$):** Asymmetric Pareto value classification based on empirical spend.
3. **Discipline Affinity ($B$):** Primary sport category and brand preference.
4. **Life-Stage Context ($P$):** Mature, Adult, or Young Adult profile tier.

---

## 6. Customer Value Segmentation Feasibility

### 6.1 Empirical Spend Distribution
- **Total Customer Spend:** ₹14,519,959.00
- **Total Units Purchased:** 2,174 units
- **Average Spend per Customer (AOV):** ₹19,359.95
- **Median Spend per Customer:** ₹16,613.00
- **Spend Spread:** ₹470.00 to ₹70,405.00
- **Units per Customer Spread:** 1 to 5 units (Mean: 2.90 units)

### 6.2 Recommended Customer Value Segmentation (Pareto Tiering)
To avoid arbitrary round numbers, we evaluate empirical percentiles:
- 30th percentile: **₹8,589.00**
- 80th percentile: **₹32,762.00**

This yields a robust, executive-grade 3-tier value segmentation:

| Value Segment | Threshold Criteria | Customer Count | Catalog Pct | Total Revenue | Revenue Share | Average Spend |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **VIP / High Value** | Spend $\ge$ ₹32,762.00 (Top 20%) | 150 | 20.0% | ₹6,954,493.00 | **47.9%** | **₹46,363.29** |
| **Mid-Tier Shopper** | ₹8,589.00 $\le$ Spend $<$ ₹32,762.00 (Next 50%) | 375 | 50.0% | ₹6,584,051.00 | **45.3%** | **₹17,557.47** |
| **Core / Value Shopper** | Spend $<$ ₹8,589.00 (Bottom 30%) | 225 | 30.0% | ₹981,415.00 | **6.8%** | **₹4,361.84** |
| **Total** | — | **750** | **100.0%** | **₹14,519,959.00** | **100.0%** | **₹19,359.95** |

### 6.3 Audit of Pre-Existing Database Segments
The database table `customers` already includes a `customer_segment` column:
- `Regular`: 265 customers (35.3%) | Total: ₹5,007,648.00 | AOV: ₹18,896.78
- `New`: 188 customers (25.1%) | Total: ₹3,424,476.00 | AOV: ₹18,215.30
- `Occasional`: 155 customers (20.7%) | Total: ₹3,339,197.00 | AOV: ₹21,543.21
- `Premium`: 142 customers (18.9%) | Total: ₹2,748,638.00 | AOV: ₹19,356.61

**Cross-Tabulation Analysis (`customer_segment` vs Calculated Spend Tiers):**
```text
Calculated Value Tier:       Core Shopper (<₹8.6K)   Mid-Tier (₹8.6K-₹32.8K)   VIP (≥₹32.8K)   Total
Catalog Segment:
  New                                 62                       88                   38           188
  Occasional                          49                       75                   31           155
  Premium                             41                       72                   29           142
  Regular                             73                      140                   52           265
  Total                              225                      375                  150           750
```

**Critical Analytical Insight:**  
The catalog-assigned `customer_segment` has almost **no correlation with actual transaction spend**:
- In the `Premium` segment, 41 customers (28.9%) spent under ₹8,589 (Core Shopper), and their average order value (₹19,356) is actually lower than `Occasional` shoppers (₹21,543)!
- In the `New` segment, 38 customers placed VIP-level orders exceeding ₹32,762!
- *Conclusion:* The database `customer_segment` reflects a pre-order membership status or self-reported loyalty tier, whereas the calculated `value_tier` reflects actual realized financial contribution.
- *Recommendation:* Present **both** dimensions in the dashboard: compare catalog membership tiers against empirical financial spend tiers.

---

## 7. Machine Learning Clustering Feasibility Audit

### 7.1 Quantitative Evaluation
We tested unsupervised K-Means clustering on standardized feature vectors combining monetary, volume, recency, pricing, and shipping attributes (`[order_amount, quantity, days_since_order, catalog_price, shipping_cost]`):

| Clusters ($k$) | Silhouette Score | Davies-Bouldin Index | Calinski-Harabasz Score | Inertia |
| :---: | :---: | :---: | :---: | :---: |
| **$k=2$** | **0.2563** | 1.4646 | 276.23 | 2,738.6 |
| **$k=3$** | **0.2112** | 1.6584 | 236.70 | 2,295.4 |
| **$k=4$** | **0.2152** | 1.4910 | 217.58 | 2,000.0 |
| **$k=5$** | **0.2109** | 1.3518 | 204.12 | 1,789.2 |
| **$k=6$** | **0.2162** | 1.2782 | 197.92 | 1,609.4 |

### 7.2 Machine Learning Architecture Verdict
1. **Low Cluster Separation:** A Silhouette score below 0.35 indicates **weak, arbitrary cluster boundaries** with extensive overlap. The data consists of smooth continuous distributions without natural clusters.
2. **Feature Collinearity:** Order amount is roughly the product of quantity and catalog price. Clustering algorithms primarily split customers on high vs. low spend.
3. **Governance Recommendation:**  
   - **Do NOT rely on ML clustering for authoritative business segmentation.**
   - Statistical percentile stratification (VIP Top 20% / Mid 50% / Core 30%) is mathematically robust, 100% deterministic, and immediately interpretable by Decathlon store managers.
   - If an ML clustering visualization is included, it must be framed strictly as an **exploratory research visualization** accompanied by explicit Silhouette score disclosure ($0.21 - 0.25$), exactly adhering to the ML governance standards established in Phase 4.3.

---

## 8. Customer Purchase Behavior & Category Affinities

### 8.1 Sport Discipline Distribution
Customer order volume across all 15 sport categories:
- **Top 5 Disciplines:** Yoga (67), Running (66), Cricket (62), Camping (58), Swimming (57)
- **Middle Disciplines:** Skating (55), Hiking (54), Badminton (52), Football (46), Fitness (44), Cycling (44)
- **Specialty Disciplines:** Boxing (43), Table Tennis (37), Basketball (34), Tennis (31)

### 8.2 Brand Distribution
Customer order volume across Decathlon's 10 proprietary brands:
- Decathlon (89), B'Twin (86), WEDZE (81), Domyos (79), Quechua (78), Nabaiji (72), Kalenji (70), Artengo (68), Kipsta (65), Perfly (62).

### 8.3 Payment Channel Preferences
- Wallet: 142 orders (18.9%) | Net Banking: 133 orders (17.7%) | Cash on Delivery: 128 orders (17.1%)
- UPI: 121 orders (16.1%) | Credit Card: 115 orders (15.3%) | Debit Card: 111 orders (14.8%)

---

## 9. Customer Recency & Cohort Timing Analysis

### 9.1 Analytical Reference Date
- **Authoritative Anchor Date:** **August 31, 2026** (the close of the 243-day historical observation window).
- Elapsed days calculation: $\text{Recency} = \text{Date}(\text{2026-08-31}) - \text{orders.order_date}$.

### 9.2 Recency Cohort Distribution
| Recency Cohort | Elapsed Days Range | Customer Count | Pct of Base | Total Spend | Re-engagement Priority |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Active / Recent** | 0 – 60 days (July – August 2026) | 199 | 26.5% | ₹3,912,410.00 | High engagement; cross-sell active |
| **Moderate Recency** | 61 – 120 days (May – June 2026) | 186 | 24.8% | ₹3,601,248.00 | Routine follow-up; replenishment prompt |
| **Cooling Off** | 121 – 180 days (March – April 2026) | 195 | 26.0% | ₹3,854,192.00 | Win-back campaign candidate |
| **Dormant** | 181 – 243 days (Jan – Feb 2026) | 170 | 22.7% | ₹3,152,109.00 | Inactive; reactivation incentive needed |
| **Total** | — | **750** | **100.0%** | **₹14,519,959.00** | — |

---

## 10. Existing API Inventory & Gap Analysis

### 10.1 Existing Endpoints in Backend
The existing router in `backend/app/api/v1/analytics/customers.py` exposes:
1. `GET /api/v1/analytics/customers/segments`: Segment distribution (Regular, New, Occasional, Premium).
2. `GET /api/v1/analytics/customers/cities`: Geographic distribution across 10 cities.
3. `GET /api/v1/analytics/customers/profiles`: Profile tier distribution (Mature, Adult, Young Adult).

### 10.2 API Gap Matrix for Phase 4.4.2
To build a complete, production-grade Customer Intelligence Dashboard at `/customers`, the following API additions are recommended:

| Analytics Area | Existing Endpoint | Available Data | Gap Identified | Phase 4.4.2 Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **Customer Overview KPIs** | None | Scattered across `/analytics/overview` | Missing single unified payload for customer KPIs (Total Customers, Total Spend, AOV, Peak Spend, Units/Cust, Dominant City, Dominant Profile) | Implement `GET /api/v1/analytics/customers/overview` |
| **Value Tier Stratification** | None | Raw order spend in database | Missing pre-calculated empirical spend tiers (VIP Top 20%, Mid 50%, Core 30%) with thresholds and shares | Implement `GET /api/v1/analytics/customers/value-tiers` |
| **Recency & Cohort Timing** | None | Raw order dates in database | Missing recency cohort breakdown (0-60d, 61-120d, 121-180d, 181-243d) | Implement `GET /api/v1/analytics/customers/recency` |
| **Customer Explorer Grid** | None | Raw tables | Missing server-paginated, multi-filter customer list endpoint | Implement `GET /api/v1/analytics/customers/list` (with search, city/segment/profile/category/value_tier filters, 6-way sort, dual pagination) |
| **Catalog Segments** | `GET .../segments` | 4 segments with count, sales, AOV | Fully implemented & verified | **Reuse directly** |
| **Geographic Distribution** | `GET .../cities` | 10 cities with count, sales, AOV | Fully implemented & verified | **Reuse directly** |
| **Profile Demographics** | `GET .../profiles` | 3 profile tiers with count, sales, AOV | Fully implemented & verified | **Reuse directly** |

---

## 11. Proposed `/customers` Dashboard Architecture

The `/customers` dashboard will follow the design language established in Phase 4.1, 4.2, and 4.3 (Geist typography, dark enterprise navy/slate aesthetic, Recharts visualizations with `isAnimationActive={false}`, zero flexbox overflow via `min-w-0`):

```
frontend/app/customers/page.tsx
├── Section 1: Customer Overview KPI Ribbon (6 KPI Cards)
│   ├── Total Customers: 750
│   ├── Total Customer Sales: ₹1,45,19,959
│   ├── Average Spend per Customer (AOV): ₹19,360
│   ├── Peak Customer Purchase: ₹70,405 (#20076)
│   ├── Average Units per Basket: 2.90 units
│   └── Top Metropolitan Market: Bengaluru (82 customers, ₹16.94L)
│
├── Section 2: Customer Value Stratification & Catalog Membership
│   ├── Column 1 (lg:col-span-1): Empirical Value Tiers (Top 20% VIP, Mid 50%, Core 30% Donut & Stats)
│   └── Column 2 (lg:col-span-1): Catalog Membership Breakdown (Regular, New, Occasional, Premium Bar Chart)
│
├── Section 3: Geographic Distribution & Demographic Cohorts
│   ├── Column 1 (lg:col-span-1): 10-City Revenue & Customer Volume (Horizontal Ranked Bar Chart)
│   └── Column 2 (lg:col-span-1): Customer Life-Stage Profiles (Mature, Adult, Young Adult Donut & AOV Cards)
│
├── Section 4: Purchase Behavior & Recency Cohorts
│   ├── Column 1 (lg:col-span-1): Sport Discipline Affinities (Top 15 Sport Categories Ranked by Shoppers)
│   └── Column 2 (lg:col-span-1): Bimonthly Recency Cohorts (0-60d, 61-120d, 121-180d, 181-243d Pipeline)
│
├── Section 5: Master Customer Explorer (Server-Paginated Tabular Data Grid)
│   ├── Search bar (Customer ID, Customer Name, City)
│   ├── 5 Composable Dropdown Filters: City (10), Segment (4), Profile (3), Value Tier (3), Category (15)
│   ├── 6-Way Whitelisted Sorting: Spend, Units, Order Date, Recency Days, Customer ID
│   ├── Server Pagination (20 customers per page, 38 total pages)
│   └── Interactive Row Click -> Opens Customer Detail Modal
│
└── Section 6: Customer Detail Modal (`CustomerDetailModal.tsx`)
    ├── Customer Identity: Customer #ID, Anonymized Name, Registration Date, City
    ├── Commercial Snapshot: Order Date, Order ID, Gross Spend, Units, Payment Method, Order Status
    ├── Product Purchased: SKU ID, Product Title, Sport Category, Brand, Catalog Price, Rating
    └── Service & Delivery Outcome: Shipping Method, Cost, Delivery Delay Days, Risk Status
```

---

## 12. Privacy, Governance & Client Disclosure Protocol

1. **Zero Personally Identifiable Information (PII):** All customer names in the database are anonymized synthetic strings (`"Customer 20001"`). No emails, phone numbers, or residential addresses exist.
2. **Strict Dataset Truth Invariance:**
   - Explicitly disclose the single-order-per-customer constraint.
   - Do NOT display fake repeat purchase frequencies.
   - Do NOT display simulated retention curves or churn hazard probabilities.
   - Clearly state that recency is anchored to **August 31, 2026**.

---

## 13. Implementation Plan for Phase 4.4.2

### Backend Tasks:
1. **Task 4.12a: Schemas & Models Enhancement:**
   - Define `CustomerOverviewResponse`, `CustomerValueTierResponse`, `CustomerRecencyResponse`, `CustomerListItemSchema`, `CustomerListResponse`.
2. **Task 4.12b: Analytics Services Implementation:**
   - In `backend/app/services/analytics/customer_service.py`, implement:
     - `get_customer_overview()`
     - `get_customer_value_tiers()`
     - `get_customer_recency_cohorts()`
     - `get_customer_list()` (with search, composable filters, sorting, dual pagination).
3. **Task 4.12c: Router Enhancements:**
   - Update `backend/app/api/v1/analytics/customers.py` with the 4 new endpoints.
4. **Task 4.12d: Automated Unit Tests:**
   - Create `tests/test_customer_analytics_api.py` covering all endpoints, query parameters, bounds, and data reconciliation. Ensure 100% test pass rate.

### Frontend Tasks:
1. **Task 4.12e: Types & API Client:**
   - Update `frontend/types/api.ts` with customer schemas.
   - Add API methods in `frontend/lib/api/customers.ts` (or extend `analytics.ts`).
2. **Task 4.12f: Component Implementation (`frontend/components/customers/`):**
   - `CustomerKpiCards.tsx`: 6 overview KPI cards.
   - `CustomerValueTiers.tsx`: Empirical spend stratification donut + cards.
   - `CustomerGeography.tsx`: 10-city horizontal bar chart.
   - `CustomerProfiles.tsx`: Demographic profile life-stage breakdown.
   - `CustomerCategoryAffinities.tsx`: Sport category and brand preferences.
   - `CustomerRecencyCohorts.tsx`: Bimonthly recency funnel.
   - `CustomerExplorerTable.tsx`: Master server-paginated data table with search, filters, sorting, and row click inspection.
   - `CustomerDetailModal.tsx`: Drill-down inspection modal with full keyboard accessibility (`Escape`, backdrop click).
3. **Task 4.12g: Page Assembly:**
   - Assemble `frontend/app/customers/page.tsx`.
4. **Task 4.12h: Quality Verification:**
   - Run `pytest tests/ -q`, `npx tsc --noEmit`, and `npm run build`.

---

## 14. QA Plan for Phase 4.4.3

1. **Mathematical Reconciliation:** Verify 750 customers, 750 orders, ₹14,519,959.00 sales across all cards, charts, and table rows.
2. **API & Parameter Boundaries:** Test all filter combinations, sorting orders, search edge cases, and pagination bounds.
3. **Multi-Breakpoint Screenshots:** Capture full-page visual artifacts across Desktop (1440px), Laptop (1280px), Tablet (768px), and Mobile (375px).
4. **Regression Verification:** Full 8-route verification and test suite execution.

---

## 15. Audit Summary & Architectural Recommendation

| Dimension | Audit Finding | Recommended Strategy for Phase 4.4.2 |
| :--- | :--- | :--- |
| **Customer Count** | Exactly 750 records | Present exactly 750 active customers |
| **Order Frequency** | Exactly 1 order per customer ($\sigma = 0$) | Reject traditional RFM frequency; use Modified RM-B Model |
| **Customer Value** | Spend varies from ₹470 to ₹70,405 | Implement 3-tier Pareto percentile stratification (Top 20%, Mid 50%, Core 30%) |
| **Catalog Segments** | 4 segments present, weak spend correlation | Present catalog segments alongside empirical spend tiers |
| **Geographic Scope** | 10 metropolitan cities | Full 10-city ranked visual benchmark |
| **Demographics** | `customer_profile` (Mature, Adult, Young Adult) | Visual life-stage demographic distribution |
| **ML Clustering** | Low Silhouette scores ($0.21 - 0.25$) | Reject black-box clustering; use transparent, deterministic segmentation |
| **Privacy & PII** | Anonymized synthetic customer names | Zero PII exposure; full GDPR/client compliance |

**Phase Gate Status:**  
Phase 4.4.1 Feasibility Audit is **COMPLETE**. No source code or database records have been modified. Working tree is clean. Execution is halted pending Project Architect review and formal authorization for Phase 4.4.2.
