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
│       ├── api/v1/                   # REST endpoints (/health, /data-status)
│       ├── core/                     # Configuration, database session, logging
│       ├── models/                   # SQLAlchemy 2.0 ORM domain entities
│       ├── schemas/                  # Pydantic validation & response models
│       └── services/                 # Excel loader, validator, and import service
├── scripts/
│   └── ingest_data.py                # Command-line ETL ingestion & audit tool
└── tests/                            # Comprehensive automated test suite
    ├── conftest.py                   # Pytest fixtures and test database
    ├── test_excel_loader.py          # Workbook parsing & schema conformity
    ├── test_data_validator.py        # Entity integrity, ranges, and FK checks
    ├── test_database_models.py       # ORM mappings, constraints & cascades
    ├── test_import_pipeline.py       # Ingestion & idempotent re-import tests
    └── test_api_endpoints.py         # Health & data-status API tests
```

---

## 🗄 Relational Database Architecture

The raw Excel workbook is normalized into 5 core relational tables (3NF) plus an audit log and an analytical view:

```mermaid
erDiagram
    PRODUCTS ||--o{ ORDERS : "ordered in"
    PRODUCTS ||--|| INVENTORY : "tracks stock"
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
        string delay_prediction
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

### Table Structure & Record Counts

| Table Name | Primary Key | Foreign Keys | Row Count | Source Excel Sheet |
| :--- | :--- | :--- | :--- | :--- |
| `products` | `product_id` | - | 750 | `Product Management` |
| `customers` | `customer_id` | - | 750 | `Customer Management` |
| `orders` | `order_id` | `customer_id`, `product_id` | 750 | `Order & Sales` |
| `shipping` | `order_id` | `order_id` -> `orders.order_id` | 750 | `Shipping & Delivery` |
| `inventory` | `product_id` | `product_id` -> `products.product_id` | 750 | `Inventory Management` |
| `import_logs` | `id` (Auto) | - | Variable | Generated by ETL Service |
| `v_purchase_history` (View) | `Order ID` | Joins Orders + Customers + Products | 750 | Reconstructs `Purchase History` with zero duplicate storage |

---

## 🔄 Data Pipeline Workflow

```
Excel Workbook (Decathlon_Sports_India.xlsx)
               │
               ▼
   [ExcelDataLoader] ── Checks sheets, casts data types (dates, ints, floats)
               │
               ▼
   [DataValidator]   ── Validates PKs, FKs, numeric ranges, date rules, categoricals
               │
               ▼
   [ImportService]   ── Transactional load, deletes existing in FK reverse order,
               │         bulk inserts in parent-to-child order, logs audit report
               ▼
   [SQLite Database] ── Enforces foreign keys (PRAGMA foreign_keys = ON)
               │
               ▼
   [FastAPI Endpoints] ── Verified via GET /api/v1/health & /api/v1/data-status
```

---

## 🛠 Setup & Execution Guide

### 1. Prerequisites
- Python 3.11+
- Virtual environment (recommended)

### 2. Install Dependencies
```bash
pip install fastapi uvicorn pydantic pydantic-settings sqlalchemy pandas openpyxl pytest httpx
```

### 3. Verify Client Dataset Without Ingestion
```bash
python scripts/ingest_data.py --verify-only
```

### 4. Run Data Ingestion / Database Seeding
```bash
# Initial import or idempotent run
python scripts/ingest_data.py

# Force re-import (clears and refreshes SQLite cleanly)
python scripts/ingest_data.py --force-reimport
```

### 5. Start the FastAPI Backend Server
```bash
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
Once running, open your browser:
- Interactive API Docs (Swagger UI): [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- ReDoc: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)
- Health Check: [http://127.0.0.1:8000/api/v1/health](http://127.0.0.1:8000/api/v1/health)
- Data Status: [http://127.0.0.1:8000/api/v1/data-status](http://127.0.0.1:8000/api/v1/data-status)

### 6. Run the Test Suite
```bash
pytest -v
```

---

## 📋 Phase 1 Verification Checklist

- [x] Primary client dataset loaded without mutation (`data/raw/Decathlon_Sports_India.xlsx`).
- [x] Normalized 3NF relational schema created with primary and foreign key constraints.
- [x] Automated pre-ingestion validation covering PKs, FKs, numeric ranges, and dates.
- [x] Purchase History deduplicated into analytical view `v_purchase_history`.
- [x] Idempotent, safe re-importing supported via `scripts/ingest_data.py`.
- [x] Audit tracking recorded in `import_logs`.
- [x] Minimal Phase 1 verification APIs implemented (`/api/v1/health` and `/api/v1/data-status`).
- [x] 17 automated tests passing covering loader, validator, ORM models, import pipeline, and APIs.
- [x] Phase 1 complete. Awaiting review and approval before beginning Phase 2.
