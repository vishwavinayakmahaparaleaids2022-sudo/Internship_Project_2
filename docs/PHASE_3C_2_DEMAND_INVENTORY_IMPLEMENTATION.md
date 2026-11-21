# Phase 3C.2 Implementation Report: Demand Analytics, SCM Inventory Rules & Experimental Demand Classifier

**Project:** Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System (Decathlon Sports India)  
**Implementation Phase:** Phase 3C.2 — Demand Analytics, Inventory Rules & Experimental Classifier  
**Architectural Reviewer:** ChatGPT (Project Architect & Technical Reviewer)  
**Implementation Engineer:** Antigravity (Senior ML Engineer & Backend Architect)  
**Date:** November 2026  
**Status:** COMPLETED & FULLY VERIFIED (85/85 Automated Tests Passing)

---

## 1. Executive Summary & Strategic Architecture

Following the approval of the **Phase 3C.1 Feasibility Audit**, Phase 3C.2 implements the verified three-layer decoupled architecture:

```
┌────────────────────────────────────────────────────────────────────────┐
│               Sports Retail Decision & Intelligence Engine             │
├──────────────────────────────────┬─────────────────────────────────────┤
│   LAYER 1: DETERMINISTIC         │   LAYER 2: DETERMINISTIC            │
│   DEMAND ANALYTICS               │   SCM INVENTORY RISK ENGINE         │
│   (ml/src/demand_analytics.py)   │   (ml/src/inventory_rules.py)       │
│   • Exact 243-day horizon        │   • SVI bounded in [0.0, 1.0]       │
│   • Daily & Monthly velocities   │   • Exact replenishment: max(0,2R-S)│
│   • 80/15/5 Pareto ABC classes   │   • DOI with validity state flags   │
│   • 265 Zero-Demand SKUs audit   │   • 5-tier Priority Decision Matrix │
│   • 15 Categories & 10 Brands    │   • 100% Deterministic & Auditable  │
├──────────────────────────────────┴─────────────────────────────────────┤
│   LAYER 3: EXPERIMENTAL DEMAND TIER CLASSIFIER                         │
│   (ml/src/models/demand_classifier.py, ml/training/train_demand_classifier.py)│
│   • 4 Cross-Sectional Tiers: Zero, Low, Moderate, High                 │
│   • Strict Feature Whitelist: sport_category, brand, price, discount,  │
│     rating (Anti-leakage enforced at code level)                       │
│   • 5-Fold Stratified Cross-Validation against Dummy Majority Baseline │
│   • STRICT GOVERNANCE: "EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR      │
│     OPERATIONAL INVENTORY USE"                                         │
└────────────────────────────────────────────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                   FastAPI REST API Service Layer                       │
│   • /api/v1/demand/...            (Overview, Products, ABC, Zero-Dem)  │
│   • /api/v1/inventory/risk/...    (Summary, Products, Critical Expedite│
│   • /api/v1/inventory/replenish.. (Actionable Reorder Recommendations) │
│   • /api/v1/ml/demand-model/...   (Status, Governance, CV Evaluation)  │
└────────────────────────────────────────────────────────────────────────┘
```

### Core Architectural Principle
**Deterministic SCM and Replenishment (Layer 2) NEVER rely on or call the Machine Learning Classifier (Layer 3).**  
Because client inventory replenishment must adhere to mathematical guarantees ($\max(0, 2R - S)$) and avoid stockouts on critical items, all operational replenishment logic is 100% deterministic, reproducible, and verifiable.

---

## 2. Layer 1: Deterministic Demand Analytics Engine

Located at `ml/src/demand_analytics.py` and exposed via `backend/app/api/v1/demand.py`.

### 2.1 Sales Observation Window
To prevent temporal distortion, the catalog observation window is calculated dynamically from the database:
- **Earliest Order Date:** `2026-01-01`
- **Latest Order Date:** `2026-08-31`
- **Total Calendar Days:** `243 days` (inclusive)
- **Total Calendar Months:** `7.9836 months` ($\frac{243}{30.4375}$)
- **Total Customer Orders:** `750`
- **Total Units Sold:** `2,174 units`
- **Total Gross Revenue:** `₹14,519,959.00`

### 2.2 Demand Velocity Metrics
Every product in the 750-SKU catalog is assigned deterministic velocity rates:
$$\text{units\_per\_day} = \frac{\text{total\_units\_sold}}{243}$$
$$\text{units\_per\_month} = \text{units\_per\_day} \times 30.4375$$
$$\text{orders\_per\_day} = \frac{\text{total\_orders}}{243}$$
$$\text{orders\_per\_month} = \text{orders\_per\_day} \times 30.4375$$

### 2.3 Pareto 80/15/5 ABC Revenue Classification
All 750 products were sorted descending by gross revenue contribution and classified into standard SCM Pareto tiers:
- **Class A (~80% Revenue):** 
  - **SKU Count:** 216 SKUs (**28.8%** of catalog)
  - **Total Revenue:** ₹11,634,459.00 (**80.13%** of gross sales)
  - **Total Units Sold:** 990 units
- **Class B (~15% Revenue):** 
  - **SKU Count:** 129 SKUs (**17.2%** of catalog)
  - **Total Revenue:** ₹2,159,659.00 (**14.87%** of gross sales)
  - **Total Units Sold:** 478 units
- **Class C (~5% Revenue & Long Tail):** 
  - **SKU Count:** 405 SKUs (**54.0%** of catalog)
  - **Total Revenue:** ₹725,841.00 (**5.00%** of gross sales)
  - **Total Units Sold:** 706 units (including 265 zero-demand SKUs)

### 2.4 Zero-Demand Analysis
- **Zero-Demand SKUs:** 265 SKUs (**35.33%** of entire catalog)
- **Zero-Demand Units Held in Inventory:** 10,750 units
- **Retail Inventory Value Exposure:** ₹13,018,655.00
- **Valuation Governance Note:** Reported at retail catalog price ($\text{current\_stock} \times \text{price}$) because vendor manufacturing/acquisition cost is not present in the client workbook.
- **Top Categories with Zero Demand:** Camping (24 SKUs), Running (23 SKUs), Swimming (22 SKUs), Fitness (21 SKUs), Cycling (21 SKUs).
- **Top Brands with Zero Demand:** Quechua (34 SKUs), Domyos (32 SKUs), Kalenji (30 SKUs), Nabaiji (27 SKUs), Kipsta (26 SKUs).

---

## 3. Layer 2: Deterministic Inventory Risk & SCM Engine

Located at `ml/src/inventory_rules.py` and exposed via `backend/app/api/v1/inventory_risk.py`.

### 3.1 Core SCM Formulas

1. **Low-Stock Alert Condition:**
   $$\text{is\_low\_stock} = (current\_stock < reorder\_level)$$
   - Exactly **91 SKUs** (12.13% of catalog) satisfy this condition.

2. **Required Replenishment Quantity:**
   $$\text{required\_replenishment\_units} = \max(0, 2 \times reorder\_level - current\_stock)$$
   - Total Replenishment Demand: **7,635 units** across **202 SKUs** (26.93% of catalog).
   - Remaining 548 SKUs currently require 0 replenishment units ($current\_stock \ge 2 \times reorder\_level$).

3. **Immediate Stock Gap (Deficit below Reorder Point):**
   $$\text{stock\_gap} = \max(0, reorder\_level - current\_stock)$$

4. **Stockout Vulnerability Index (SVI):**
   A continuous, normalized risk index bounded strictly in $[0.0, 1.0]$:
   $$\text{SVI}(S, R) = \begin{cases} 
   1.00 & \text{if } S \le 0 \quad (\text{Active Stockout}) \\
   1.00 - 0.5 \times \left(\frac{S}{R}\right) & \text{if } 0 < S < R \quad (\text{Deficit Zone: } 0.51 \text{ to } 0.99) \\
   0.50 & \text{if } S = R \quad (\text{Reorder Boundary}) \\
   0.50 \times \max\left(0, 1.0 - \frac{S - R}{R}\right) & \text{if } R < S < 2R \quad (\text{Buffer Zone: } 0.01 \text{ to } 0.49) \\
   0.00 & \text{if } S \ge 2R \quad (\text{Fully Buffered})
   \end{cases}$$
   - **Catalog SVI Distribution:** Mean = 0.1257, Median = 0.0000, Min = 0.0000, Max = 0.9091.

5. **Days of Inventory Supply (DOI):**
   $$\text{DOI} = \frac{\text{current\_stock}}{\text{units\_per\_day}}$$
   - **Handling Division by Zero:** When $\text{units\_per\_day} = 0$, DOI is returned as `None` with status flag `"ZERO_OBSERVED_DEMAND"` to avoid infinite or NaN values in downstream systems.
   - When $\text{units\_per\_day} > 0$, DOI is returned as a float with status `"VALID"`.

### 3.2 5-Tier Replenishment Priority Matrix
Every SKU is mapped to an actionable supply chain priority:

| Priority Class | Criteria | Catalog SKU Count | Percentage | Operational Action |
| :--- | :--- | :---: | :---: | :--- |
| **`CRITICAL_EXPEDITE`** | $S < R/2$ and active demand ($units\_sold > 0$) | **26 SKUs** | 3.47% | Immediate procurement PO; expedite shipping |
| **`REORDER_STANDARD`** | $S < R$ with zero/low turnover | **65 SKUs** | 8.67% | Standard replenishment order |
| **`ZERO_DEMAND_REVIEW`** | $S \ge 2R$ with 0 sales in 243 days | **238 SKUs** | 31.73% | Merchandising audit, clearance, bundling |
| **`OVERSTOCKED`** | $S \ge 2R$, active demand, $\text{DOI} > 180\text{ days}$ | **347 SKUs** | 46.27% | Freeze procurement; run promotional campaigns |
| **`HEALTHY`** | $S \ge R$, active demand, $\text{DOI} \le 180\text{ days}$ | **74 SKUs** | 9.87% | Stock levels aligned with sales velocity |
| **Total Catalog** | | **750 SKUs** | **100.00%** | |

---

## 4. Layer 3: Experimental SKU Demand Tier Classifier

Located at `ml/src/models/demand_classifier.py` and trained via `ml/training/train_demand_classifier.py`.

### 4.1 Problem Formulation & Governance
- **Target:** 4 Demand Tiers derived from observed order frequency:
  - `Zero` (0 orders): 265 SKUs (35.33%)
  - `Low` (1 order): 297 SKUs (39.60%)
  - `Moderate` (2 orders): 132 SKUs (17.60%)
  - `High` ($\ge 3$ orders): 56 SKUs (7.47%)
- **Feature Whitelist (Product Catalog Attributes Only):**
  - Categorical: `sport_category`, `brand`
  - Numerical: `price`, `discount_pct`, `rating`
- **Anti-Leakage Enforcement:**
  - Automatic validation function `validate_demand_feature_matrix` rejects any presence of `total_orders`, `total_units_sold`, `demand_velocity`, `future_inventory_requirement`, or IDs.
- **Mandatory Governance Tag:**
  `"EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE"`

### 4.2 5-Fold Stratified Cross-Validation Benchmark

All candidate models were evaluated using 5-Fold Stratified CV on the exact 750 product records:

| Model | CV Accuracy (Mean $\pm$ Std) | CV Balanced Accuracy | CV Macro F1 (Mean $\pm$ Std) | Evaluation Finding |
| :--- | :---: | :---: | :---: | :--- |
| **Dummy (Majority) Baseline** | **0.3960** $\pm$ 0.0033 | **0.2500** | 0.1418 $\pm$ 0.0008 | Predicts `Low` (39.60%) for all inputs. Zero recall on other 3 tiers. |
| **Random Forest** | 0.2440 $\pm$ 0.0352 | 0.2403 | **0.2225** $\pm$ 0.0264 | Non-linear tree classifier. Higher Macro F1, but below baseline accuracy. |
| **Logistic Regression** | 0.2160 $\pm$ 0.0262 | 0.2223 | 0.1998 $\pm$ 0.0251 | Linear multinomial classifier. Severe degradation. |

### 4.3 Detailed Out-of-Fold Performance (Random Forest)
- **Confusion Matrix:**
  ```
                 Predicted Zero  Predicted Low  Predicted Mod  Predicted High
  Actual Zero          64              77             76             48
  Actual Low           89              75             70             63
  Actual Mod           35              32             31             34
  Actual High          13              10             20             13
  ```
- **Per-Class Metrics:**
  - `Zero`: Precision = 0.3184, Recall = 0.2415, F1 = 0.2747 (Support: 265)
  - `Low`: Precision = 0.3866, Recall = 0.2525, F1 = 0.3055 (Support: 297)
  - `Moderate`: Precision = 0.1574, Recall = 0.2348, F1 = 0.1884 (Support: 132)
  - `High`: Precision = 0.0823, Recall = 0.2321, F1 = 0.1215 (Support: 56)

### 4.4 Scientific & Operational Verdict
The client dataset consists of 750 orders dispersed sparsely across 750 products. 92.53% of products have $\le 2$ orders. Cross-sectional attributes (`price`, `brand`, `rating`) exhibit near-zero predictive correlation with whether an item received 0, 1, 2, or 3 orders. Consequently:
1. The Dummy majority classifier achieves higher raw accuracy (39.60%) than ML.
2. The Random Forest model provides a demonstration of multi-class pipeline engineering and feature importance extraction, but **must NEVER be used to order inventory**.
3. All replenishment decisions remain safely governed by the Layer 2 deterministic engine.

---

## 5. API Endpoint Specifications

All endpoints are registered in `backend/app/api/v1/router.py` and validated against Pydantic schemas:

### Demand Analytics Endpoints (`/api/v1/demand/`)
1. `GET /api/v1/demand/overview`
   - Returns executive KPI summary of observation window, catalog velocity, ABC distribution, and zero-demand exposure.
2. `GET /api/v1/demand/products`
   - Returns paginated list of all 750 SKUs with velocity (`units_per_day`, `units_per_month`), Pareto ABC class (`A`, `B`, `C`), and demand tier (`Zero`, `Low`, `Moderate`, `High`). Supports filtering by category, brand, ABC class, and demand tier.
3. `GET /api/v1/demand/categories`
   - Returns velocity and revenue contributions across 15 sport categories.
4. `GET /api/v1/demand/brands`
   - Returns velocity and revenue contributions across 10 brands.
5. `GET /api/v1/demand/abc-analysis`
   - Returns Pareto 80/15/5 revenue classification summary.
6. `GET /api/v1/demand/zero-demand`
   - Returns 265 zero-demand SKUs breakdown and retail inventory exposure.

### Inventory Risk & Replenishment Endpoints (`/api/v1/inventory/`)
7. `GET /api/v1/inventory/risk/overview`
   - Returns high-level inventory risk summary: 91 low-stock items, 202 reorder SKUs, 7,635 replenishment units, and priority distribution.
8. `GET /api/v1/inventory/risk/products`
   - Returns prioritized SKU list with Stockout Vulnerability Index (SVI), Days of Inventory Supply (DOI), stock gaps, and priority tags.
9. `GET /api/v1/inventory/risk/critical`
   - Returns 26 immediate critical replenishment SKUs (`CRITICAL_EXPEDITE`).
10. `GET /api/v1/inventory/replenishment`
    - Returns actionable replenishment recommendations for all 202 SKUs needing reorder ($current\_stock < 2 \times reorder\_level$).

### ML Demand Model Endpoints (`/api/v1/ml/demand-model/`)
11. `GET /api/v1/ml/demand-model/status`
    - Returns governance status, feature whitelist, target distribution, and training configuration.
12. `GET /api/v1/ml/demand-model/evaluation`
    - Returns 5-fold cross-validation performance metrics comparing Random Forest and Logistic Regression against the Dummy baseline.

---

## 6. Automated Test Suite Verification

The complete test suite was executed via `pytest -v` across all project modules:
- **Total Tests:** 85 tests
- **Passing Tests:** **85 passed** (100% pass rate)
- **Failed Tests:** 0
- **Warnings:** 0
- **Execution Time:** ~98 seconds

### New Tests Implemented in Phase 3C.2 (31 Tests):
1. `tests/test_ml_demand_analytics.py` (7 tests): Observation window, product demand dataframe, Pareto ABC distribution, category/brand aggregates, zero-demand summary, and pagination/filtering.
2. `tests/test_ml_inventory_rules.py` (6 tests): SVI mathematical bounds $[0.0, 1.0]$, DOI validity status separation, replenishment formulas, priority matrix classifications, and catalog inventory risk evaluation.
3. `tests/test_ml_demand_classifier.py` (6 tests): Anti-leakage rejection, feature whitelist acceptance, model inference, probability validity, feature importance sorting, and governance metadata verification.
4. `tests/test_api_demand_inventory_endpoints.py` (12 tests): Full HTTP request/response validation for all 12 newly exposed FastAPI endpoints under `/demand`, `/inventory`, and `/ml/demand-model`.

---

## 7. Deliverables & File Index

| File Path | Description | Status |
| :--- | :--- | :---: |
| `ml/src/demand_analytics.py` | Layer 1 Deterministic Demand Analytics Engine | **Complete** |
| `ml/src/inventory_rules.py` | Layer 2 Deterministic SCM Inventory Risk & Replenishment Engine | **Complete** |
| `ml/src/models/demand_classifier.py` | Layer 3 Experimental Demand Tier Classifier Wrapper | **Complete** |
| `ml/training/train_demand_classifier.py` | 5-Fold Stratified Cross-Validation Training Pipeline | **Complete** |
| `ml/models/demand_classifier.joblib` | Serialized Random Forest Classifier Pipeline | **Complete** |
| `ml/models/demand_classifier_metadata.json` | Metadata artifact with governance disclaimer and whitelist | **Complete** |
| `ml/metrics/demand_classifier_comparison.json` | Benchmark comparison metrics (Dummy vs LR vs RF) | **Complete** |
| `ml/metrics/demand_classifier_metrics.json` | Detailed per-class precision, recall, F1, and confusion matrix | **Complete** |
| `ml/metrics/demand_classifier_feature_importance.json`| Feature importances extracted from Random Forest model | **Complete** |
| `backend/app/schemas/demand.py` | Pydantic response models for Demand Analytics | **Complete** |
| `backend/app/schemas/inventory_risk.py` | Pydantic response models for Inventory Risk & Replenishment | **Complete** |
| `backend/app/schemas/ml_demand.py` | Pydantic response models for ML Demand Model endpoints | **Complete** |
| `backend/app/api/v1/demand.py` | REST API Router for Demand Analytics | **Complete** |
| `backend/app/api/v1/inventory_risk.py` | REST API Router for Inventory Risk & Replenishment | **Complete** |
| `backend/app/api/v1/ml_demand.py` | REST API Router for ML Demand Model Governance | **Complete** |
| `backend/app/api/v1/router.py` | Registered all new routers in API namespace | **Complete** |
| `tests/test_ml_demand_analytics.py` | Unit & integration tests for Layer 1 Demand Analytics | **Complete** |
| `tests/test_ml_inventory_rules.py` | Unit & integration tests for Layer 2 SCM Inventory Rules | **Complete** |
| `tests/test_ml_demand_classifier.py` | Unit & integration tests for Layer 3 ML Demand Classifier | **Complete** |
| `tests/test_api_demand_inventory_endpoints.py`| HTTP integration tests for all 12 new REST endpoints | **Complete** |
| `docs/PHASE_3C_2_DEMAND_INVENTORY_IMPLEMENTATION.md`| Comprehensive technical implementation report | **Complete** |

---

## 8. Conclusion & Review Readiness

Phase 3C.2 has delivered a robust, production-grade supply chain intelligence foundation for Decathlon Sports India:
- **Commercial Decision-Making:** Grounded in deterministic mathematical formulas ($\max(0, 2R - S)$), protecting inventory capital and eliminating stockout risk.
- **Machine Learning Integration:** Handled with scientific integrity, demonstrating multi-tier classification while maintaining explicit governance guardrails.
- **System Stability:** 85 automated tests pass with 0 warnings and 0 errors.

**Awaiting Architectural Review & Sign-Off from Project Architect (ChatGPT) before proceeding to Phase 4 (Prediction Service Integration).**
