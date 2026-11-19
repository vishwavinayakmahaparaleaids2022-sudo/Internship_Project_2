# Decathlon Sports Retail Analytics & Machine Learning Prediction System

An end-to-end analytics, inventory intelligence, shipping performance, and machine learning prediction platform tailored for sports retail enterprise operations, based on the Decathlon Sports India business architecture.

---

## 📌 Executive Summary

Modern multi-category sports retailers operate across hundreds of equipment and apparel categories, multiple fulfillment channels, and complex supply chain networks. The **Sports Retail Analytics and Prediction System** is designed to transform raw transaction, inventory, customer, and shipping records into actionable operational intelligence and predictive foresight.

This project delivers:
- **Unified Analytics**: Centralized operational KPIs covering sales velocity, category performance, regional distribution, inventory turnover, and delivery reliability.
- **Predictive Intelligence**: Supervised machine learning models for demand estimation, delivery delay risk classification, stockout risk mitigation, customer segmentation, and return likelihood scoring.
- **Decision Support**: Interactive dashboards, scenario forecasting, and automated low-stock alerting to prevent revenue loss.

---

## 📂 Project Architecture & Directory Layout

```text
Sports-Retail-Analytics/
├── .gitignore
├── README.md
├── docs/
│   ├── PROJECT_BLUEPRINT.md          # Architectural blueprints, API specs, ML design
│   ├── DATA_AUDIT.md                 # Deep-dive audit: PDF spec vs actual Excel data
│   ├── DEVELOPMENT_ROADMAP.md        # Phased implementation plan & milestone gates
│   └── Sports Retail Analytics and Prediction System.pdf
├── data/
│   ├── raw/
│   │   └── Decathlon_Sports_India.xlsx # Primary client Excel workbook (immutable)
│   ├── processed/                    # Cleaned, normalized, and engineered parquet/csv
│   └── database/                     # SQLite relational store (with migration schema)
├── backend/                          # Backend application service (FastAPI)
│   ├── app/
│   │   ├── api/                      # API route handlers & endpoints
│   │   ├── core/                     # Configuration, logging, database session
│   │   ├── models/                   # SQLAlchemy ORM entity definitions
│   │   ├── schemas/                  # Pydantic request/response schemas
│   │   └── services/                 # Business logic, query engines, analytics services
│   └── tests/                        # Backend unit & integration test suites
├── ml/                               # Machine Learning pipelines & artifacts
│   ├── notebooks/                    # Exploratory Data Analysis & experiments
│   ├── src/                          # Modular training, feature engineering, evaluation
│   ├── models/                       # Serialized model binaries (.joblib / .onnx)
│   └── metrics/                      # Model validation reports & feature importances
├── frontend/                         # Modern interactive analytics web interface
│   ├── src/
│   │   ├── components/               # Reusable UI primitives & chart widgets
│   │   ├── features/                 # Modular analytics views (Sales, Inventory, Shipping, ML)
│   │   ├── services/                 # API client & data fetchers
│   │   └── types/                    # TypeScript interfaces & domain types
│   └── package.json
└── scripts/                          # Utility scripts (ETL ingestion, DB seeding, audit)
```

---

## 📊 Dataset Overview & Findings

The platform is anchored on the client's official dataset (`Decathlon_Sports_India.xlsx`):
- **Catalog Size**: 750 sports products across 15 sports categories and 10 proprietary brands.
- **Customer Base**: 750 registered customers across 10 major metropolitan cities in India.
- **Orders & Fulfillment**: 750 orders across an 8-month window (January 2026 – August 2026).
- **Inventory Tracking**: 750 SKUs with live stock, stock-in, stock-out, and reorder levels.
- **Logistics**: 750 shipping records tracking standard, express, and same-day delivery timelines.

> **Data Audit Highlight**: For a complete analysis of data distributions, synthetic formula artifacts, missing modules (Returns/Reviews/Payments), and mitigation strategies, refer to [DATA_AUDIT.md](file:///d:/Sports-Retail-Analytics/docs/DATA_AUDIT.md).

---

## 🛠 Recommended Technology Stack

| Layer | Recommended Technology | Justification |
| :--- | :--- | :--- |
| **Backend API** | **FastAPI (Python 3.11)** | High-performance async REST framework, native Pydantic schema validation, auto-generated OpenAPI documentation, and seamless integration with ML inference runtimes. |
| **Database** | **SQLite (Dev) / PostgreSQL (Prod)** | Clean relational normalization, zero-configuration local development, relational schema with SQLAlchemy 2.0 ORM. |
| **Machine Learning** | **Scikit-learn, LightGBM, XGBoost** | Robust tabular modeling, cross-validation, hyperparameter tuning, explainable feature importance, and serialized inference pipelines (`joblib`). |
| **Frontend UI** | **Next.js (React 19) / Tailwind CSS / Recharts** | High-performance interactive dashboard, modular component architecture, responsive dark/light data visualization, and sub-second KPI filtering. |
| **Data Processing** | **Pandas, NumPy, OpenPyXL** | Meticulous data ingestion, audit verification, and transformation without data corruption. |

---

## 🚀 Quick Start (Current Stage: Project Initialization)

1. **Verify Python Environment**:
   ```powershell
   python --version  # Python 3.11+
   pip install pandas openpyxl pydantic
   ```
2. **Review Documentation**:
   - Technical Architecture: [PROJECT_BLUEPRINT.md](file:///d:/Sports-Retail-Analytics/docs/PROJECT_BLUEPRINT.md)
   - Client Data Audit: [DATA_AUDIT.md](file:///d:/Sports-Retail-Analytics/docs/DATA_AUDIT.md)
   - Implementation Phases: [DEVELOPMENT_ROADMAP.md](file:///d:/Sports-Retail-Analytics/docs/DEVELOPMENT_ROADMAP.md)

---

## 📋 Project Status

- [x] Reference files acquired and audited (`Decathlon_Sports_India.xlsx` & client PDF)
- [x] Deep audit comparing client specification vs actual workbook completed
- [x] System architecture & module blueprint defined
- [x] Implementation roadmap formulated
- [ ] **Awaiting Reviewer / Architect Approval to proceed to Phase 1 (Data Ingestion & Modeling)**
