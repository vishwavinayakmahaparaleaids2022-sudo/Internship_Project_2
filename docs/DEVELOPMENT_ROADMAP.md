# Project Implementation Roadmap & Development Milestones

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Document Version:** 1.0.0  
**Status:** Initial Plan (Awaiting Review & Approval)  

---

## 📌 Implementation Philosophy & Gatekeeping

To ensure strict software quality, prevent regressions, and guarantee alignment with client expectations:
1. **Gatekeeping**: Each phase requires explicit architectural sign-off before proceeding to subsequent phases.
2. **No Mocking / No Fabrication**: All analytics, metrics, and models must be computed directly from the validated dataset (`Decathlon_Sports_India.xlsx`).
3. **Modular Deliverables**: Every module must have automated unit tests, clean Pydantic schemas, and documented API contracts.

---

## 🗓 Phase Breakdown & Milestones

### Phase 0: Project Initialization & Data Audit *(Completed)*
- [x] Acquire and locate primary client assets (`Decathlon_Sports_India.xlsx` and requirements PDF).
- [x] Perform exhaustive forensic audit comparing PDF specifications against actual Excel data.
- [x] Document mathematical invariants, data leakage risks, and sheet discrepancies.
- [x] Propose directory structure and modular technical architecture.
- [x] Formulate initial documentation (`README.md`, `PROJECT_BLUEPRINT.md`, `DATA_AUDIT.md`, `DEVELOPMENT_ROADMAP.md`).
- [x] Initialize Git repository with proper `.gitignore`.
- **Exit Gate:** Architectural review & approval from ChatGPT (Project Architect).

---

### Phase 1: Data Engineering & Relational Persistence Pipeline
**Objective:** Transform the raw, denormalized Excel workbook into a robust, normalized relational database with automated validation.

- [ ] **Task 1.1: ETL Script Development (`scripts/ingest_data.py`)**
  - Read raw sheets using `pandas` and `openpyxl`.
  - Validate field types, check constraints, and handle edge cases.
  - Apply clean schema normalization (3NF) into SQLite database (`data/database/sports_retail.db`).
- [ ] **Task 1.2: SQLAlchemy ORM Domain Models**
  - Define declarative models for `Product`, `Customer`, `Order`, `Shipping`, and `Inventory`.
  - Establish explicit foreign key relationships and indexing for analytical queries.
- [ ] **Task 1.3: Data Integrity Verification Test Suite**
  - Write automated tests (`tests/test_etl_integrity.py`) to verify:
    - 750 products loaded with valid prices and stock.
    - 750 customers loaded with clean city and segment tags.
    - 750 orders loaded with exact revenue reconciliation ($\sum \text{Order Amount} = ₹14,519,959$).
    - Referential integrity across all joins.
- **Deliverables:** `scripts/ingest_data.py`, `backend/app/models/`, `data/database/sports_retail.db`, passing test suite.
- **Exit Gate:** 100% data fidelity verified between SQLite tables and original Excel sheets.

---

### Phase 2: Core Analytics Engine & Backend REST API
**Objective:** Build high-performance backend analytics services and REST endpoints in FastAPI.

- [ ] **Task 2.1: Analytics Service Layer (`backend/app/services/`)**
  - `sales_service.py`: Monthly revenue trends, category revenue breakdown, top/bottom performing SKUs, discount analysis.
  - `inventory_service.py`: Stock valuation, low-stock threshold queries, stock-turnover ratios, reorder priority queue.
  - `shipping_service.py`: SLA adherence rate, carrier delay distributions, city-level logistics transit times.
  - `customer_service.py`: Segment profiles, demographic distribution, purchase concentration.
- [ ] **Task 2.2: Pydantic Schema Definitions (`backend/app/schemas/`)**
  - Strictly typed request and response models for all KPI metrics and query parameters.
- [ ] **Task 2.3: API Router Implementation (`backend/app/api/v1/`)**
  - Implement `/analytics/kpis`, `/analytics/sales`, `/inventory/status`, `/shipping/performance`, `/customers/segments`.
- [ ] **Task 2.4: Backend Integration & Route Unit Tests**
  - Test all endpoints with `pytest` and `httpx.AsyncClient`.
- **Deliverables:** Complete FastAPI backend with interactive Swagger UI (`/docs`).
- **Exit Gate:** All API endpoints return sub-50ms responses with exact metric parity against Excel dashboard.

---

### Phase 3: Machine Learning Engineering & Model Pipelines
**Objective:** Develop, evaluate, and serialize verified predictive models without data leakage.

- [ ] **Task 3.1: Feature Engineering & Preprocessing Pipelines (`ml/src/`)**
  - Build Scikit-learn pipelines with `ColumnTransformer`, `OneHotEncoder`, and `StandardScaler`.
  - Ensure strict separation between order-time features and post-fulfillment outcomes.
- [ ] **Task 3.2: Model 1 — Delivery Delay Risk Classifier**
  - Train LightGBM / Random Forest to predict delay risk category (`On Time`, `Medium Risk`, `High Risk`).
  - Compute multiclass classification metrics, confusion matrices, and feature importances.
- [ ] **Task 3.3: Model 2 — Product Demand & Sales Velocity Regressor**
  - Predict expected monthly demand for sport categories and product archetypes.
  - Evaluate RMSE, MAE, and $R^2$ scores using cross-validation.
- [ ] **Task 3.4: Model 3 — Product Return Risk Predictor**
  - Handle class imbalance (3.73% returns) using balanced class weights and threshold tuning.
  - Evaluate PR-AUC and Recall.
- [ ] **Task 3.5: Model 4 — Dynamic Inventory Reorder Optimizer**
  - Train replenishment models combining demand forecast with lead time risk.
- [ ] **Task 3.6: Model Serialization & Model Registry**
  - Save fitted pipelines as `.joblib` artifacts in `ml/models/`.
  - Generate evaluation reports and metric cards in `ml/metrics/`.
- **Deliverables:** Reproducible training scripts, serialized model binaries, comprehensive evaluation reports.
- **Exit Gate:** Cross-validation validation scores surpass baseline heuristics with zero target leakage.

---

### Phase 4: Prediction Service Integration
**Objective:** Expose real-time ML inference endpoints in FastAPI.

- [ ] **Task 4.1: Model Loader & Inference Engine (`backend/app/services/ml_service.py`)**
  - Load serialized pipelines on application startup.
  - Implement batch and single-instance prediction methods.
- [ ] **Task 4.2: Inference Endpoints (`backend/app/api/v1/predictions.py`)**
  - `POST /api/v1/predict/delay`
  - `POST /api/v1/predict/demand`
  - `POST /api/v1/predict/return-risk`
  - `GET /api/v1/models/metrics` (Model metadata, accuracy, and feature importances)
- [ ] **Task 4.3: Input Validation & Edge-Case Handling**
  - Handle unseen categories, numerical bounds, and return confidence scores with explanations.
- **Deliverables:** Live, tested prediction endpoints ready for UI consumption.
- **Exit Gate:** Automated tests verify end-to-end inference request/response cycles.

---

### Phase 5: Modern Frontend Web Application
**Objective:** Build an interactive, polished, dark-themed sports retail management dashboard.

- [ ] **Task 5.1: Project Setup & Component System**
  - Next.js / React with Tailwind CSS, Lucide icons, and modern responsive layouts.
- [ ] **Task 5.2: Executive KPI Dashboard**
  - KPI summary cards (Revenue, Orders, Delay %, Low-Stock SKUs, Return Rate).
  - Monthly revenue area chart, category share breakdown, city sales distribution.
- [ ] **Task 5.3: Inventory & Supply Chain Command Center**
  - Interactive inventory table with search, category filtering, and status badges.
  - Low-stock alert filters and automated restock calculation queue.
- [ ] **Task 5.4: Shipping & Fulfillment Performance View**
  - Delay analysis charts, carrier comparison, and city transit heatmap.
- [ ] **Task 5.5: Interactive Machine Learning Studio**
  - Live simulation form: Adjust product, price, shipping method, and destination.
  - Instant visual feedback on delay risk probability, demand forecasts, and return likelihood.
- **Deliverables:** Fully integrated, production-grade frontend communicating with FastAPI backend.
- **Exit Gate:** Responsive, zero-console-error frontend delivering fluid user experience.

---

### Phase 6: System Verification, Documentation & Final Handover
**Objective:** Final integration testing, containerization/packaging, and client documentation.

- [ ] **Task 6.1: End-to-End System Integration Testing**
  - Verify complete workflow from database seeding to frontend prediction rendering.
- [ ] **Task 6.2: Client User Manual & API Documentation**
  - Comprehensive operational guide and OpenAPI documentation.
- [ ] **Task 6.3: Project Packaging & Startup Scripts**
  - Single-command launch scripts (`run_dev.ps1` / `run_dev.sh`) for rapid reviewer evaluation.
- **Deliverables:** Complete, fully functional, production-ready portfolio system.
- **Exit Gate:** Final client & reviewer sign-off.
