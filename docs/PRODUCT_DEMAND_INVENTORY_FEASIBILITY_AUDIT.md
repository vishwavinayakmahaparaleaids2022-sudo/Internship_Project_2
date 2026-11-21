# Product Demand & Inventory Risk Feasibility Audit

**Project**: Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System (Decathlon Sports India)  
**Phase**: Phase 3C.1 — Product Demand & Inventory Risk Feasibility Audit  
**Author**: Machine Learning Engineering Team  
**Reviewer / Project Architect**: ChatGPT / Technical Project Reviewer  
**Audit Date**: November 2026  
**Audited Database**: `data/database/sports_retail.db` (Normalized SQLite 3NF)  
**Primary Source Asset**: `data/raw/Decathlon_Sports_India.xlsx`  
**Audit Metrics Artifact**: `ml/metrics/demand_inventory_feasibility_audit.json`  
**Audit Script**: `scripts/demand_inventory_audit.py`  
**Audit Test Suite**: `tests/test_ml_demand_inventory_audit.py` (8 passing unit tests)  
**Status**: AUDIT COMPLETE — GOVERNANCE RECOMMENDATIONS FORMULATED  

---

## 1. Executive Summary

This feasibility audit was conducted prior to writing any implementation code or training any models for **Product Demand Prediction**, **Demand Velocity Analysis**, **Inventory Risk Scoring**, and **Replenishment Forecasting**.

Following the rigorous methodological precedent established in Phase 3B.1, this audit evaluated whether the actual client-provided dataset contains the mathematical properties, sample density, and causal signals necessary to support genuine machine learning models.

### Key Audit Conclusions:
1. **Product Demand is Extremely Sparse:**  
   Across 750 product SKUs and 750 total customer orders over an 8-month period (242 days), **265 products (35.33%) have zero sales**, **297 products (39.60%) have exactly one order**, and **132 products (17.60%) have exactly two orders**. In total, **92.53% of all SKUs have $\le 2$ transactions**. Treating this data as a product-level time-series or fitting high-capacity regression models is mathematically indefensible.
2. **Product Attributes Have Zero Linear Correlation with Demand:**  
   Catalog price ($r = -0.0040$), discount percentage ($r = -0.0460$), product rating ($r = -0.0584$), and catalog stock ($r = -0.0379$) exhibit virtually zero correlation with observed order volume. A category-mean baseline explains only **1.12% of variance** ($R^2 = 0.0112$).
3. **Inventory Targets are 100% Deterministic Business Rules:**  
   - `future_inventory_requirement` is identical to the exact formula:  
     $$\max(0, 2 \times \text{reorder\_level} - \text{current\_stock})$$  
     for **750 out of 750 records (100.0%)**.
   - `low_stock_alert` is identical to the boolean condition:  
     $$\text{low\_stock\_alert} = \begin{cases} \text{'ALERT'} & \text{if } \text{current\_stock} < \text{reorder\_level} \\ \text{'OK'} & \text{if } \text{current\_stock} \ge \text{reorder\_level} \end{cases}$$  
     for **750 out of 750 records (100.0%)**.
   - Training supervised ML models to approximate exact, known arithmetic formulas is fundamentally anti-pattern engineering.
4. **Active Stockouts are Non-Existent ($N=0$):**  
   Minimum catalog current stock is 5 units (maximum 249 units). There is **zero historical stockout signal** in the dataset, rendering supervised stockout classification impossible.
5. **Decoupled Inventory Telemetry:**  
   `stock_out` in the `inventory` table has a correlation of **$r = -0.0037$** with actual units sold in the `orders` table, confirming it is an independent synthetic attribute rather than linked operational telemetry.

---

## 2. Verified Dataset Statistics

All figures below have been independently computed directly from the SQLite database (`data/database/sports_retail.db`) and verified by automated unit tests:

```text
                        CATALOG DEMAND PROFILE (750 SKUs)
                         
  [35.33% Zero Orders]      [39.60% 1 Order]      [17.60% 2 Orders]   [7.47% >=3]
  -------------------------------------------------------------------------------
  265 SKUs                  297 SKUs              132 SKUs            56 SKUs
  =================================================================   ===========
  92.53% of Catalog (694 SKUs) with <= 2 Orders Total                Active Tails
```

### 2.1 Product Order Frequency Distribution

| Order Frequency | SKU Count | Percentage of Catalog | Cumulative SKUs | Cumulative % | Operational Classification |
| :---: | :---: | :---: | :---: | :---: | :--- |
| **0 Orders** | **265** | **35.33%** | 265 | 35.33% | Zero Demand / Dead Stock |
| **1 Order** | **297** | **39.60%** | 562 | 74.93% | Single-Transaction SKUs |
| **2 Orders** | **132** | **17.60%** | 694 | 92.53% | Occasional Repeat SKUs |
| **3 Orders** | 42 | 5.60% | 736 | 98.13% | Moderate Activity |
| **4 Orders** | 9 | 1.20% | 745 | 99.33% | High Velocity |
| **5 Orders** | 4 | 0.53% | 749 | 99.87% | High Velocity |
| **7 Orders** | 1 | 0.13% | 750 | 100.00% | Catalog Peak Velocity |
| **Total** | **750** | **100.00%** | — | — | — |

### 2.2 Demand Metric Moments

| Metric | Total Orders ($Y_1$) | Total Units Sold ($Y_2$) | Total Revenue (INR) |
| :--- | :---: | :---: | :---: |
| **Mean** | 1.0000 | 2.8987 units | ₹19,359.95 |
| **Median (P50)** | 1.0000 | 2.0000 units | ₹7,819.50 |
| **Standard Deviation** | 0.9980 | 3.2752 units | ₹28,509.36 |
| **Minimum** | 0 | 0 units | ₹0.00 |
| **Maximum** | 7 | 21 units | ₹237,930.00 |
| **Skewness** | +1.2363 | +1.5111 | +2.7842 |
| **Kurtosis** | +2.5748 | +3.1202 | +10.9521 |

---

## 3. Product Demand Analysis (Cross-Sectional Aggregations)

### 3.1 Category-Level Aggregation (15 Sport Categories)

| Sport Category | SKU Count | Zero-Demand SKUs | Zero-Demand % | Total Orders | Total Units | Total Revenue (INR) | Mean Orders / SKU | Mean Units / SKU |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Yoga** | 65 | 22 | 33.85% | 67 | 209 | ₹1,519,802.00 | 1.03 | 3.22 |
| **Running** | 65 | 21 | 32.31% | 66 | 189 | ₹1,263,526.00 | 1.02 | 2.91 |
| **Cricket** | 58 | 20 | 34.48% | 62 | 185 | ₹1,181,736.00 | 1.07 | 3.19 |
| **Camping** | 54 | 19 | 35.19% | 58 | 166 | ₹1,189,063.00 | 1.07 | 3.07 |
| **Swimming** | 51 | 17 | 33.33% | 57 | 154 | ₹870,901.00 | 1.12 | 3.02 |
| **Skating** | 55 | 19 | 34.55% | 55 | 148 | ₹1,113,114.00 | 1.00 | 2.69 |
| **Hiking** | 46 | 11 | 23.91% | 54 | 146 | ₹1,033,815.00 | 1.17 | 3.17 |
| **Badminton** | 55 | 18 | 32.73% | 52 | 158 | ₹944,954.00 | 0.95 | 2.87 |
| **Football** | 41 | 14 | 34.15% | 46 | 114 | ₹768,132.00 | 1.12 | 2.78 |
| **Fitness** | 49 | 19 | 38.78% | 44 | 126 | ₹1,096,621.00 | 0.90 | 2.57 |
| **Cycling** | 50 | 18 | 36.00% | 44 | 131 | ₹553,432.00 | 0.88 | 2.62 |
| **Boxing** | 41 | 15 | 36.59% | 43 | 136 | ₹839,154.00 | 1.05 | 3.32 |
| **Table Tennis** | 45 | 21 | 46.67% | 37 | 122 | ₹1,010,401.00 | 0.82 | 2.71 |
| **Basketball** | 35 | 14 | 40.00% | 34 | 98 | ₹609,660.00 | 0.97 | 2.80 |
| **Tennis** | 40 | 17 | 42.50% | 31 | 92 | ₹525,648.00 | 0.78 | 2.30 |

*Finding:* Mean orders per SKU hover strictly between **0.78 and 1.17** across all 15 categories. Zero-demand SKU proportion is uniform across categories (~24% to 47%), reflecting semi-random allocation in the synthetic workbook.

### 3.2 Brand-Level Aggregation (10 Brands)

| Brand Name | SKU Count | Zero-Demand SKUs | Zero-Demand % | Total Orders | Total Units | Total Revenue (INR) | Mean Orders / SKU |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Decathlon** | 83 | 27 | 32.53% | 89 | 261 | ₹1,701,936.00 | 1.07 |
| **B'Twin** | 86 | 28 | 32.56% | 86 | 240 | ₹1,610,368.00 | 1.00 |
| **WEDZE** | 75 | 23 | 30.67% | 81 | 240 | ₹1,470,437.00 | 1.08 |
| **Domyos** | 77 | 27 | 35.06% | 79 | 222 | ₹1,767,585.00 | 1.03 |
| **Quechua** | 67 | 24 | 35.82% | 78 | 229 | ₹1,592,307.00 | 1.16 |
| **Nabaiji** | 68 | 24 | 35.29% | 72 | 211 | ₹1,382,156.00 | 1.06 |
| **Kalenji** | 83 | 35 | 42.17% | 70 | 206 | ₹1,390,135.00 | 0.84 |
| **Artengo** | 66 | 23 | 34.85% | 68 | 209 | ₹1,367,718.00 | 1.03 |
| **Kipsta** | 68 | 25 | 36.76% | 65 | 191 | ₹1,058,618.00 | 0.96 |
| **Perfly** | 77 | 29 | 37.66% | 62 | 165 | ₹1,178,699.00 | 0.81 |

---

## 4. Demand Target Feasibility Evaluation

### Candidate A: Product Order Count ($Y \in \{0, 1, \dots, 7\}$)
- **Nature**: Highly discrete, zero-inflated count target.
- **Correlations with Catalog Features**:
  - `price`: $-0.0040$
  - `discount_pct`: $-0.0460$
  - `rating`: $-0.0584$
  - `current_stock`: $-0.0379$
  - `reorder_level`: $+0.0745$
- **Feasibility Verdict**: **NOT SUITABLE FOR ML REGRESSION**.  
  Any standard regressor (Linear, Ridge, Random Forest) will converge to predicting the constant mean of $\sim 1.00$. The category-level mean baseline achieves an $R^2$ of only **0.0112** (explaining 1.1% of variance).

### Candidate B: Product Quantity Sold ($Y \in [0, 21]$)
- **Nature**: Highly correlated with order count ($r = 0.8864$), but introduces random discrete noise (1 to 5 units per order).
- **Feasibility Verdict**: **NOT SUITABLE FOR ML REGRESSION**.  
  Category-level baseline achieves $R^2 = 0.0066$ (0.66% variance explained). The same fundamental signal absence applies.

### Candidate C: Demand Classification (Cross-Sectional Tiering)
1. **Binary Target (Zero Demand vs. Active Demand):**
   - Class 0 (0 Orders): 265 SKUs (35.33%)
   - Class 1 ($\ge 1$ Order): 485 SKUs (64.67%)
   - **Baseline Risk:** A majority-class predictor achieves 64.67% accuracy, but has **0% specificity** and a balanced accuracy of 0.5000 (replicating the Phase 3B alert-rate dilemma).
2. **4-Tier Target (Zero, Low, Moderate, High):**
   - Tier 0 (Zero Orders): 265 SKUs (35.33%)
   - Tier 1 (1 Order): 297 SKUs (39.60%)
   - Tier 2 (2 Orders): 132 SKUs (17.60%)
   - Tier 3 ($\ge 3$ Orders): 56 SKUs (7.47%)
- **Feasibility Verdict**: **EXPERIMENTAL ONLY**.  
  Can be implemented as an experimental cross-sectional SKU categorization tool for portfolio demonstration, provided it is transparently evaluated with Stratified Cross-Validation against the majority baseline (39.60% accuracy, 0.2500 balanced accuracy).

### Candidate D: Time-Series Demand Velocity
- **Observation Window**: 242 days (January 1 to August 30, 2026).
- **Transaction Density**: 92.53% of SKUs have $\le 2$ transactions across 8 months.
- **Feasibility Verdict**: **NOT SUITABLE FOR ML TIME-SERIES**.  
  Attempting ARIMA, SARIMA, Prophet, or LSTM per-SKU forecasting on 1 or 2 isolated timestamps is mathematically impossible. Demand velocity must be computed as a **deterministic analytical aggregation** ($\text{Units Sold} / \text{Days}$), not an ML forecast.

---

## 5. Inventory Target Feasibility Evaluation

| Candidate Target | Type | Ground Truth Outcome? | Deterministic Formula? | ML Value Add Over Rule? | Governance Verdict |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Future Inventory Requirement** | Numerical | No (Derived) | **YES: $\max(0, 2R - S)$ (100.0%)** | **None (Harmful)** | **RULE-BASED ONLY** |
| **Low-Stock Alert** | Categorical | No (Derived) | **YES: $S < R$ (100.0%)** | **None (Harmful)** | **RULE-BASED ONLY** |
| **Stockout Risk (Active Stockout)** | Binary | No ($N=0$ positive cases) | N/A | **Zero (Infeasible)** | **NOT SUITABLE FOR ML** |
| **Stockout Vulnerability Index** | Continuous | Analytical KPI | **YES: $\frac{R - S}{R}$** | **None (Rule-based)** | **RULE-BASED ONLY** |
| **Reorder Urgency Tier** | Ordinal | SCM Decision | Deterministic Policy Matrix | **None (Rule-based)** | **RULE-BASED ONLY** |

### Critical Proofs:
1. `future_inventory_requirement == max(0, 2 * reorder_level - current_stock)`:
   - Matches exactly **750 out of 750 records (100.0%)**.
2. `low_stock_alert == ('ALERT' if current_stock < reorder_level else 'OK')`:
   - Matches exactly **750 out of 750 records (100.0%)**.
   - 91 ALERTS (12.13%), 659 OK (87.87%).
3. Active Stockouts:
   - Minimum stock in entire database is **5**.
   - Active stockout count ($current\_stock == 0$) = **0**.

---

## 6. Feature-Target Leakage Investigation

| Feature Name | Origin Table | Role in Demand Prediction | Role in Inventory Prediction | Leakage Risk Classification |
| :--- | :--- | :--- | :--- | :--- |
| `product_id` | `products` | Prohibited | Prohibited | **Arbitrary Identifier** (Overfitting hazard) |
| `sport_category`, `brand` | `products` | Valid Predictor | Valid Context | **Valid Feature** |
| `price`, `discount_pct`, `rating` | `products` | Valid Predictor | Valid Context | **Valid Feature** |
| `current_stock`, `reorder_level` | `inventory` | Valid Snapshot Feature | **DIRECT TARGET LEAKAGE** | **100% Deterministic Leakage** if predicting `future_inventory_requirement` or `low_stock_alert` |
| `stock_out`, `stock_in` | `inventory` | Synthetic Disconnected Column | Redundant Static Column | **Synthetic Uncorrelated Feature** ($r = -0.0037$ with sales) |
| `quantity`, `order_amount` | `orders` | **DIRECT TARGET LEAKAGE** | Post-Order Feature | **Direct Target Component** (Cannot be used to predict demand) |
| `future_inventory_requirement` | `inventory` | Target / Inventory Metric | **TARGET VARIABLE** | **Direct Target Leakage** |
| `low_stock_alert` | `inventory` | Target / Inventory Metric | **TARGET VARIABLE** | **Direct Target Leakage** |

---

## 7. Baseline Results

The following deterministic baselines were established directly on the database records:

### 7.1 Regression Baselines (Product Demand)

| Baseline Strategy | Target A: Order Count MAE | Target A: Order Count RMSE | Target A: $R^2$ | Target B: Units Sold MAE | Target B: Units Sold RMSE | Target B: $R^2$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Mean Baseline** | 0.7067 | 0.9973 | 0.0000 | 2.4960 | 3.3941 | -0.0754 |
| **Median Baseline** | 0.7067 | 0.9973 | 0.0000 | 2.4960 | 3.3941 | -0.0754 |
| **Category-Mean Baseline** | 0.7327 | 0.9918 | **+0.0112** | 2.5594 | 3.2622 | **+0.0066** |
| **Zero Baseline ($0$)** | 1.0000 | 1.4123 | -1.0054 | 2.8987 | 4.3720 | -0.7843 |

### 7.2 Classification Baselines (Product Demand & Inventory)

| Target Task | Strategy | Accuracy | Balanced Accuracy | Precision | Recall | Macro F1 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Binary Demand (Zero vs. Active)** | Predict Active (Class 1) | **64.67%** | **0.5000** | 0.6467 | 1.0000 | 0.3927 |
| **4-Tier Demand (Zero/Low/Mod/High)** | Predict Low (Tier 1) | **39.60%** | **0.2500** | 0.3960 | 1.0000 | 0.1418 |
| **Low-Stock Alert (OK vs. ALERT)** | Deterministic Rule ($S < R$) | **100.00%** | **1.0000** | 1.0000 | 1.0000 | 1.0000 |
| **Low-Stock Alert (OK vs. ALERT)** | Majority Baseline (Predict OK) | **87.87%** | **0.5000** | 0.8787 | 1.0000 | 0.4677 |

---

## 8. Candidate Model Feasibility Table

| # | Proposed Module / Target | Mathematical Nature | Evaluated Feasibility | Final Governance Decision | Specific Rationale |
| :---: | :--- | :--- | :--- | :--- | :--- |
| **1** | **Product Order Count** | Continuous Count | $R^2 < 0.012$ | **NOT SUITABLE FOR ML** | Severe sparsity (92.5% $\le 2$ orders); catalog features lack causal variance. |
| **2** | **Product Quantity Sold** | Discrete Units | $R^2 < 0.007$ | **NOT SUITABLE FOR ML** | Identical signal absence; discrete order quantity variance. |
| **3** | **Demand Tier Classification** | 4-Tier Ordinal | Balanced Acc = 0.25 | **EXPERIMENTAL ONLY** | Suitable solely as an experimental cross-sectional categorization demonstration. |
| **4** | **Time-Series Demand Velocity** | Temporal Rate | 1-2 points per SKU | **NOT SUITABLE FOR ML** | Mathematically infeasible time series; must be deterministic analytics. |
| **5** | **Future Inventory Requirement** | Integer Quantity | Exact arithmetic | **RULE-BASED ONLY** | 100% deterministic formula $\max(0, 2R - S)$. ML is redundant and error-prone. |
| **6** | **Low-Stock Alert** | Binary Status | Exact boolean | **RULE-BASED ONLY** | 100% deterministic rule ($S < R$). ML provides zero value over a 1-line check. |
| **7** | **Stockout Risk Occurrence** | Binary Status | $N=0$ positive cases | **NOT SUITABLE FOR ML** | No observed stockouts exist in the dataset; supervised classification impossible. |
| **8** | **Inventory Replenishment Engine** | Decision Policy | Supply Chain Math | **RULE-BASED ONLY** | Classic deterministic SCM logic (EOQ, safety stock, deficit ordering). |

---

## 9. Recommended Architecture for Phase 3C Implementation

To avoid overengineering, eliminate synthetic data traps, and build a high-performance system, Phase 3C must be structured into three cleanly separated layers:

```text
+-----------------------------------------------------------------------------------+
|                        PHASE 3C RECOMMENDED ARCHITECTURE                          |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|  [ LAYER 1: DETERMINISTIC DEMAND ANALYTICS ENGINE ]                               |
|  * Fast SQL / SQLAlchemy aggregations across products and orders                  |
|  * Historical demand velocity: Daily / Monthly sales rate per SKU                 |
|  * Category & Brand sales velocity benchmarks                                     |
|  * Pareto (ABC) Revenue analysis (Top 20% SKUs generating 80% revenue)            |
|                                                                                   |
|  [ LAYER 2: DETERMINISTIC INVENTORY SCM RISK ENGINE ]                             |
|  * Exact SCM Formulations:                                                        |
|    - Low-Stock Detection: Current Stock < Reorder Level (100% fidelity)           |
|    - Replenishment Deficit: max(0, 2 * Reorder Level - Current Stock)             |
|    - Stockout Vulnerability Index: (Reorder Level - Current Stock) / Reorder Level|
|    - Days of Inventory Supply (DOI): Current Stock / Daily Demand Velocity        |
|    - Action Priority Matrix: CRITICAL / REORDER_NOW / HEALTHY / OVERSTOCKED       |
|                                                                                   |
|  [ LAYER 3: EXPERIMENTAL DEMAND TIER ML CLASSIFIER (OPTIONAL / DEMO ONLY) ]       |
|  * Lightweight cross-sectional classifier (Random Forest / Logistic Regression)   |
|  * Classifies SKUs into 4 Demand Tiers (Zero, Low, Moderate, High)                |
|  * Strictly labeled as "Experimental Heuristic Model" in UI                       |
|  * Evaluated against 5-Fold Stratified CV majority baselines                      |
|                                                                                   |
+-----------------------------------------------------------------------------------+
```

---

## 10. Limitations

1. **Synthetic Nature of Client Data:**  
   The Excel workbook exhibits clear indicators of synthetic generation (decoupled `stock_out`, semi-random product sales, uniform category sales). Real-world supply chain dynamics (promotional lift, lead-time variance, seasonality) cannot be inferred from synthetic rows.
2. **Short Operational Horizon:**  
   The entire sales history spans 242 days with only 750 orders total. This volume is insufficient for statistical time-series forecasting.
3. **Absence of Stockout Labels:**  
   Because Decathlon India maintains positive stock across all catalog items (minimum stock 5), true stockout probability cannot be learned empirically without censoring assumptions.

---

## 11. Final Feasibility Decision

### **GOVERNANCE DECISION:**
1. **APPROVED FOR RULE-BASED IMPLEMENTATION:**  
   Inventory Risk Engine, Low-Stock Alerts, Future Inventory Requirements, Replenishment Ordering, and Demand Velocity Analytics.
2. **APPROVED AS EXPERIMENTAL DEMONSTRATION ONLY:**  
   Cross-Sectional SKU Demand Tier Classifier.
3. **REJECTED FOR ML MODELING:**  
   Time-Series Demand Forecasting, Raw Quantity Sold Regression, Supervised Stockout Classification.

---

## 12. Proposed Next Phase (Phase 3C.2 Scope)

Upon architectural review and approval, **Phase 3C.2** will implement:

1. **`ml/src/inventory_rules.py`**:  
   Production implementation of deterministic SCM inventory risk scoring, stockout vulnerability index, days-of-supply calculations, and replenishment recommendation engine.
2. **`ml/src/demand_analytics.py`**:  
   Deterministic demand velocity calculation, category velocity benchmarking, and ABC revenue classification.
3. **`ml/src/models/demand_classifier.py` (Experimental)**:  
   Lightweight, documented cross-sectional demand tier classifier with strict feature whitelist and benchmark reporting against majority baselines.
4. **Integration Unit Tests**:  
   Exhaustive test coverage for SCM rule fidelity, edge cases, and deterministic outputs.
