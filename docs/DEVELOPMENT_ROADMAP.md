# Project Implementation Roadmap & Development Milestones

**Project:** Decathlon Sports Retail Analytics & Machine Learning Prediction System  
**Document Version:** 1.3.0  
**Status:** Phase 3A Complete (ML Feasibility Audit Awaiting Architect Approval)  

---

## 📌 Implementation Philosophy & Gatekeeping

To ensure strict software quality, prevent regressions, and guarantee alignment with client expectations:
1. **Gatekeeping**: Each phase requires explicit architectural sign-off before proceeding to subsequent phases.
2. **No Mocking / No Fabrication**: All analytics, metrics, and models must be computed directly from the validated database records (`sports_retail.db`).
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
**Objective:** Transform raw, denormalized Excel workbook into a normalized relational database with automated validation.

- [x] **Task 1.1: Backend Infrastructure & Database Configuration**
- [x] **Task 1.2: SQLAlchemy 2.0 ORM Domain Models**
- [x] **Task 1.3: Excel Ingestion Engine (`backend/app/services/excel_loader.py`)**
- [x] **Task 1.4: Pre-Ingestion Data Validator (`backend/app/services/data_validator.py`)**
- [x] **Task 1.5: Idempotent Ingestion Service (`backend/app/services/import_service.py`)**
- [x] **Task 1.6: Ingestion CLI Script (`scripts/ingest_data.py`)**
- [x] **Task 1.7: Minimal Verification API Endpoints**
- [x] **Task 1.8: Comprehensive Test Suite (18 tests passing)**
- **Exit Gate:** 100% data fidelity verified (3,750 core rows imported). *(Approved)*

---

### Phase 2: Core Analytics Engine & Backend REST API *(Completed)*
**Objective:** Build high-performance backend analytics services and REST endpoints in FastAPI.

- [x] **Task 2.1: Analytics Service Layer (`backend/app/services/analytics/`)**
- [x] **Task 2.2: Pydantic Response Schemas (`backend/app/schemas/analytics/`)**
- [x] **Task 2.3: API Router Implementation (14 analytics endpoints)**
- [x] **Task 2.4: Comprehensive Automated Test Suite (34 total tests passing)**
- **Exit Gate:** All 34 tests passing with 100% pass rate. *(Approved)*

---

### Phase 3: Machine Learning Engineering & Model Pipelines
**Objective:** Develop, evaluate, and serialize verified predictive models without data leakage.

#### Phase 3A: ML Feasibility & Strategy Audit *(Completed)*
- [x] Inspect actual database distributions, sample sizes, and degrees of freedom for all 5 ML modules.
- [x] Analyze Shipping Delay Prediction feasibility (501 delivered ground truth orders, order-time features only).
- [x] Audit Sales Prediction time horizon (8 monthly points; time series ARIMA/Prophet ruled mathematically infeasible).
- [x] Analyze Product Demand sparsity (35.3% zero-sales SKUs; per-SKU time series ruled infeasible; tabular cross-sectional velocity regression approved).
- [x] Audit Inventory Requirement target ($\max(0, 2R - S)$ 100% deterministic formula proved; rule-based core + ML stockout risk recommended).
- [x] Audit Product Return target (28 return orders / 3.73%; framed as experimental risk scorer with cost-sensitive weighting).
- [x] Document zero-leakage feature sets, train/test validation strategies, and algorithm recommendations.
- [x] Formulate comprehensive audit report: `docs/ML_FEASIBILITY_AUDIT.md`.
- **Exit Gate:** Architectural review & approval of ML Feasibility Audit before model implementation. *(Pending Review)*

#### Phase 3B: Model Pipelines & Serialization *(Next Milestone - Pending Approval)*
- [ ] **Task 3.1: Feature Engineering Infrastructure (`ml/src/data_loader.py`, `features.py`)**
- [ ] **Task 3.2: Model 1 — Delivery Delay Risk Classifier (LightGBM / Random Forest)**
- [ ] **Task 3.3: Model 2 — Product Demand Velocity Regressor (Random Forest / Ridge)**
- [ ] **Task 3.4: Model 3 — Stockout Vulnerability Classifier**
- [ ] **Task 3.5: Model 4 — Experimental Product Return Propensity Scorer**
- [ ] **Task 3.6: Model Serialization & Evaluation Artifacts (`ml/models/`, `ml/metrics/`)**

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
