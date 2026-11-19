# Client Dataset Audit & Discrepancy Analysis

**Document Version:** 1.0.0  
**Project:** Sports Retail Sales, Inventory, Shipping & Machine Learning Prediction System  
**Primary Data Source:** `data/raw/Decathlon_Sports_India.xlsx`  
**Reference Document:** `docs/Sports Retail Analytics and Prediction System.pdf`  
**Audit Date:** November 2026  

---

## 1. Executive Summary

This audit provides a comprehensive, forensic comparison between the client's conceptual requirements specification (`Sports Retail Analytics and Prediction System.pdf`) and the actual operational dataset provided (`Decathlon_Sports_India.xlsx`). 

The objective is to establish an uncompromising baseline of truth regarding dataset contents, identify structural omissions, pinpoint synthetic data generation artifacts, and outline technical mitigations before writing any production ETL, backend, or machine learning code.

---

## 2. Workbook Structure vs. PDF Specification

The client PDF proposed a 10-sheet structure with 700 records per sheet (totaling 7,000 records). The actual provided Excel workbook deviates significantly in sheet composition, record count, and schema normalization.

### 2.1 Sheet-by-Sheet Reconciliation Table

| PDF Proposed Module / Sheet | Actual Workbook Sheet Name | Actual Rows | Actual Cols | Status & Structural Reconciliation |
| :--- | :--- | :--- | :--- | :--- |
| **Module 1: Products** (700 rows) | `Product Management` | 750 | 9 | **Present & Expanded**. Contains 750 unique SKUs. Adds `Reorder Level`. Sport and Category are combined into `Sport Category`. |
| **Module 2: Customers** (700 rows) | `Customer Management` | 750 | 6 | **Present with Modifications**. Contains 750 customer registrations. `Age` and `Gender` are omitted; replaced with categorical `Customer Profile` ('Mature', 'Adult', 'Young Adult'). |
| **Module 3: Orders** (700 rows) | `Order & Sales` | 750 | 8 | **Present (Unified)**. Contains 750 order records. Unifies order headers and line items. Omits `Sales Channel`. |
| **Module 3: Sales** (700 rows) | `Order & Sales` & `Monthly Yearly Sales` | 750 / 8 | 8 / 4 | **Merged / Aggregated**. Sales are represented directly within `Order & Sales` (order level) and pre-aggregated monthly in `Monthly Yearly Sales` (8 rows, Jan–Aug 2026). |
| **Module 4: Shipping** (700 rows) | `Shipping & Delivery` | 750 | 8 | **Present**. 750 fulfillment records. Omits separate `Shipment ID` (maps 1:1 with `Order ID`). Includes pre-calculated delay risk. |
| **Module 5: Inventory** (700 rows) | `Inventory Management` | 750 | 8 | **Present**. 750 SKUs mapped 1:1 with Product catalog. Omits `Warehouse` location. Includes stock-in, stock-out, alerts, and calculated future requirements. |
| **Module 6: Returns** (700 rows) | *(Missing as separate sheet)* | 0 (28 in Orders) | 0 | **Critical Discrepancy**. No dedicated `Returns` sheet exists. Returns are recorded solely as a categorical state `Order Status == 'Returned'` (28 records, 3.73%) in `Order & Sales`. No return reasons, refund amounts, or return dates exist. |
| **Module 7: Payments** (700 rows) | *(Missing as separate sheet)* | 0 (in Orders) | 0 | **Subsumed**. No standalone `Payments` table exists. `Payment Method` is captured as an attribute column in `Order & Sales` and `Purchase History`. |
| **Module 8: Reviews** (700 rows) | *(Missing as separate sheet)* | 0 (in Products) | 0 | **Subsumed / Flattened**. No granular customer reviews table exists. Aggregated product quality is provided as a static `Rating` column (range: 2.6 to 5.0) in `Product Management`. |
| **ML Prediction** (700 rows) | Embedded across sheets | N/A | N/A | **Pre-Computed in Source Data**. Pre-calculated prediction labels are already present in raw data: `Delay Prediction` in `Shipping & Delivery` and `Future Inventory Requirement` in `Inventory Management`. |
| *(Not in PDF)* | `Purchase History` | 750 | 14 | **Denormalized Master View**. A pre-joined flat view merging Orders, Customers, and Products. |
| *(Not in PDF)* | `Dashboard` | 17 | 5 | **Excel KPI Scratchpad**. A summary sheet with Excel formulas displaying total metrics and monthly aggregates. |
| *(Not in PDF)* | `Notes` | 8 | 2 | **Metadata Sheet**. Explicitly confirms: *"All 750 records are synthetic/demo records, not actual Decathlon customer or transaction data."* |

---

## 3. Deep Sheet Schema & Data Profiling

### 3.1 `Product Management` (750 rows, 9 columns)
- **Primary Key:** `Product ID` (Range: 10001 to 10750, 750 distinct values, 0 nulls).
- **Attributes:**
  - `Product Name`: 15 distinct product archetypes (e.g., 'Badminton Racket', 'Road Bike Helmet', 'Table Tennis Set', 'Camping Tent').
  - `Sport Category`: 15 sports (`Badminton`, `Cycling`, `Table Tennis`, `Boxing`, `Basketball`, `Swimming`, `Fitness`, `Camping`, `Cricket`, `Tennis`, `Football`, `Yoga`, `Skating`, `Running`, `Hiking`). Exactly 50 products per category.
  - `Brand`: 10 authentic Decathlon proprietary brands (`Nabaiji`, `Domyos`, `Quechua`, `Artengo`, `Perfly`, `B'Twin`, `Kipsta`, `Decathlon`, `Kalenji`, `WEDZE`).
  - `Price`: Integer currency values from ₹300 to ₹14,913 (Mean: ₹5,984.77, Std: ₹3,773.80).
  - `Discount (%)`: Integer percentage from 0% to 40% (Mean: 13.9%, Std: 10.6%).
  - `Stock`: Current physical inventory from 10 to 249 units (Mean: 129.4 units).
  - `Rating`: Float rating from 2.6 to 5.0 (Mean: 4.20, Std: 0.43).
  - `Reorder Level`: Threshold integer from 15 to 55 units (Mean: 35.1 units).
- **Integrity Check:** Zero nulls. Perfect 1:1 mapping with `Inventory Management`.

### 3.2 `Customer Management` (750 rows, 6 columns)
- **Primary Key:** `Customer ID` (Range: 20001 to 20750, 750 distinct values, 0 nulls).
- **Attributes:**
  - `Customer Name`: Synthetic format `Customer 20001` through `Customer 20750`.
  - `Registration Date`: Spans from `2025-01-01` to `2026-09-02`.
  - `Customer Profile`: 3 tiers (`Mature`: 357, `Adult`: 267, `Young Adult`: 126).
  - `Location`: 10 major Indian metropolitan cities (`Bengaluru`: 82, `Kolkata`: 82, `Hyderabad`: 81, `Nagpur`: 79, `Chennai`: 79, `Mumbai`: 76, `Pune`: 70, `Delhi`: 69, `Jaipur`: 68, `Ahmedabad`: 64).
  - `Customer Segment`: 4 segments (`Regular`: 265, `New`: 188, `Occasional`: 155, `Premium`: 142).
- **Integrity Check:** Zero nulls. Perfect 1:1 relationship with `Order & Sales`.

### 3.3 `Order & Sales` (750 rows, 8 columns)
- **Primary Key:** `Order ID` (Range: 50001 to 50750, 750 distinct values, 0 nulls).
- **Foreign Keys:**
  - `Customer ID`: Exactly matches $20000 + (Order ID - 50000)$.
  - `Product ID`: References `Product ID` in `Product Management` (covers 485 unique SKUs out of 750).
- **Attributes:**
  - `Order Date`: Continuous daily dates from `2026-01-01` to `2026-08-31` (8 months).
  - `Order Amount`: Integer currency values from ₹300 to ₹74,565 (Total Sales: ₹14,519,959).
  - `Quantity`: Discrete integer from 1 to 5 units (Mean: 3.01, Median: 3).
  - `Payment Method`: 6 channels (`Wallet`: 142, `Net Banking`: 133, `Cash on Delivery`: 128, `UPI`: 121, `Credit Card`: 115, `Debit Card`: 111).
  - `Order Status`: 5 states (`Delivered`: 501 [66.8%], `Processing`: 92 [12.3%], `Shipped`: 92 [12.3%], `Cancelled`: 37 [4.9%], `Returned`: 28 [3.7%]).
- **Mathematical Audit Findings:**
  $$\text{Order Amount} = \text{Product Price} \times \text{Quantity}$$
  *Notice:* The recorded `Order Amount` does **NOT** subtract the `Discount (%)` present in `Product Management`. It is an unadjusted gross total.

### 3.4 `Shipping & Delivery` (750 rows, 8 columns)
- **Primary Key / Foreign Key:** `Order ID` (50001 to 50750, 1:1 join with `Order & Sales`).
- **Attributes:**
  - `Shipping Method`: `Standard` (491), `Express` (206), `Same Day` (53).
  - `Shipping Cost`: ₹0 for Standard/Express, ₹50 to ₹150 for Same Day/Priority.
  - `Delivery Location`: Matches customer location across 10 cities.
  - `Expected Delivery Date` & `Actual Delivery Date`: DateTime timestamps.
  - `Delivery Delay (Days)`: Integer between 0 and 5 days (Mean: 1.47 days).
  - `Delay Prediction`: Categorical risk label ('On Time', 'Medium Risk', 'High Risk').
- **Mathematical Audit Findings:**
  $$\text{Delivery Delay (Days)} = \text{Actual Delivery Date} - \text{Expected Delivery Date}$$
  $$\text{Delay Prediction} = \begin{cases} \text{On Time} & \text{if } \text{Delay} = 0 \text{ days} \\ \text{Medium Risk} & \text{if } \text{Delay} \in \{1, 2\} \text{ days} \\ \text{High Risk} & \text{if } \text{Delay} \in \{3, 5\} \text{ days} \end{cases}$$
  *Notice:* The source sheet's "Delay Prediction" is not an ML model output; it is an exact, deterministic rule-based mapping of the observed delivery delay.

### 3.5 `Inventory Management` (750 rows, 8 columns)
- **Primary Key / Foreign Key:** `Product ID` (10001 to 10750, 1:1 with `Product Management`).
- **Attributes:**
  - `Current Stock`: Mirrors `Stock` from `Product Management` (Range: 10 to 249).
  - `Reorder Level`: Mirrors `Reorder Level` from `Product Management` (Range: 15 to 55).
  - `Stock-in`: Units received (Range: 10 to 300).
  - `Stock-out`: Units dispatched (Range: 5 to 200).
  - `Low-stock Alert`: Categorical status ('OK': 659, 'ALERT': 91).
  - `Future Inventory Requirement`: Recommended stock replenishment quantity.
- **Mathematical Audit Findings:**
  $$\text{Low-stock Alert} = \begin{cases} \text{ALERT} & \text{if } \text{Current Stock} \le \text{Reorder Level} \\ \text{OK} & \text{if } \text{Current Stock} > \text{Reorder Level} \end{cases}$$
  $$\text{Future Inventory Requirement} = \max\left(0, 2 \times \text{Reorder Level} - \text{Current Stock}\right)$$
  *Audit Verification:* Confirmed 100% true across all 750 records.

---

## 4. Critical Data Limitations & Risks

### ⚠️ Limitation 1: Synthetic 1-to-1 Customer-to-Order Coupling
- **Observation:** Every customer has placed exactly one order ($\text{Orders} = \text{Customers} = 750$).
- **Risk:** Calculating standard e-commerce metrics like Customer Lifetime Value (LTV), repeat purchase rate, churn rate, or RFM (Recency, Frequency, Monetary) segmentation is artificially constrained because Frequency = 1 for all customers.
- **Mitigation:**
  - Customer segmentation must incorporate monetary value, sport affinity, registration-to-purchase lead time, and discount tier responsiveness rather than repeat frequency.
  - Document this explicitly in executive KPI dashboards so clients understand the single-order nature of the historical snapshot.

### ⚠️ Limitation 2: Transaction Sparsity & Cold-Start Products
- **Observation:**
  - 750 products exist in the catalog, but only 485 products have ever been purchased in the 8-month period.
  - 265 products (35.3%) have **zero historical transactions**.
  - 297 products have only 1 order; 132 products have 2 orders; max order count for any product is 7.
- **Risk:** Traditional per-product time series forecasting (e.g., per-SKU ARIMA, Prophet) will fail or catastrophically overfit due to having only 1 or 2 historical time steps.
- **Mitigation:**
  - Implement **Hierarchical & Category-Level Demand Forecasting**: Aggregate demand at the `Sport Category` $\times$ `Month` or `Brand` $\times$ `Month` level where transactions are sufficiently dense (50+ orders per category).
  - Implement a **Cross-Sectional Regression / Gradient Boosted Model** that estimates product velocity as a function of catalog attributes (Price, Discount %, Sport Category, Brand, Rating) rather than pure autoregressive lags.

### ⚠️ Limitation 3: Time Horizon Window
- **Observation:** The order history spans exactly 8 months: January 1, 2026 to August 31, 2026.
- **Risk:** Annual seasonality (e.g., Diwali spikes, summer holiday sales, winter gear demand) cannot be directly learned from data covering less than one full calendar year.
- **Mitigation:** Frame time-based analysis around monthly growth, category velocity, and day-of-week/lead-time patterns, clearly stating the 8-month baseline scope in model documentation.

### ⚠️ Limitation 4: Extreme Target Imbalance for Returns
- **Observation:** Only 28 orders (3.73%) resulted in returns. There is no dedicated returns table or structured return reason field.
- **Risk:** Standard binary classifiers will achieve 96.27% baseline accuracy simply by predicting "No Return", providing zero operational utility.
- **Mitigation:**
  - Apply class-weight rebalancing (`class_weight='balanced'`), cost-sensitive loss, or SMOTE oversampling.
  - Evaluate using Precision-Recall AUC (PR-AUC), F1-Score, and Balanced Accuracy rather than raw accuracy.
  - Provide an interactive risk-scoring threshold slider in the UI to allow supply chain operators to adjust sensitivity.

### ⚠️ Limitation 5: Pre-Existing Labels & Data Leakage Prevention
- **Observation:** The raw Excel file contains `Delay Prediction` and `Future Inventory Requirement` columns.
- **Risk:** Training ML models directly on these columns or using post-delivery fields (like `Actual Delivery Date` or `Delivery Delay`) to predict delay would constitute catastrophic data leakage.
- **Mitigation:**
  - Feature sets for Machine Learning must be strictly restricted to **order-time features**: `Shipping Method`, `Shipping Cost`, `Destination City`, `Order Amount`, `Quantity`, `Product Sport Category`, and `Brand`.
  - The deterministic formulas in Excel will serve as **baseline rule-based heuristics** against which our trained ML models are benchmarked.

---

## 5. Entity Relationship & Relational Schema Mapping

To transform the Excel spreadsheet into a normalized relational database (SQLite / PostgreSQL), the following schema architecture is established:

```mermaid
erDiagram
    PRODUCTS ||--o{ ORDERS : "ordered in"
    PRODUCTS ||--|| INVENTORY : "tracked by"
    CUSTOMERS ||--o{ ORDERS : "places"
    ORDERS ||--|| SHIPPING : "fulfilled by"
    
    PRODUCTS {
        int product_id PK
        string product_name
        string sport_category
        string brand
        float price
        float discount_pct
        int stock
        float rating
        int reorder_level
    }

    CUSTOMERS {
        int customer_id PK
        string customer_name
        date registration_date
        string customer_profile
        string location
        string customer_segment
    }

    ORDERS {
        int order_id PK
        date order_date
        int customer_id FK
        int product_id FK
        float order_amount
        int quantity
        string payment_method
        string order_status
    }

    SHIPPING {
        int order_id PK, FK
        string shipping_method
        float shipping_cost
        string delivery_location
        date expected_delivery_date
        date actual_delivery_date
        int delivery_delay_days
        string raw_delay_prediction
    }

    INVENTORY {
        int product_id PK, FK
        string product_name
        int current_stock
        int reorder_level
        int stock_in
        int stock_out
        string low_stock_alert
        int future_inventory_requirement
    }
```

---

## 6. Audit Conclusion & Next Steps

1. The provided dataset is high quality, completely free of missing/null values, and internally consistent across primary and foreign keys.
2. The missing tables from the PDF (Returns, Reviews, Payments) must be addressed transparently by utilizing the rich attribute columns already present in `Order & Sales` and `Product Management` without fabricating artificial rows.
3. The deterministic formulas in `Shipping & Delivery` and `Inventory Management` provide an opportunity to benchmark ML predictions against classical rule-based heuristics.
4. With approval from the project architect and client, this audit forms the concrete foundation for the ETL pipeline and relational schema creation in Phase 1.
