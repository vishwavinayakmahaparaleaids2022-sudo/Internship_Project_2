"""
Integration tests for new Phase 3C.2 REST API endpoints:
- Demand Analytics (/api/v1/demand/...)
- Inventory Risk & Replenishment (/api/v1/inventory/...)
- ML Demand Model Status & Evaluation (/api/v1/ml/demand-model/...)
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from backend.app.services.import_service import DataImportService


@pytest.fixture(scope="function")
def populated_api_client(api_client: TestClient, test_db_session: Session) -> TestClient:
    import_service = DataImportService()
    report = import_service.run_import(db=test_db_session, force_reimport=True)
    assert report.status == "SUCCESS"
    return api_client


# =========================================================================
# DEMAND ANALYTICS ENDPOINTS
# =========================================================================

def test_api_demand_overview(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/demand/overview returns 200 with complete observation window and catalog metrics.
    """
    response = populated_api_client.get("/api/v1/demand/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["observation_window"]["total_days"] == 243
    assert data["observation_window"]["total_orders"] == 750
    assert data["total_skus"] == 750
    assert data["zero_demand_metrics"]["sku_count"] == 265
    assert data["abc_class_distribution"]["A_skus"] == 216


def test_api_demand_products(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/demand/products pagination and filtering.
    """
    response = populated_api_client.get("/api/v1/demand/products?limit=25&offset=0")
    assert response.status_code == 200
    data = response.json()

    assert data["total_count"] == 750
    assert data["returned_count"] == 25
    assert len(data["items"]) == 25
    assert "units_per_day" in data["items"][0]
    assert "abc_classification" in data["items"][0]

    # Filter by category and tier
    filtered_res = populated_api_client.get("/api/v1/demand/products?category=Running&demand_tier=Zero")
    assert filtered_res.status_code == 200
    filtered_data = filtered_res.json()
    for item in filtered_data["items"]:
        assert item["sport_category"] == "Running"
        assert item["demand_tier"] == "Zero"
        assert item["total_orders"] == 0


def test_api_demand_categories(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/demand/categories returns all 15 sport categories.
    """
    response = populated_api_client.get("/api/v1/demand/categories")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 15
    total_orders = sum(item["total_orders"] for item in data)
    assert total_orders == 750


def test_api_demand_brands(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/demand/brands returns all 10 brands.
    """
    response = populated_api_client.get("/api/v1/demand/brands")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 10
    total_orders = sum(item["total_orders"] for item in data)
    assert total_orders == 750


def test_api_demand_abc_analysis(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/demand/abc-analysis returns Pareto breakdown.
    """
    response = populated_api_client.get("/api/v1/demand/abc-analysis")
    assert response.status_code == 200
    data = response.json()

    assert data["total_skus"] == 750
    assert data["classes"]["A"]["sku_count"] == 216
    assert data["classes"]["B"]["sku_count"] == 129
    assert data["classes"]["C"]["sku_count"] == 405


def test_api_demand_zero_demand(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/demand/zero-demand returns zero-demand details.
    """
    response = populated_api_client.get("/api/v1/demand/zero-demand")
    assert response.status_code == 200
    data = response.json()

    assert data["zero_demand_sku_count"] == 265
    assert data["zero_demand_percentage"] == 35.33
    assert data["total_retail_inventory_value_exposure"] > 0


# =========================================================================
# INVENTORY RISK & REPLENISHMENT ENDPOINTS
# =========================================================================

def test_api_inventory_risk_overview(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/inventory/risk/overview returns catalog risk summary.
    """
    response = populated_api_client.get("/api/v1/inventory/risk/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_skus"] == 750
    assert data["low_stock_skus"] == 91
    assert data["reorder_required_skus"] == 202
    assert data["total_required_replenishment_units"] == 7635
    assert "CRITICAL_EXPEDITE" in data["replenishment_priority_distribution"]


def test_api_inventory_risk_products(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/inventory/risk/products with pagination and filters.
    """
    response = populated_api_client.get("/api/v1/inventory/risk/products?limit=15")
    assert response.status_code == 200
    data = response.json()

    assert data["total_count"] == 750
    assert data["returned_count"] == 15
    assert len(data["items"]) == 15
    assert "stockout_vulnerability_index" in data["items"][0]
    assert "replenishment_priority" in data["items"][0]


def test_api_inventory_risk_critical(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/inventory/risk/critical returns all 26 critical expedite SKUs.
    """
    response = populated_api_client.get("/api/v1/inventory/risk/critical?limit=100")
    assert response.status_code == 200
    data = response.json()

    assert data["total_count"] == 26
    assert data["returned_count"] == 26
    for item in data["items"]:
        assert item["replenishment_priority"] == "CRITICAL_EXPEDITE"
        assert item["is_low_stock"] is True
        assert item["total_units_sold"] > 0


def test_api_inventory_replenishment(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/inventory/replenishment returns all 202 SKUs needing reorder.
    """
    response = populated_api_client.get("/api/v1/inventory/replenishment?limit=250")
    assert response.status_code == 200
    data = response.json()

    assert data["total_count"] == 202
    assert data["returned_count"] == 202
    for item in data["items"]:
        assert item["required_replenishment_units"] > 0


# =========================================================================
# ML DEMAND MODEL ENDPOINTS
# =========================================================================

def test_api_ml_demand_status(api_client: TestClient):
    """
    Verifies GET /api/v1/ml/demand-model/status returns governance status and whitelist.
    """
    response = api_client.get("/api/v1/ml/demand-model/status")
    assert response.status_code == 200
    data = response.json()

    assert "EXPERIMENTAL DEMONSTRATION ONLY" in data["governance_status"].upper()
    assert data["dataset_samples"] == 750
    assert "sport_category" in data["features_whitelist"]["categorical"]
    assert "price" in data["features_whitelist"]["numerical"]


def test_api_ml_demand_evaluation(api_client: TestClient):
    """
    Verifies GET /api/v1/ml/demand-model/evaluation returns comparison to baseline.
    """
    response = api_client.get("/api/v1/ml/demand-model/evaluation")
    assert response.status_code == 200
    data = response.json()

    assert "governance_status" in data
    assert "Random_Forest" in [c["model_name"] for c in data["candidate_comparison"]]
    assert "Dummy_Baseline" in [c["model_name"] for c in data["candidate_comparison"]]
