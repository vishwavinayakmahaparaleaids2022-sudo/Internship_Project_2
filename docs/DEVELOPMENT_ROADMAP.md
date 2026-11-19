# Project Implementation Roadmap & Development Milestones

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Document Version:** 1.1.0  
**Status:** Phase 1 Complete (Awaiting Architect Review & Approval for Phase 2)  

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
- **Exit Gate:** Architectural review & approval from ChatGPT (Project Architect). *(Approved)*

---

### Phase 1: Data Engineering & Relational Persistence Pipeline *(Completed)*
**Objective:** Transform the raw, denormalized Excel workbook into a robust, normalized relational database with automated validation.

- [x] **Task 1.1: Backend Infrastructure & Database Configuration**
  - Modular backend structure in `backend/app/` (`core/config.py`, `core/database.py`, `core/logging.py`).
  - SQLite with enforced foreign key pragmas (`PRAGMA foreign_keys=ON;`).
- [x] **Task 1.2: SQLAlchemy 2.0 ORM Domain Models**
  - Defined declarative models for `Product`, `Customer`, `Order`, `Shipping`, `Inventory`, and `ImportLog`.
  - Established primary keys, indexed search columns, and referential constraints.
  - Deduped `Purchase History` into `v_purchase_history` analytical view with 0 redundant storage.
- [x] **Task 1.3: Excel Ingestion Engine (`backend/app/services/excel_loader.py`)**
  - Loaded `Decathlon_Sports_India.xlsx` without mutating the source file or dropping rows.
  - Converted dates to `datetime.date`, cast numerical types, and standardized column naming.
- [x] **Task 1.4: Pre-Ingestion Data Validator (`backend/app/services/data_validator.py`)**
  - Automated validation for primary key uniqueness, foreign key integrity, date validity, numeric ranges, and categorical domains.
  - Documented known data limitations (single-order customers, gross order amounts).
- [x] **Task 1.5: Idempotent Ingestion Service (`backend/app/services/import_service.py`)**
  - Transactional insertion in dependency order (`products` -> `customers` -> `orders` -> `shipping` -> `inventory`).
  - Safe re-import behavior: returns `ALREADY_POPULATED` when safe, supports `--force-reimport` for clean refresh.
  - Audit logging in `import_logs` table tracking execution duration and record counts.
- [x] **Task 1.6: Ingestion CLI Script (`scripts/ingest_data.py`)**
  - Command-line utility supporting `--verify-only` and `--force-reimport`.
- [x] **Task 1.7: Minimal Verification API Endpoints**
  - `GET /api/v1/health`: Checks application and SQLite connection status.
  - `GET /api/v1/data-status`: Returns live table counts, import history, and data integrity status.
- [x] **Task 1.8: Comprehensive Test Suite (`tests/`)**
  - 17 automated pytest unit and integration tests passing with 100% pass rate.
- **Deliverables:** `backend/app/`, `scripts/ingest_data.py`, `data/database/sports_retail.db`, `tests/`.
- **Exit Gate:** 100% data fidelity verified (3,750 core rows imported). All tests passing.

---

### Phase 2: Core Analytics Engine & Backend REST API *(Next Milestone - Pending Approval)*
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
- [ ] **Task 3.2: Model 1 — Delivery Delay Risk Classifier (LightGBM / Random Forest)**
- [ ] **Task 3.3: Model 2 — Product Demand & Sales Velocity Regressor (Gradient Boosting)**
- [ ] **Task 3.4: Model 3 — Product Return Risk Predictor (Imbalanced Classification)**
- [ ] **Task 3.5: Model 4 — Dynamic Inventory Reorder Optimizer**
- [ ] **Task 3.6: Model Serialization & Model Registry**
- **Deliverables:** Reproducible training scripts, serialized model binaries, comprehensive evaluation reports.
- **Exit Gate:** Cross-validation validation scores surpass baseline heuristics with zero target leakage.

---

### Phase 4: Prediction Service Integration
**Objective:** Expose real-time ML inference endpoints in FastAPI.

- [ ] **Task 4.1: Model Loader & Inference Engine (`backend/app/services/ml_service.py`)**
- [ ] **Task 4.2: Inference Endpoints (`backend/app/api/v1/predictions.py`)**
- [ ] **Task 4.3: Input Validation & Edge-Case Handling**
- **Deliverables:** Live, tested prediction endpoints ready for UI consumption.
- **Exit Gate:** Automated tests verify end-to-end inference request/response cycles.

---

### Phase 5: Modern Frontend Web Application
**Objective:** Build an interactive, polished, dark-themed sports retail management dashboard.

- [ ] **Task 5.1: Project Setup & Component System (Next.js / Tailwind CSS / Recharts)**
- [ ] **Task 5.2: Executive KPI Dashboard**
- [ ] **Task 5.3: Inventory & Supply Chain Command Center**
- [ ] **Task 5.4: Shipping & Fulfillment Performance View**
- [ ] **Task 5.5: Interactive Machine Learning Studio**
- **Deliverables:** Fully integrated, production-grade frontend communicating with FastAPI backend.
- **Exit Gate:** Responsive, zero-console-error frontend delivering fluid user experience.

---

### Phase 6: System Verification, Documentation & Final Handover
**Objective:** Final integration testing, packaging, and client documentation.

- [ ] **Task 6.1: End-to-End System Integration Testing**
- [ ] **Task 6.2: Client User Manual & API Documentation**
- [ ] **Task 6.3: Project Packaging & Startup Scripts**
- **Deliverables:** Complete, fully functional, production-ready portfolio system.
- **Exit Gate:** Final client & reviewer sign-off.
