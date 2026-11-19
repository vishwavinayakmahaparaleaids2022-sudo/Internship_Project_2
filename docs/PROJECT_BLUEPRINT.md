# Project Architecture & System Blueprint

**Project:** Decathlon Sports Retail Analytics, Inventory, Shipping & Machine Learning Prediction System  
**Document Version:** 1.0.0  
**Status:** Architecture Proposal (Awaiting Approval)  
**Target Environment:** Python 3.11+ / FastAPI / SQLite (Dev) -> PostgreSQL (Prod) / Modern Web Frontend  

---

## 1. System Architecture Overview

The system is architected as a modular, decoupled full-stack analytics and predictive intelligence platform. It cleanly isolates data ingestion (ETL), relational persistence, analytical compute services, machine learning inference engines, and user-facing presentation layers.

```mermaid
flowchart TD
    subgraph Data Layer ["Data & Storage Layer"]
        Excel[Decathlon_Sports_India.xlsx] --> ETL[ETL Pipeline & Ingestion Engine]
        ETL --> SQLite[(SQLite / PostgreSQL Relational DB)]
        SQLite --> ORM[SQLAlchemy 2.0 Repositories]
    end

    subgraph Service Layer ["Core Backend Services (FastAPI)"]
        ORM --> SalesSvc[Sales & Revenue Analytics Service]
        ORM --> InvSvc[Inventory & Reorder Intelligence Service]
        ORM --> ShipSvc[Logistics & Fulfillment Service]
        ORM --> CustSvc[Customer Behavior & Segmentation Service]
        ORM --> MLSvc[ML Inference & Prediction Service]
    end

    subgraph ML Layer ["Machine Learning Infrastructure"]
        Train[Model Training & Hyperparameter Tuning] --> Registry[(Model Artifacts Registry .joblib)]
        Registry --> MLSvc
        MLSvc --> DelayModel[Delivery Delay Classifier]
        MLSvc --> DemandModel[Category Demand Regressor]
        MLSvc --> ReturnModel[Return Risk Estimator]
        MLSvc --> InvOptModel[Stockout Risk / Buffer Estimator]
        MLSvc --> CustClustModel[Customer Segmentation Engine]
    end

    subgraph API Layer ["RESTful API Endpoints (/api/v1)"]
        SalesSvc --> API[/api/v1/analytics/sales]
        InvSvc --> API2[/api/v1/inventory/status]
        ShipSvc --> API3[/api/v1/shipping/delays]
        CustSvc --> API4[/api/v1/customers/segments]
        MLSvc --> API5[/api/v1/predictions/...]
    end

    subgraph Presentation Layer ["Frontend UI & Dashboards"]
        API & API2 & API3 & API4 & API5 --> Dashboard[Executive KPI Dashboard]
        API & API2 & API3 & API4 & API5 --> MLStudio[Interactive ML Prediction Studio]
        API & API2 & API3 & API4 & API5 --> InvView[Live Inventory & Low-Stock Alerts]
        API & API2 & API3 & API4 & API5 --> ShipView[Logistics & Delay Performance View]
    end
```

---

## 2. Technology Stack Selection & Rationale

| Layer | Selected Technology | Alternative Considered | Rationale & Deciding Factors |
| :--- | :--- | :--- | :--- |
| **Backend Framework** | **FastAPI (Python 3.11)** | Flask / Django | FastAPI provides native async support, automated OpenAPI/Swagger generation, Pydantic 2.0 schema validation, and low latency for ML model inference, outperforming legacy Flask setups. |
| **Persistence / ORM** | **SQLAlchemy 2.0 + SQLite / PostgreSQL** | Raw SQL / MySQL | SQLite enables zero-configuration local execution and reproducibility for reviewers, while SQLAlchemy ensures clean abstraction to scale to PostgreSQL or MySQL without code rewrites. |
| **Machine Learning** | **Scikit-learn + LightGBM + XGBoost** | TensorFlow / PyTorch | The client dataset consists of tabular structured data (750 records). Tree-based ensembles (Random Forest, LightGBM, Gradient Boosting) achieve superior sample efficiency, fast inference, and explainability (SHAP values) over deep neural networks. |
| **Model Serialization** | **Joblib + Pydantic Inference Schemas** | Pickle / ONNX | High sample efficiency, native NumPy/SciPy array compression, and strictly typed input validation schemas. |
| **Frontend Framework** | **Next.js (React 19) / Tailwind CSS / Recharts** | Bootstrap 5 + Jinja2 / Streamlit | A decoupled React frontend offers superior interactivity (e.g., dynamic sliders for ML simulation, real-time KPI filtering, fluid charts) compared to static server-rendered Bootstrap templates or monolithic Streamlit apps. |
| **Data Processing & ETL** | **Pandas / NumPy / OpenPyXL** | DuckDB / Polars | Standard enterprise Python data processing toolkit, pre-verified against the client workbook. |

---

## 3. Relational Schema Design

The Excel sheets are mapped to a normalized 3NF relational schema:

### 3.1 Table: `products`
- `product_id` (INTEGER, Primary Key): SKU identifier (10001–10750)
- `product_name` (VARCHAR(150), Indexed): Product name
- `sport_category` (VARCHAR(50), Indexed): One of 15 sport categories
- `brand` (VARCHAR(50), Indexed): Decathlon proprietary brand
- `price` (NUMERIC(10,2)): List price in INR
- `discount_pct` (NUMERIC(5,2)): Active discount percentage (0–40)
- `stock` (INTEGER): Baseline physical inventory
- `rating` (NUMERIC(3,2)): Average customer satisfaction rating (2.6–5.0)
- `reorder_level` (INTEGER): Minimum stock threshold before replenishment alert

### 3.2 Table: `customers`
- `customer_id` (INTEGER, Primary Key): Unique customer identifier (20001–20750)
- `customer_name` (VARCHAR(100)): Customer display name
- `registration_date` (DATE): Account creation date
- `customer_profile` (VARCHAR(50)): Age cohort ('Young Adult', 'Adult', 'Mature')
- `location` (VARCHAR(50), Indexed): Registered city
- `customer_segment` (VARCHAR(50), Indexed): Baseline segment ('Regular', 'New', 'Occasional', 'Premium')

### 3.3 Table: `orders`
- `order_id` (INTEGER, Primary Key): Unique transaction number (50001–50750)
- `order_date` (DATE, Indexed): Date of purchase
- `customer_id` (INTEGER, Foreign Key -> `customers.customer_id`): Buyer
- `product_id` (INTEGER, Foreign Key -> `products.product_id`): Purchased SKU
- `order_amount` (NUMERIC(12,2)): Gross total transaction amount
- `quantity` (INTEGER): Number of units ordered (1–5)
- `payment_method` (VARCHAR(50)): Transaction channel (UPI, Wallet, Credit Card, etc.)
- `order_status` (VARCHAR(50), Indexed): 'Delivered', 'Processing', 'Shipped', 'Cancelled', 'Returned'

### 3.4 Table: `shipping`
- `order_id` (INTEGER, Primary Key, Foreign Key -> `orders.order_id`): Order reference
- `shipping_method` (VARCHAR(50)): 'Standard', 'Express', 'Same Day'
- `shipping_cost` (NUMERIC(8,2)): Fulfillment fee in INR
- `delivery_location` (VARCHAR(50), Indexed): Destination hub city
- `expected_delivery_date` (DATE): Target SLA delivery date
- `actual_delivery_date` (DATE): Actual confirmed arrival date
- `delivery_delay_days` (INTEGER): Computed SLA deviation
- `raw_delay_prediction` (VARCHAR(50)): Baseline categorical label from sheet

### 3.5 Table: `inventory`
- `product_id` (INTEGER, Primary Key, Foreign Key -> `products.product_id`): Catalog SKU reference
- `current_stock` (INTEGER): Available inventory count
- `reorder_level` (INTEGER): Safety threshold
- `stock_in` (INTEGER): Cumulative units restocked
- `stock_out` (INTEGER): Cumulative units dispatched
- `low_stock_alert` (VARCHAR(20)): 'ALERT' if current_stock <= reorder_level else 'OK'
- `future_inventory_requirement` (INTEGER): Heuristic reorder recommendation

---

## 4. Machine Learning Engineering Architecture

Rather than treating ML as isolated notebook scripts, all models are built as modular pipelines adhering to production software engineering standards:

```text
ml/
├── src/
│   ├── data_loader.py          # Relational DB query & feature extraction
│   ├── feature_engineering.py  # Encoders, scalers, temporal feature extractors
│   ├── pipelines.py            # Scikit-learn Pipeline definitions
│   ├── train_demand.py         # Category & SKU velocity regression
│   ├── train_delay.py          # Delivery delay risk classifier
│   ├── train_inventory.py      # Stockout risk & replenishment predictor
│   ├── train_returns.py        # Imbalanced return propensity classifier
│   ├── train_customer_rfm.py   # Customer clustering & value segmentation
│   └── evaluate.py             # Cross-validation, metrics, SHAP explanations
├── models/                     # Persisted model binaries (.joblib)
└── metrics/                    # Confusion matrices, ROC-AUC, classification reports
```

### 4.1 Model Specifications

#### Model 1: Delivery Delay Risk Prediction (Classification)
- **Objective:** Predict delay risk at order placement time before dispatch occurs.
- **Target:** 3-class classification (`On Time`, `Medium Risk`, `High Risk`) or binary `Delayed (Delay > 0)`.
- **Input Features (Order-Time Only):** `shipping_method`, `shipping_cost`, `destination_city`, `order_amount`, `quantity`, `sport_category`, `brand`, `order_month`, `day_of_week`.
- **Algorithms:** LightGBM Classifier, Random Forest Classifier, Logistic Regression (baseline).
- **Evaluation:** Macro F1-score, Balanced Accuracy, Multiclass Log-Loss.

#### Model 2: Product Demand & Sales Velocity (Regression)
- **Objective:** Estimate expected monthly unit sales and demand velocity for catalog items.
- **Input Features:** `sport_category`, `brand`, `price`, `discount_pct`, `rating`, `current_stock`, `reorder_level`.
- **Target:** Unit sales velocity / monthly demand.
- **Algorithms:** Gradient Boosting Regressor, Random Forest Regressor, Ridge Regression.
- **Evaluation:** RMSE, MAE, $R^2$ Score.

#### Model 3: Product Return Likelihood (Imbalanced Classification)
- **Objective:** Flag high-risk orders likely to be returned for proactive customer support or packaging inspection.
- **Input Features:** `product_price`, `discount_pct`, `sport_category`, `brand`, `payment_method`, `customer_profile`, `customer_location`, `order_amount`, `quantity`.
- **Target:** Binary indicator (`order_status == 'Returned'`).
- **Challenge:** Severe class imbalance (3.73% positive cases).
- **Mitigation:** Cost-sensitive weighting (`class_weight='balanced'`), SMOTE, calibrated probability thresholds.
- **Evaluation:** PR-AUC, Recall at fixed Precision, F1-Score.

#### Model 4: Inventory Stockout & Replenishment Optimizer
- **Objective:** Predict stockout probability and recommend data-driven safety stock buffers beyond the static $2 \times \text{Reorder Level}$ formula.
- **Input Features:** `current_stock`, `reorder_level`, `stock_in`, `stock_out`, `historical_sales_velocity`, `rating`, `price`.
- **Target:** Optimal reorder quantity & stockout probability.

#### Model 5: Customer Segmentation Engine (Unsupervised)
- **Objective:** Cluster customers into high-value personas based on monetary contribution, sport preferences, order volume, and response to discounts.
- **Algorithms:** K-Means clustering, PCA visualization, and RFM-style scoring.

---

## 5. API Specification & Interface Contracts

All endpoints are versioned under `/api/v1` and return standardized JSON responses:

```json
{
  "status": "success",
  "data": { ... },
  "metadata": { "timestamp": "2026-11-20T00:00:00Z", "version": "1.0.0" }
}
```

### 5.1 Endpoint Catalog

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service health check and database connectivity probe |
| `GET` | `/api/v1/analytics/kpis` | Executive summary metrics (revenue, orders, delay rate, stockout count) |
| `GET` | `/api/v1/analytics/sales/trends` | Time-series sales data aggregated by month/day |
| `GET` | `/api/v1/analytics/sales/categories` | Revenue and volume breakdown by sport category |
| `GET` | `/api/v1/analytics/shipping/performance` | Delivery delay distributions, transit time by carrier & city |
| `GET` | `/api/v1/inventory/status` | Paginated catalog stock status with low-stock alerts |
| `GET` | `/api/v1/inventory/reorder-recommendations` | Smart replenishment queue |
| `GET` | `/api/v1/customers/segments` | Breakdown of customer segments and demographic distribution |
| `POST` | `/api/v1/predict/delay` | Real-time delivery delay risk scoring for hypothetical order |
| `POST` | `/api/v1/predict/demand` | Expected product demand prediction based on pricing/sport attributes |
| `POST` | `/api/v1/predict/return-risk` | Return probability scoring for simulated transactions |
| `GET` | `/api/v1/models/metrics` | Model performance summary, feature importances, and validation scores |

---

## 6. Frontend Dashboard Modules

The presentation layer is composed of 5 focused dashboards:

1. **Executive Overview Dashboard**: High-level KPI cards (Total Revenue, Total Orders, Delivered vs Delayed %, Low-Stock SKUs, Return Rate), monthly revenue area chart, category performance bar chart.
2. **Sales & Category Intelligence**: Filterable multi-dimension views by sport category, proprietary brand, price elasticity, and city-level sales maps.
3. **Inventory & Supply Chain Center**: Real-time stock status table, visual threshold gauges, low-stock filter, automated restock queue with PDF/CSV export.
4. **Logistics & Delivery SLA Monitor**: Carrier performance matrix, city delay heatmaps, transit time analysis, SLA breach tracking.
5. **Machine Learning Studio**: Interactive inference sandbox allowing supply chain managers to adjust product price, shipping method, and destination to simulate delay risk, demand forecasts, and return likelihood in real time.
