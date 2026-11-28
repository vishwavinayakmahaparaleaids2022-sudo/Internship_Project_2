# Decathlon Sports Retail Analytics & Machine Learning Prediction System

An enterprise-grade sports retail analytics, inventory risk management, logistics fulfillment, and machine learning intelligence platform developed for Decathlon Sports India operations.

---

## 📌 1. Project Overview & Architecture

The **Decathlon Sports Retail Analytics System** unifies multi-channel transaction data, inventory stocks, logistics transit, and customer profiles into actionable operational intelligence and governed machine learning predictions.

### Architecture Highlights
- **Layer 1: Core Relational Data Layer**: Normalized SQLite 3NF relational database (`data/database/sports_retail.db`) parsed and validated from `Decathlon_Sports_India.xlsx`.
- **Layer 2: Deterministic Analytics & SCM Engines**:
  - Pure mathematical inventory replenishment: $\text{Reorder Requirement} = \max(0, 2R - S)$ (7,635 units across 202 SKUs).
  - Continuous Stockout Vulnerability Index (SVI) bounded strictly in $[0.0, 1.0]$.
  - 5-Tier SCM Priority Matrix (Critical Expedite, Reorder Standard, Healthy, Overstocked, Zero-Demand Review).
  - 80/15/5 Pareto ABC Revenue Classification across 750 SKUs.
- **Layer 3: Governed Machine Learning Pipelines**:
  - Order Shipping Delay Latency Predictor (Logistic Regression).
  - SKU Demand Velocity Tier Classifier (Random Forest).
  - Strict anti-leakage validation and chronological train/test splitting.
  - Mandatory governance boundaries: experimental ML inference never overrides deterministic SCM rules.
- **Layer 4: Modern Decathlon Atelier Frontend**:
  - Next.js 16 App Router, TypeScript, Tailwind CSS, Lucide icons.
  - 8 operational dashboards + 404 page with responsive desktop, tablet, and mobile layouts.

### Directory Structure
```text
Sports-Retail-Analytics/
├── backend/                          # FastAPI Backend Application
│   └── app/
│       ├── api/v1/                   # REST API routes
│       │   ├── analytics/            # Sales, Customers, Inventory, Shipping, Returns
│       │   ├── demand.py             # Demand analytics & Pareto ABC
│       │   ├── inventory_risk.py     # Deterministic SCM inventory rules
│       │   ├── intelligence.py       # ML model status & prediction endpoints
│       │   ├── health.py             # Service health probe
│       │   └── data_status.py        # Database record counters
│       ├── core/                     # Database engine, SessionLocal, config
│       ├── models/                   # SQLAlchemy ORM entities
│       ├── schemas/                  # Pydantic request/response schemas
│       └── services/                 # Business logic & query services
├── frontend/                         # Next.js 16 App Router Frontend
│   ├── app/                          # Routes: /, /sales, /products, /customers,
│   │                                 # /inventory, /shipping, /returns, /intelligence
│   ├── components/                   # Modular UI & domain components
│   ├── hooks/                        # useApiData generic data hook
│   ├── lib/api/                      # Typed API clients (Axios)
│   └── types/                        # TypeScript API data contracts
├── ml/                               # Machine Learning Engineering Layer
│   ├── artifacts/                    # Serialized models & metadata (.joblib, .json)
│   ├── config.py                     # Feature whitelists & leakage constants
│   └── src/
│       ├── demand_analytics.py       # Deterministic demand velocity engine
│       ├── inventory_rules.py        # SCM inventory rules & SVI calculation
│       ├── features.py               # Anti-leakage feature matrix builders
│       └── models/                   # Scikit-learn model wrappers
├── data/
│   ├── raw/Decathlon_Sports_India.xlsx # Immutable source Excel workbook
│   └── database/sports_retail.db     # SQLite production database
├── scripts/
│   └── ingest_data.py                # Command-line ETL ingestion tool
├── tests/                            # 122 automated backend regression tests
└── pytest.ini                        # Pytest configuration
```

---

## 🛠 2. Installation & Environment Setup

### System Prerequisites
- **Python**: 3.11+ (Windows installer: check **"Add python.exe to PATH"**)
- **Node.js**: 20.9.0+ LTS (Node.js 20 LTS or 22 LTS recommended, with npm) — required by Next.js 16.4.6
- **OS**: Windows 10/11, macOS, or Linux
- **Terminal**: Windows Command Prompt (CMD) or PowerShell

---

### ⚡ Option A: Automated 1-Click Windows Setup (Recommended)

From the project root folder (`Sports-Retail-Analytics`):

#### Using Windows Command Prompt (CMD):
```cmd
setup.bat
```

#### Using Windows PowerShell:
```powershell
.\setup.ps1
```

**What `setup.bat` / `setup.ps1` does automatically:**
1. Validates that Python 3.11+ and Node.js/npm are accessible in your PATH.
2. Creates an isolated Python virtual environment in `.venv`.
3. Upgrades pip and installs all backend dependencies from `backend\requirements.txt`.
4. Copies `.env.example` to `.env` (and `frontend\.env.example` to `frontend\.env.local`).
5. Verifies the SQLite database (`data\database\sports_retail.db`); ingests the client workbook if the database is missing.
6. Installs all frontend dependencies via `npm install` inside `frontend`.

---

### 💻 Option B: Manual Step-by-Step Setup

If you prefer executing the setup commands manually in your terminal, follow these steps from the project root:

#### Step 1: Configure Python Virtual Environment
**In Windows Command Prompt (CMD):**
```cmd
python -m venv .venv
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r backend\requirements.txt
```

**In Windows PowerShell:**
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r backend\requirements.txt
```

*(Note: `requirements.txt` is also mirrored in the project root, so `pip install -r requirements.txt` works identically).*

#### Step 2: Configure Environment Files
```cmd
:: Copy environment configuration templates
copy .env.example .env
copy frontend\.env.example frontend\.env.local
```
*(In PowerShell: `Copy-Item .env.example .env; Copy-Item frontend\.env.example frontend\.env.local`)*

#### Step 3: Initialize Database (If Not Already Built)
The production database is located at `data/database/sports_retail.db`. If you need to re-create or ingest fresh data from `data/raw/Decathlon_Sports_India.xlsx`:
```cmd
python scripts\ingest_data.py
```

#### Step 4: Install Frontend Dependencies
```cmd
cd frontend
npm install
cd ..
```

---

## 🚀 3. Application Startup Instructions

### ⚡ Option A: Automated 1-Click Windows Launch

To launch both the FastAPI backend and Next.js frontend in separate terminal windows with a single command:

#### Using Windows Command Prompt (CMD):
```cmd
start.bat
```

#### Using Windows PowerShell:
```powershell
.\start.ps1
```

---

### 💻 Option B: Manual Startup (Separate Terminals)

#### Terminal 1 — Start FastAPI Backend:
Open a terminal in the project root:
```cmd
:: Command Prompt
.venv\Scripts\activate.bat
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
```powershell
# PowerShell
.\.venv\Scripts\Activate.ps1
python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **Backend API URL**: `http://127.0.0.1:8000`
- **Interactive Swagger Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **ReDoc Documentation**: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

#### Terminal 2 — Start Next.js Frontend:
Open a second terminal in the project root:
```cmd
cd frontend
npm run dev
```

- **Web Application URL**: [http://localhost:3000](http://localhost:3000)

---

### 📦 Building Frontend for Production

```cmd
cd frontend
npm run build
npm start
```

---

## 💾 4. Database Ingestion & Data Integrity

The raw transaction data resides in `data/raw/Decathlon_Sports_India.xlsx`. To build or reset the database:

```bash
python scripts/ingest_data.py
```
This script executes:
1. Schema initialization and table creation.
2. Data extraction from all sheets (`Products`, `Customers`, `Orders`, `Shipping`, `Inventory`).
3. Relational integrity validation, foreign key checks, and chronological validation.
4. Idempotent insertion into `data/database/sports_retail.db`.

---

## 📡 5. API Endpoint Documentation

All endpoints are namespaced under `/api/v1`:

### Operational Analytics
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/analytics/overview` | Executive KPIs (₹14.52M sales, 750 orders, 2,174 units, 36.33% on-time, 3.73% returns) |
| `GET` | `/api/v1/analytics/sales/monthly` | Monthly revenue, order volume, and unit sales progression |
| `GET` | `/api/v1/analytics/sales/category` | Category benchmarks and gross revenue share across 15 sports |
| `GET` | `/api/v1/analytics/sales/top-products` | Top selling SKUs ranked by revenue or volume |
| `GET` | `/api/v1/analytics/sales/payment-methods` | Order volume and sales share across payment modes |
| `GET` | `/api/v1/analytics/customers/segments` | Segment distribution ('Regular', 'Premium', 'New', 'Occasional') |
| `GET` | `/api/v1/analytics/customers/cities` | Regional revenue breakdown across 10 metropolitan hubs |
| `GET` | `/api/v1/analytics/customers/profiles` | Demographic breakdown ('Adult', 'Young Adult', 'Mature') |
| `GET` | `/api/v1/analytics/customers/overview` | Customer overview metrics and spend distribution |
| `GET` | `/api/v1/analytics/customers/value-tiers` | VIP (Top 20%), Mid-Tier (Next 50%), and Core (Lower 30%) cohorts |
| `GET` | `/api/v1/analytics/customers/recency` | Recency cohorts based on fixed observation date 2026-08-31 |
| `GET` | `/api/v1/analytics/inventory/overview` | Physical stock (93,869 units), low-stock count (91), immediate gap (1,633) |
| `GET` | `/api/v1/analytics/inventory/valuation` | Retail inventory valuation (₹611,330,232.00) across categories and brands |
| `GET` | `/api/v1/analytics/shipping/overview` | Completed delivery SLA (501 delivered: 182 on-time, 319 delayed, 1.38d avg delay) |
| `GET` | `/api/v1/analytics/shipping/methods` | Carrier tier metrics across Standard, Express, and Same Day |
| `GET` | `/api/v1/analytics/shipping/delays` | Empirical delivery delay frequency distribution and risk stats |
| `GET` | `/api/v1/analytics/returns` | 28 returned orders (3.73%), ₹6,30,493 gross refund value, category return rates |

### Deterministic Demand & SCM Inventory Rules
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/demand/overview` | Catalog demand velocity, 243-day window, tier distribution, and zero-demand KPIs |
| `GET` | `/api/v1/demand/products` | Paginated product demand list with Pareto ABC, velocity, and SCM priority |
| `GET` | `/api/v1/demand/categories` | Demand velocity and order totals across 15 sport categories |
| `GET` | `/api/v1/demand/brands` | Demand velocity and order totals across 10 brand portfolios |
| `GET` | `/api/v1/demand/abc-analysis` | Pareto 80/15/5 revenue classification summary (A: 216, B: 129, C: 405) |
| `GET` | `/api/v1/inventory/risk/overview` | SCM summary: 91 low stock, 202 reorder required, 7,635 replenishment units |
| `GET` | `/api/v1/inventory/risk/products` | Prioritized catalog list sorted by Stockout Vulnerability Index (SVI) |
| `GET` | `/api/v1/inventory/risk/critical` | Immediate critical expedite list (26 SKUs) |
| `GET` | `/api/v1/inventory/replenishment` | Replenishment recommendations for all 202 SKUs requiring stock |

### Predictive Intelligence & ML Inference
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/intelligence/status` | Operational audit of deterministic engines and experimental ML models |
| `GET` | `/api/v1/intelligence/overview` | Unified intelligence dashboard snapshot combining SCM rules and ML governance |
| `POST` | `/api/v1/intelligence/predict/shipping-delay` | Real-time delivery delay latency probability inference |
| `POST` | `/api/v1/intelligence/predict/demand-tier` | Real-time SKU demand tier classification (Zero, Low, Moderate, High) |

---

## 🤖 6. Machine Learning Methodology, Governance & Limitations

### Strict Governance Principles
1. **Sovereignty of Deterministic Rules**: Operational replenishment decisions are strictly governed by deterministic SCM rules. Machine learning models are strictly isolated for exploratory risk estimation and demonstration purposes.
2. **Zero Target Leakage**: Whitelisted order-time features only. Prohibited post-order features (`actual_delivery_date`, `delivery_delay_days`, `delivery_status`, `is_delayed`) are rejected during feature extraction and validation.
3. **Chronological Splitting**: Train/test splitting uses chronological horizons (earlier 80% train, later 20% holdout test) to prevent temporal lookahead leakage.

### Model Performance & Documented Limitations
- **Shipping Delay Predictor (`LogisticRegression`)**:
  - Holdout Test Accuracy: 62.38%
  - Limitation: Audited in Phase 3B.1; exhibits prior alert bias (~89% alert rate at default 0.50 threshold). Serves as an advisory tool, not an automated dispatch rerouter.
- **Demand Tier Classifier (`RandomForestClassifier`)**:
  - Cross-Validation Accuracy: 24.4%
  - Dummy Majority Baseline: 39.6%
  - Limitation: Due to extreme transaction sparsity across the 750 SKUs (1 order per product on average in the active set), intrinsic catalog features do not outperform a majority-class dummy classifier. The model is clearly disclosed as an experimental demonstration that must never supersede deterministic formulas.

---

## 📊 7. Reconciled Baseline Metrics Table

All metrics below are verified across the SQLite database, backend services, and frontend presentation:

| Domain | Metric | Reconciled Value | Source of Truth |
| :--- | :--- | :--- | :--- |
| **Sales** | Total Orders | **750** | `orders.order_id` count |
| **Sales** | Gross Sales Revenue | **₹14,519,959.00** | `SUM(order_amount)` |
| **Sales** | Total Units Sold | **2,174** | `SUM(quantity)` |
| **Sales** | Average Order Value (AOV) | **₹19,359.95** | Revenue / Orders |
| **Shipping** | Total Dispatched Records | **750** | `shipping.shipping_id` count |
| **Shipping** | Completed Deliveries (Denominator) | **501** | `delivery_status == 'Delivered'` |
| **Shipping** | On-Time Deliveries | **182** | Delivered with delay == 0 |
| **Shipping** | Delayed Deliveries | **319** | Delivered with delay > 0 |
| **Shipping** | On-Time Delivery Rate | **36.33%** | 182 / 501 delivered |
| **Shipping** | Average Delivery Delay | **1.38 days** | Mean delay on delivered orders |
| **Returns** | Returned Orders Count | **28** | `order_status == 'Returned'` |
| **Returns** | Catalog Return Rate | **3.73%** | 28 / 750 orders |
| **Returns** | Gross Returned Value | **₹630,493.00** | `SUM(order_amount)` on returns |
| **Inventory** | Total Catalog SKUs | **750** | `products.product_id` count |
| **Inventory** | Physical Stock Units Held | **93,869** | `SUM(inventory.current_stock)` |
| **Inventory** | Low-Stock SKUs | **91** | `current_stock <= reorder_level` |
| **Inventory** | Immediate Stock Gap | **1,633 units** | $\sum \max(0, R - S)$ |
| **Inventory** | Reorder Required SKUs | **202** | `current_stock < 2 * reorder_level` |
| **Inventory** | Total Replenishment Requirement | **7,635 units** | $\sum \max(0, 2R - S)$ |
| **Inventory** | Retail Inventory Exposure | **₹611,330,232.00** | $\sum (\text{current\_stock} \times \text{price})$ |
| **Customers** | Total Customers | **750** | `customers.customer_id` count |
| **Customers** | VIP Cohort (Top 20%) | **150** | Spend rank 1–150 |
| **Customers** | Mid-Tier Cohort (Next 50%) | **375** | Spend rank 151–525 |
| **Customers** | Core Cohort (Lower 30%) | **225** | Spend rank 526–750 |
| **Demand** | Zero-Demand SKUs | **265** | 0 orders in 243-day window |
| **Demand** | Low-Demand SKUs | **297** | 1 order |
| **Demand** | Moderate-Demand SKUs | **132** | 2 orders |
| **Demand** | High-Demand SKUs | **56** | $\ge 3$ orders |
| **Pareto ABC** | Class A SKUs (~80% revenue) | **216** | Cumulative revenue $\le 80\%$ |
| **Pareto ABC** | Class B SKUs (~15% revenue) | **129** | Cumulative revenue $80\% - 95\%$ |
| **Pareto ABC** | Class C SKUs (~5% revenue) | **405** | Cumulative revenue $> 95\%$ |

---

## 🔒 8. Security & Production Standards

- **Zero Credentials in Code**: No API keys, passwords, or production secrets are committed to the repository.
- **SQL Injection Prevention**: All queries use SQLAlchemy 2.0 ORM expressions or parameterized queries; no raw string concatenations.
- **Side-Effect Free Inference**: Prediction endpoints are read-only; model inference does not write to the database or modify inventory states.
- **Strict Dependency Discipline**: No bloat dependencies (Docker, Kubernetes, Celery, Redis, Kafka are intentionally omitted per the project scope).

---

## 🧪 9. Running Automated Test Suite

```bash
# Run complete test suite (122 tests)
pytest

# Run tests with detailed verbosity
pytest -v

# Run frontend build check
cd frontend
npm run build
```

---

## 🔮 10. Known Limitations & Future Extensibility

1. **Client Dataset Constraints**:
   - Single-order customer distribution: exactly 750 orders across 750 customers (no repeat purchase cycles).
   - No standalone return-reason tables: return metrics are derived strictly from `Order Status == "Returned"`.
   - Retail price valuation: vendor acquisition cost is not provided; inventory exposure is reported at retail price.
2. **Future Extensibility**:
   - Time-series demand forecasting (Prophet / ARIMA) when multi-year transactional histories become available.
   - External geospatial routing API integration for real-time carrier tracking.
   - Role-based access control (RBAC) if multi-tenant retail operations are introduced.

---

## 🔧 11. Windows Environment Troubleshooting Guide

### 1. `setup.bat` or `pip install` says "requirements.txt not found"
- Ensure your terminal's working directory is the repository root (`Sports-Retail-Analytics`).
- Run `setup.bat` or `pip install -r backend\requirements.txt`.
- Note: Both `backend\requirements.txt` and root `requirements.txt` are provided.

### 2. PowerShell Script Execution Policy Restriction
If PowerShell displays `running scripts is disabled on this system` when running `.\setup.ps1` or `Activate.ps1`:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```
Then re-run `.\setup.ps1` or `.\start.ps1`.

### 3. "python is not recognized as an internal or external command"
- Python was installed without checking "Add python.exe to PATH".
- Re-run the Python 3.11+ installer, choose **Modify**, and check **"Add Python to environment variables"**.
- Alternatively, test running with the Python launcher: `py -3 -m venv .venv`.

### 4. Port 8000 (Backend) or Port 3000 (Frontend) Already In Use
If another process occupies port 8000 or 3000, find and terminate it via PowerShell:
```powershell
# Identify process using port 8000:
Get-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess

# Or run uvicorn on an alternate port:
python -m uvicorn backend.app.main:app --port 8001
# (remember to update NEXT_PUBLIC_API_BASE_URL=http://localhost:8001 in frontend/.env.local)
```

### 5. SQLite Database Locked or Read-Only
- Ensure no SQLite GUI tool (like DB Browser for SQLite) has an uncommitted write transaction open.
- The default SQLite file is automatically placed at `data\database\sports_retail.db` and uses absolute path resolution.
