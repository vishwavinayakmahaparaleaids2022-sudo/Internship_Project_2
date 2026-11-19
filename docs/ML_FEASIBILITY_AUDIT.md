# Machine Learning Feasibility, Strategy & Data Leakage Audit

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Document Version:** 1.0.0  
**Audit Author:** Senior Machine Learning Engineer  
**Status:** Architectural Review & Feasibility Audit (Phase 3A)  
**Primary Database:** `data/database/sports_retail.db` (SQLite)  
**Primary Dataset:** `Decathlon_Sports_India.xlsx` (750 products, 750 customers, 750 orders, 750 shipping, 750 inventory)  

---

## 1. Executive Summary

This feasibility audit evaluates the statistical, mathematical, and practical viability of implementing machine learning prediction modules for the Decathlon Sports Retail platform. 

Rather than adopting machine learning blindly or training models on inappropriate targets, this audit investigates the actual data distributions, sample sizes, degrees of freedom, deterministic formula artifacts, and data leakage vectors across all 5 candidate prediction modules proposed in the project synopsis.

### Key Audit Conclusions
1. **Shipping Delay Prediction is Highly Viable**: Supervised classification trained on the 501 completed deliveries using strictly order-time features (`shipping_method`, `delivery_location`, `order_amount`, `quantity`, `sport_category`, `lead_time_days`) provides a defensible, production-grade model with 0% data leakage.
2. **Product-Level Demand Forecasting Requires Cross-Sectional Framing**: Traditional per-SKU time series forecasting (ARIMA/Prophet) is mathematically impossible because 35.3% of SKUs have zero sales, 39.6% have only 1 order, and max orders for any SKU is 7. However, **Cross-Sectional Tabular Demand Velocity Regression** (predicting unit sales velocity from catalog attributes: Category, Brand, Price, Discount %, Rating) is viable and provides actionable assortment-planning utility.
3. **Inventory Reorder Prediction Must Remain Rule-Based Core**: The raw dataset's `future_inventory_requirement` is an exact mathematical calculation ($\max(0, 2 \times \text{reorder\_level} - \text{current\_stock})$). Training an ML model to approximate simple arithmetic is bad practice. We recommend a **Hybrid Strategy**: deterministic reorder calculations paired with an ML-based **Stockout Vulnerability Classifier**.
4. **Sales Time-Series Forecasting is Mathematically Insufficient**: With only 8 monthly data points (Jan–Aug 2026), conventional time-series models have insufficient degrees of freedom to learn seasonality or autocorrelation. Sales forecasting must be framed as rolling-window statistical baselines, not complex ML.
5. **Product Return Prediction is an Experimental Module**: With only 28 returned orders (3.73% class prevalence), a binary return classifier faces severe sample-size constraints (e.g. only 5–6 positive instances in a test fold). It is approved with explicit limitations as a probabilistic risk-scoring model using cost-sensitive weighting.

---

## 2. Empirical Dataset Facts & Distributions

Empirical queries against `data/database/sports_retail.db` confirm the following structural properties:

| Dimension | Measured Metric | Reality & Distribution |
| :--- | :--- | :--- |
| **Catalog Scope** | 750 SKUs | 15 sport categories (35 to 65 SKUs each), 10 proprietary Decathlon brands |
| **Customer Base** | 750 customers | 10 Indian metropolitan cities; exactly 1 order per customer ($N = 750$) |
| **Order Volume** | 750 orders | Spanning Jan 1, 2026 to Aug 31, 2026 (243 calendar days, 231 active order days) |
| **Gross Revenue** | ₹14,519,959.00 | Total units sold = 2,174; Order Amount = $\text{Price} \times \text{Quantity}$ |
| **Order Status Breakdown** | 5 states | `Delivered`: 501 (66.8%), `Processing`: 92 (12.3%), `Shipped`: 92 (12.3%), `Cancelled`: 37 (4.9%), `Returned`: 28 (3.7%) |
| **Shipping Performance** | 750 records | 501 delivered: 182 on-time (36.3%), 319 delayed (63.7%); Average delay = 1.38 days |
| **Inventory Status** | 750 SKUs | 93,869 units in stock; 91 SKUs with `Low-stock Alert` (stock $\le$ reorder level); 0 out-of-stock; 202 require reorder |

---

## 3. Forensic Analysis of Prediction Modules

### 3.1 Module 1: Shipping Delay Prediction

#### Problem Formulation
Can logistics operators predict whether an order will experience transit delay at the time the order is confirmed?

#### Target Analysis
- **Definition in Database**:
  $$\text{Delivery Delay (Days)} = \text{Actual Delivery Date} - \text{Expected Delivery Date}$$
- **Training Population Eligibility**:
  - Total shipping rows = 750.
  - However, orders that are `Processing` (92), `Shipped` (92), or `Cancelled` (37) have not concluded their physical transit.
  - Therefore, exactly **501 completed deliveries** (`order_status == 'Delivered'`) represent legitimate ground truth training records.
- **Target Distribution (Delivered Orders, $N = 501$)**:
  - **Binary Target (`is_delayed = delay_days > 0`)**:
    - Delayed (`True`): 319 orders (63.67%)
    - On Time (`False`): 182 orders (36.33%)
    - Class Ratio: 1.75 : 1 (Well balanced; baseline accuracy is 63.67%).
  - **Multi-Class Target (`delay_prediction`)**:
    - `Medium Risk (1-2 days)`: 203 orders (40.52%)
    - `On Time (0 days)`: 182 orders (36.33%)
    - `High Risk (3-5 days)`: 116 orders (23.15%)
  - **Continuous Target (`delivery_delay_days`)**:
    - Discrete values: $\{0, 1, 2, 3, 5\}$ days.
    - Mean: 1.38 days | Median: 1.0 day | Std: 1.55 days | Min: 0 | Max: 5.

#### Predictive Signals
- Delivery location delay variance: Chennai has a 77.4% delay rate ($N=53$), whereas Kolkata has a 56.0% delay rate ($N=50$).
- Shipping tier: Same Day has a 52.9% delay rate ($N=34$), whereas Standard has 64.6% ($N=336$).
- Lead time buffer: Planned transit SLA ($\text{Expected Date} - \text{Order Date}$) spans 2 to 6 days.

#### Leakage Vector & Prevention
- **Leakage Variables**: `actual_delivery_date`, `delivery_delay_days`, and raw `delay_prediction` are strictly post-fulfillment outcomes and must be excluded from feature vectors.
- **Eligible Order-Time Features**: `shipping_method`, `shipping_cost`, `delivery_location`, `order_amount`, `quantity`, `sport_category`, `brand`, `customer_profile`, `customer_segment`, `order_month`, `day_of_week`, `lead_time_days`.

#### Verdict: APPROVED FOR ML IMPLEMENTATION (Priority 1)

---

### 3.2 Module 2: Sales Prediction

#### Problem Formulation
Can future gross revenue be reliably forecasted using historical time-series data?

#### Time-Series Limitations
- **Temporal Horizon**: Exactly 8 monthly records exist in the dataset:
  - 2026-01: ₹1,600,144 (89 orders)
  - 2026-02: ₹1,222,198 (81 orders)
  - 2026-03: ₹2,163,811 (103 orders)
  - 2026-04: ₹1,934,914 (92 orders)
  - 2026-05: ₹1,718,389 (93 orders)
  - 2026-06: ₹1,975,042 (93 orders)
  - 2026-07: ₹2,083,909 (99 orders)
  - 2026-08: ₹1,821,552 (100 orders)
- **Degrees of Freedom**: In classical statistical forecasting (ARIMA/SARIMA/Prophet), seasonal decomposition requires at least 2 full annual cycles (24 to 36 months). An 8-sample dataset has insufficient degrees of freedom even to estimate lag autocorrelations ($p, d, q$) without catastrophic overfitting.
- **Daily Aggregation**: Spans 231 active order days. Daily order volume is low and noisy ($3.25 \pm 1.73$ orders/day; sales ₹62,857 $\pm$ ₹44,302), exhibiting no discernible seasonal periodicity.

#### Defensible Approach
Statistical time-series models (ARIMA, Prophet, LSTM) are mathematically indefensible on 8 monthly points. Instead, supply chain operations should utilize **Rolling-Window Baseline Forecasting** (e.g., 3-month Simple Moving Average, Exponential Smoothing), clearly designated as heuristic run-rate projections.

#### Verdict: NOT RECOMMENDED FOR COMPLEX ML (Rule-Based Rolling Baseline)

---

### 3.3 Module 3: Product Demand Prediction

#### Problem Formulation
Can product-level demand velocity be estimated to optimize replenishment and assortment planning?

#### Sparsity & Cold-Start Analysis
Across all 750 SKUs in the catalog:
- **Zero Historical Orders**: 265 SKUs (35.33%)
- **Exactly 1 Order**: 297 SKUs (39.60%)
- **Exactly 2 Orders**: 132 SKUs (17.60%)
- **$\ge$ 3 Orders**: 56 SKUs (7.47%)
- **Maximum Orders for Any Single SKU**: 7 orders (Product 10417, Inline Skates)

```text
Product Order Frequency Distribution (N = 750 SKUs):
[0 Orders]  █████████████████████████ 265 (35.3%)
[1 Order]   ████████████████████████████ 297 (39.6%)
[2 Orders]  ████████████ 132 (17.6%)
[3+ Orders] █ 56 (7.5%)
```

#### Defensible Modeling Strategy
- **Per-SKU Time Series**: **Impossible**. 92.5% of products have $\le 2$ historical transactions.
- **Cross-Sectional Tabular Demand Velocity Regression**: **Highly Feasible**.
  - Target: Total units demanded / sales velocity ($y \in [0, 21]$ units; Mean = 2.90, Std = 3.28).
  - Feature Vector: Product attributes (`sport_category`, `brand`, `price`, `discount_pct`, `rating`, `reorder_level`).
  - Business Value: Cold-start velocity estimation. Merchandisers can evaluate prospective products before purchase order commitment.

#### Verdict: APPROVED WITH LIMITATIONS (Cross-Sectional Tabular Regression, Priority 2)

---

### 3.4 Module 4: Inventory Requirement Prediction

#### Target Provenance & Mathematical Proof
In `Inventory Management`:
- Does `future_inventory_requirement` match $\max(0, 2 \times \text{reorder\_level} - \text{current\_stock})$?
- **Proof:** Verified 100.0% true across all 750 rows ($750 / 750$ match, 0 mismatches).

```python
# Exact invariant in client data:
expected = max(0, 2 * reorder_level - current_stock)
assert (future_inventory_requirement == expected).all()
```

#### ML Justification Analysis
If an ML regression model (e.g. Random Forest Regressor) is trained using `future_inventory_requirement` as the target, it will merely learn to approximate deterministic integer arithmetic with floating point error. Doing so creates an illusion of AI while introducing inaccuracy into an otherwise exact inventory formula.

#### Recommended Hybrid Strategy
1. **Operational Reorder Engine (Deterministic)**: Preserve the client's verified $\max(0, 2R - S)$ rule.
2. **ML Stockout Vulnerability Classifier**: Train a classification model predicting binary stockout risk (`current_stock <= reorder_level`) based on current stock, turnover ratio ($\text{stock\_out} / \text{stock\_in}$), rating, price, and category demand velocity.

#### Verdict: RULE-BASED CORE WITH OPTIONAL ML STOCKOUT RISK CLASSIFICATION (Priority 3)

---

### 3.5 Module 5: Product Return Prediction

#### Problem Formulation
Can high-risk orders likely to result in returns be flagged at order creation?

#### Target Analysis & Severe Class Imbalance
- Total orders = 750.
- Non-returned orders (`Delivered`, `Processing`, `Shipped`, `Cancelled`) = 722 (96.27%).
- Returned orders (`order_status == 'Returned'`) = **28 (3.73%)**.
- Ratio: 1 : 25.8.

```text
Class Distribution (N = 750):
[Not Returned] ██████████████████████████████████████ 722 (96.27%)
[Returned]     █ 28 (3.73%)
```

#### Statistical Limitations
- In a standard 5-fold cross-validation scheme (150 test samples per fold), each test fold contains only **5 or 6 return samples**.
- A single false negative swings recall by $\sim 17\% - 20\%$.
- While returned orders exhibit slight attribute divergence (mean price ₹7,508 vs ₹6,584; mean order amount ₹22,518 vs ₹19,237), the statistical power of 28 positive events is low.

#### Recommended Strategy
- A return prediction model is **statistically fragile for binary decision gating**, but **acceptable as an experimental risk-scoring estimator**.
- If implemented:
  - Must use cost-sensitive learning (`class_weight='balanced'`).
  - Evaluated on **PR-AUC (Precision-Recall AUC)** and Brier score, never raw accuracy.
  - Output continuous risk probabilities (e.g. Low, Medium, Elevated Risk).

#### Verdict: APPROVED WITH LIMITATIONS (Experimental Risk Scorer, Priority 4)

---

## 4. Data Leakage & Feature Integrity Analysis

To guarantee production integrity, features are strictly categorized into **Order-Time Usable**, **Post-Fulfillment Leaking**, and **Target-Derived**:

```mermaid
flowchart TD
    subgraph OrderTime ["Valid Order-Time Feature Space (No Leakage)"]
        F1[shipping_method]
        F2[shipping_cost]
        F3[delivery_location]
        F4[order_amount]
        F5[quantity]
        F6[sport_category]
        F7[brand]
        F8[unit_price]
        F9[discount_pct]
        F10[product_rating]
        F11[customer_profile]
        F12[customer_segment]
        F13[lead_time_days]
        F14[order_month / day_of_week]
    end

    subgraph Leakage ["Strictly Prohibited Leaking Features"]
        L1[actual_delivery_date]
        L2[delivery_delay_days]
        L3[delay_prediction]
        L4[order_status]
        L5[future_inventory_requirement]
        L6[low_stock_alert]
    end

    subgraph Models ["Approved Machine Learning Tasks"]
        OrderTime --> M1[Delay Risk Classifier]
        OrderTime --> M2[Demand Velocity Regressor]
        OrderTime --> M3[Return Propensity Scorer]
        OrderTime --> M4[Stockout Vulnerability Classifier]
    end

    Leakage -. "Blocked" .-> Models
```

### Prohibited Leaking Variables:
1. `actual_delivery_date`: Only recorded after carrier delivery is completed.
2. `delivery_delay_days`: Calculated directly from `actual_delivery_date - expected_delivery_date`.
3. `delay_prediction`: Discrete deterministic label present in the source sheet.
4. `order_status`: Lifecycle status (`Delivered`, `Returned`, `Cancelled`) occurs days or weeks post-placement.
5. `future_inventory_requirement`: Mathematical formula output.

---

## 5. Machine Learning Feasibility Decision Matrix

| Module | Feasibility Classification | Recommended ML Task | Target Variable | Primary Algorithms | Priority | Key Limitations |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **Shipping Delay Prediction** | **APPROVED FOR ML IMPLEMENTATION** | Binary & Multi-class Classification | `is_delayed` (Delay > 0) & `delay_risk_tier` | LightGBM, Random Forest, Logistic Regression | **Priority 1** | Evaluated on completed deliveries ($N=501$); order-time features only. |
| **Product Demand Velocity** | **APPROVED WITH LIMITATIONS** | Cross-Sectional Tabular Regression | `total_units_sold` across 750 catalog SKUs | Random Forest Regressor, Gradient Boosting, Ridge | **Priority 2** | Cross-sectional product attributes; no SKU-level time series. |
| **Stockout Risk Classifier** | **APPROVED WITH LIMITATIONS** | Binary Classification | `is_low_stock` (Current $\le$ Reorder) | Logistic Regression, Decision Tree | **Priority 3** | Reorder formula remains deterministic; ML models stockout vulnerability. |
| **Product Return Propensity** | **APPROVED WITH LIMITATIONS** | Imbalanced Probabilistic Classification | `is_returned` (`order_status == 'Returned'`) | Cost-Sensitive Random Forest, Balanced Logistic Reg | **Priority 4 (Experimental)** | Severe class imbalance (28 / 750 = 3.73%); high evaluation variance. |
| **Sales Time-Series Forecasting** | **NOT RECOMMENDED** | Statistical Rolling Baseline | Monthly / Daily Sales | 3-Month Simple Moving Average / Exponential Smoothing | **N/A (Rule-Based)** | 8 monthly data points; insufficient degrees of freedom for ARIMA/Prophet. |

---

## 6. Proposed ML Implementation Strategy (Phase 3B)

### 6.1 Validation & Splitting Methodology
- **Classification Tasks (Delay, Stockout, Return)**:
  - Stratified 5-Fold Cross-Validation (`StratifiedKFold(n_splits=5, shuffle=True, random_state=42)`).
  - Train / Test split: 80% train, 20% holdout test set with stratified target proportions.
  - Evaluation Metrics: PR-AUC (Precision-Recall AUC), ROC-AUC, Balanced Accuracy, F1-Score, Brier Score.
- **Regression Task (Demand Velocity)**:
  - 5-Fold Cross-Validation (`KFold(n_splits=5, shuffle=True, random_state=42)`).
  - Evaluation Metrics: RMSE (Root Mean Squared Error), MAE (Mean Absolute Error), $R^2$ Score.

### 6.2 Preprocessing & Feature Engineering Pipeline
All preprocessing must be encapsulated inside `sklearn.pipeline.Pipeline`:
- **Categorical Columns**: `OneHotEncoder(handle_unknown='ignore', sparse_output=False)`
- **Numerical Columns**: `StandardScaler()` or `RobustScaler()`
- **Pipeline Composability**: `ColumnTransformer` to eliminate train-test leakage.

---

## 7. Recommended Implementation Sequence for Phase 3B

1. **Step 1: Feature Engineering Infrastructure (`ml/src/`)**
   - Create `data_loader.py`: Extracts clean training frames from SQLite with zero leakage.
   - Create `features.py`: Defines immutable feature transformer pipelines.
2. **Step 2: Model 1 — Shipping Delay Risk Classifier (`ml/src/train_delay.py`)**
   - Train and cross-validate LightGBM and Random Forest on 501 delivered orders.
   - Serialize pipeline binary to `ml/models/shipping_delay_model.joblib`.
3. **Step 3: Model 2 — Product Demand Velocity Regressor (`ml/src/train_demand.py`)**
   - Train Random Forest and Ridge Regression on 750 catalog SKUs.
   - Serialize pipeline binary to `ml/models/demand_velocity_model.joblib`.
4. **Step 4: Model 3 — Stockout Vulnerability Classifier (`ml/src/train_inventory.py`)**
   - Train binary classifier predicting stockout vulnerability risk.
   - Serialize pipeline binary to `ml/models/stockout_risk_model.joblib`.
5. **Step 5: Model 4 — Experimental Return Propensity Scorer (`ml/src/train_returns.py`)**
   - Train balanced classifier with cost-sensitive weighting.
   - Serialize pipeline binary to `ml/models/return_propensity_model.joblib`.
6. **Step 6: Evaluation Artifacts & Model Cards (`ml/metrics/`)**
   - Generate automated confusion matrices, classification reports, feature importance charts, and model cards.
