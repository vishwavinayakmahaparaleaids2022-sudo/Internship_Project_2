# Decathlon Sports Retail Analytics & Machine Learning Prediction System

An end-to-end analytics, inventory intelligence, shipping performance, and machine learning prediction platform tailored for sports retail enterprise operations, based on the Decathlon Sports India business architecture.

---

## 📌 Executive Summary

Modern multi-category sports retailers operate across hundreds of equipment and apparel categories, multiple fulfillment channels, and complex supply chain networks. The **Sports Retail Analytics and Prediction System** transforms raw transaction, inventory, customer, and shipping records into actionable operational intelligence and predictive foresight.

This project delivers:
- **Unified Analytics**: Centralized operational KPIs covering sales velocity, category performance, regional distribution, inventory turnover, and delivery reliability.
- **Predictive Intelligence**: Supervised machine learning models for demand estimation, delivery delay risk classification, stockout risk mitigation, customer segmentation, and return likelihood scoring.
- **Decision Support**: Interactive dashboards, scenario forecasting, and automated low-stock alerting to prevent revenue loss.

---

## 📂 Project Architecture & Directory Layout

```text
Sports-Retail-Analytics/
├── .gitignore
├── pytest.ini                        # Pytest configuration
├── README.md                         # Quickstart & operational documentation
├── docs/
│   ├── PROJECT_BLUEPRINT.md          # Architectural blueprints, API specs, schema
│   ├── DATA_AUDIT.md                 # Deep-dive audit: PDF spec vs actual Excel data
│   ├── DEVELOPMENT_ROADMAP.md        # Phased implementation plan & milestone gates
│   └── Sports Retail Analytics and Prediction System.pdf
├── data/
│   ├── raw/
│   │   └── Decathlon_Sports_India.xlsx # Primary client Excel workbook (immutable)
│   └── database/
│       └── sports_retail.db          # Normalized SQLite relational database
├── backend/                          # Backend application service (FastAPI)
│   └── app/
│       ├── main.py                   # FastAPI application factory & lifespan
│       ├── api/v1/                   # REST endpoints
│       │   ├── health.py             # System health probe
│       │   ├── data_status.py        # Database row counts & integrity
│       │   ├── analytics/            # Modular analytics endpoints
│       │   │   ├── overview.py       # High-level sales & operational KPIs
│       │   │   ├── sales.py          # Monthly, category, top products, payment methods
│       │   │   ├── customers.py      # Segments, city geography, profile cohorts
│       │   │   ├── inventory.py      # Warehouse overview, low-stock queue, category stock
│       │   │   ├── shipping.py       # SLA delivery rates, carrier methods, delay stats
│       │   │   └── returns.py        # Returns volume, return rates by sport category
│       │   └── router.py             # v1 APIRouter combining all endpoints
│       ├── core/                     # Configuration, database session, logging
│       ├── models/                   # SQLAlchemy 2.0 ORM domain entities
│       ├── schemas/                  # Pydantic validation & response models
│       │   ├── health.py
│       │   ├── data_status.py
│       │   └── analytics/            # Typed analytics request & response schemas
│       └── services/                 # Business logic & query engines
│           ├── excel_loader.py       # Workbook extraction & type casting
│           ├── data_validator.py     # Entity validation & chronology checks
│           ├── import_service.py     # Idempotent ETL pipeline
│           └── analytics/            # Analytical computation & query services
├── scripts/
│   └── ingest_data.py                # Command-line ETL ingestion & audit tool
└── tests/                            # Comprehensive automated test suite (34 passing tests)
    ├── conftest.py                   # Pytest fixtures and in-memory static SQLite pool
    ├── test_excel_loader.py          # Workbook parsing & schema conformity
    ├── test_data_validator.py        # Entity integrity, ranges, and FK checks
    ├── test_database_models.py       # ORM mappings, constraints & cascades
    ├── test_import_pipeline.py       # Ingestion & idempotent re-import tests
    ├── test_api_endpoints.py         # Health & data-status API tests
    └── test_analytics_endpoints.py   # Comprehensive analytics engine calculation tests
```

---

## 📊 Analytics Endpoints (Phase 2)

All endpoints return strictly typed, validated JSON models under the `/api/v1` namespace:

| Category | Method | Endpoint | Description |
| :--- | :---: | :--- | :--- |
| **System** | `GET` | `/api/v1/health` | Service health and SQLite connectivity probe |
| **System** | `GET` | `/api/v1/data-status` | Database table counts, import history, and data integrity |
| **Overview** | `GET` | `/api/v1/analytics/overview` | Executive KPIs (Revenue, Orders, Units, Delivery/Return rates) |
| **Sales** | `GET` | `/api/v1/analytics/sales/monthly` | Monthly orders, units, and gross revenue (Jan–Aug 2026) |
| **Sales** | `GET` | `/api/v1/analytics/sales/category` | Revenue, order volume, and % share by sport category |
| **Sales** | `GET` | `/api/v1/analytics/sales/top-products` | Top products ranked by `revenue` or `quantity` (supports `limit`) |
| **Sales** | `GET` | `/api/v1/analytics/sales/payment-methods` | Order count and revenue by payment channel |
| **Customers** | `GET` | `/api/v1/analytics/customers/segments` | Metrics across customer segments ('Regular', 'New', 'Occasional', 'Premium') |
| **Customers** | `GET` | `/api/v1/analytics/customers/cities` | Regional performance across 10 metropolitan locations |
| **Customers** | `GET` | `/api/v1/analytics/customers/profiles` | Cohort distribution ('Mature', 'Adult', 'Young Adult') |
| **Inventory** | `GET` | `/api/v1/analytics/inventory/overview` | Warehouse overview, low-stock count, and replenishment demands |
| **Inventory** | `GET` | `/api/v1/analytics/inventory/low-stock` | Prioritized queue of SKUs at or below safety threshold |
| **Inventory** | `GET` | `/api/v1/analytics/inventory/category` | SKU count, physical stock, and restock units by category |
| **Shipping** | `GET` | `/api/v1/analytics/shipping/overview` | SLA performance, on-time vs delayed counts for completed deliveries |
| **Shipping** | `GET` | `/api/v1/analytics/shipping/methods` | Performance, average cost, and delays across carrier tiers |
| **Shipping** | `GET` | `/api/v1/analytics/shipping/delays` | Frequency distribution of transit delays and risk summary |
| **Returns** | `GET` | `/api/v1/analytics/returns` | Return volume, return rates by sport category, and top returned SKUs |

---

## 🧮 Calculation Formulas & Business Logic

1. **Gross Order Amount**:
   $$\text{Order Amount} = \text{Product Price} \times \text{Quantity}$$
   *Notice: As confirmed in the Phase 1 audit, discount is not deducted from Order Amount in the client's dataset. Total sales equals ₹14,519,959.00.*
2. **Average Order Value (AOV)**:
   $$\text{AOV} = \frac{\text{Total Gross Sales}}{\text{Total Orders}} = \frac{₹14,519,959}{750} = ₹19,359.95$$
3. **Delivery Performance Percentage**:
   $$\text{Delivery Performance \%} = \frac{\text{On-Time Delivered Shipments}}{\text{Total Delivered Shipments}} \times 100 = \frac{182}{501} \times 100 = 36.33\%$$
   *Notice: Non-delivered orders (Processing, Shipped, Cancelled, Returned) are strictly excluded from the completed delivery denominator.*
4. **Low-Stock Criterion**:
   $$\text{Low-Stock Alert} = (\text{Current Stock} \le \text{Reorder Level}) \implies 91 \text{ SKUs}$$
5. **Return Rate**:
   $$\text{Return Rate} = \frac{\text{Returned Orders}}{\text{Total Orders}} \times 100 = \frac{28}{750} \times 100 = 3.73\%$$

---

## 🛠 Setup & Execution Guide

### 1. Prerequisites
- Python 3.11+

### 2. Run Database Ingestion
```bash
python scripts/ingest_data.py
```

### 3. Start the FastAPI Backend Server
```bash
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
Interactive Swagger Documentation: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 4. Run Automated Test Suite
```bash
pytest -v
```

---

## 📋 Milestone Verification Checklist

- [x] **Phase 0**: Project Initialization & Forensic Data Audit
- [x] **Phase 1**: Data Engineering, Relational Schema (3NF), Ingestion Pipeline & Integrity Verification (18 tests)
- [x] **Phase 2**: Core Analytics Engine, Service Architecture & 14 REST Endpoints (34 tests passing)
- [ ] **Phase 3**: Machine Learning Engineering & Model Pipelines (Awaiting Approval)
