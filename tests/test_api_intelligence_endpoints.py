"""
Integration tests for the Unified Prediction & Intelligence Service API endpoints (Phase 3D):
- GET  /api/v1/intelligence/status
- GET  /api/v1/intelligence/overview
- POST /api/v1/intelligence/predict/shipping-delay
- POST /api/v1/intelligence/predict/demand-tier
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


def test_api_intelligence_status(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/intelligence/status returns 200 with complete component audits.
    """
    response = populated_api_client.get("/api/v1/intelligence/status")
    assert response.status_code == 200
    data = response.json()

    assert data["system_status"] == "HEALTHY"
    assert "demand_analytics_engine" in data["deterministic_engines"]
    assert "inventory_rules_engine" in data["deterministic_engines"]
    assert "shipping_delay_model" in data["experimental_models"]
    assert "demand_tier_classifier" in data["experimental_models"]

    # Verify deterministic engine flags
    assert data["deterministic_engines"]["demand_analytics_engine"]["is_experimental"] is False
    assert data["deterministic_engines"]["inventory_rules_engine"]["is_experimental"] is False

    # Verify experimental ML flags
    assert data["experimental_models"]["shipping_delay_model"]["is_experimental"] is True
    assert data["experimental_models"]["demand_tier_classifier"]["is_experimental"] is True


def test_api_intelligence_overview(populated_api_client: TestClient):
    """
    Verifies GET /api/v1/intelligence/overview returns 200 with aggregated demand,
    inventory, and ML governance policy.
    """
    response = populated_api_client.get("/api/v1/intelligence/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "SUCCESS"
    assert "demand_intelligence" in data
    assert "inventory_intelligence" in data
    assert "machine_learning_governance" in data

    # Demand check
    assert data["demand_intelligence"]["total_skus"] == 750
    assert data["demand_intelligence"]["observation_window"]["total_days"] == 243

    # Inventory check
    assert data["inventory_intelligence"]["total_skus"] == 750
    assert data["inventory_intelligence"]["low_stock_skus"] == 91
    assert data["inventory_intelligence"]["total_required_replenishment_units"] == 7635

    # Policy check
    assert "strictly governed by deterministic business rules" in data["machine_learning_governance"]["policy"]


def test_api_predict_shipping_delay_success(api_client: TestClient):
    """
    Verifies POST /api/v1/intelligence/predict/shipping-delay executes inference
    and returns compliant experimental prediction response.
    """
    payload = {
        "shipping_method": "Express",
        "delivery_location": "Bangalore",
        "sport_category": "Running",
        "brand": "Kalenji",
        "customer_profile": "Adult",
        "customer_segment": "Regular",
        "shipping_cost": 150.0,
        "order_amount": 2500.0,
        "quantity": 2,
        "unit_price": 1250.0,
        "discount_pct": 10.0,
        "planned_lead_time_days": 3,
        "order_month": 5,
        "order_day_of_week": 2,
        "decision_threshold": 0.50,
    }

    response = api_client.post("/api/v1/intelligence/predict/shipping-delay", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "SUCCESS"
    assert data["source"] == "EXPERIMENTAL_MACHINE_LEARNING"
    assert data["is_experimental"] is True
    assert "NOT FOR OPERATIONAL DECISION-MAKING" in data["warning"]
    assert data["model_name"] == "Logistic_Regression"
    assert isinstance(data["is_delayed"], bool)
    assert 0.0 <= data["delay_probability"] <= 1.0
    assert 0.0 <= data["on_time_probability"] <= 1.0
    assert data["risk_level"] in ["Low", "Moderate", "High"]
    assert len(data["operational_recommendation"]) > 0


def test_api_predict_shipping_delay_validation_error(api_client: TestClient):
    """
    Verifies POST /api/v1/intelligence/predict/shipping-delay rejects invalid inputs
    such as month > 12 or negative quantity with 422 Unprocessable Entity.
    """
    invalid_payload = {
        "shipping_method": "Express",
        "delivery_location": "Bangalore",
        "sport_category": "Running",
        "brand": "Kalenji",
        "customer_profile": "Adult",
        "customer_segment": "Regular",
        "shipping_cost": 150.0,
        "order_amount": 2500.0,
        "quantity": -1,  # Invalid: quantity must be >= 1
        "unit_price": 1250.0,
        "discount_pct": 10.0,
        "planned_lead_time_days": 3,
        "order_month": 13,  # Invalid: month must be 1-12
        "order_day_of_week": 2,
        "decision_threshold": 0.50,
    }

    response = api_client.post("/api/v1/intelligence/predict/shipping-delay", json=invalid_payload)
    assert response.status_code == 422


def test_api_predict_demand_tier_success(api_client: TestClient):
    """
    Verifies POST /api/v1/intelligence/predict/demand-tier executes inference
    and returns complete 4-tier probability distribution with governance warnings.
    """
    payload = {
        "sport_category": "Cycling",
        "brand": "Btwin",
        "price": 14999.0,
        "discount_pct": 10.0,
        "rating": 4.5,
    }

    response = api_client.post("/api/v1/intelligence/predict/demand-tier", json=payload)
    assert response.status_code == 200
    data = response.json()

    assert data["status"] == "SUCCESS"
    assert data["source"] == "EXPERIMENTAL_MACHINE_LEARNING"
    assert data["is_experimental"] is True
    assert "NOT FOR OPERATIONAL INVENTORY USE" in data["warning"]
    assert data["predicted_tier"] in ["Zero", "Low", "Moderate", "High"]
    assert data["predicted_tier_id"] in [0, 1, 2, 3]
    assert 0.0 <= data["confidence"] <= 1.0

    probs = data["tier_probabilities"]
    assert set(probs.keys()) == {"Zero", "Low", "Moderate", "High"}
    assert abs(sum(probs.values()) - 1.0) < 1e-3


def test_api_predict_demand_tier_validation_error(api_client: TestClient):
    """
    Verifies POST /api/v1/intelligence/predict/demand-tier rejects invalid rating (> 5.0)
    or negative price with 422 Unprocessable Entity.
    """
    invalid_payload = {
        "sport_category": "Cycling",
        "brand": "Btwin",
        "price": -500.0,  # Invalid: price must be > 0
        "discount_pct": 10.0,
        "rating": 5.5,    # Invalid: rating must be <= 5.0
    }

    response = api_client.post("/api/v1/intelligence/predict/demand-tier", json=invalid_payload)
    assert response.status_code == 422
