"""
Unit and integration tests for the Unified Prediction & Intelligence Service Layer (Phase 3D).
Verifies service orchestration, component status auditing, executive overview aggregation,
real-time ML inference, governance disclaimers, and strict isolation of deterministic rules.
"""
from pathlib import Path
import pytest
from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.schemas.intelligence import (
    DemandTierPredictionRequest,
    ShippingDelayPredictionRequest,
)
from backend.app.services.import_service import DataImportService
from backend.app.services.intelligence_service import IntelligenceService, intelligence_service


@pytest.fixture(scope="function")
def populated_db(test_db_session: Session) -> Session:
    import_service = DataImportService()
    report = import_service.run_import(db=test_db_session, force_reimport=True)
    assert report.status == "SUCCESS"
    return test_db_session


def test_intelligence_service_initialization():
    """
    Verifies that the IntelligenceService initializes cleanly and lazily loads
    both the ShippingDelayPredictor and DemandTierClassifier.
    """
    svc = IntelligenceService()
    
    # Models are initially unloaded
    assert svc._shipping_predictor is None
    assert svc._demand_classifier is None

    # Lazy loading accessors successfully instantiate the models
    ship_model = svc.get_shipping_predictor()
    dem_model = svc.get_demand_classifier()

    assert ship_model is not None
    assert dem_model is not None


def test_system_status_audit(populated_db: Session):
    """
    Verifies that get_system_status audits both deterministic engines and experimental
    ML models, reporting HEALTHY status and accurate component metadata.
    """
    svc = IntelligenceService()
    status_res = svc.get_system_status(db_source=populated_db)

    assert status_res.system_status == "HEALTHY"
    assert "demand_analytics_engine" in status_res.deterministic_engines
    assert "inventory_rules_engine" in status_res.deterministic_engines
    assert "shipping_delay_model" in status_res.experimental_models
    assert "demand_tier_classifier" in status_res.experimental_models

    # Verify deterministic engine properties
    dem_engine = status_res.deterministic_engines["demand_analytics_engine"]
    assert dem_engine.status == "OPERATIONAL"
    assert dem_engine.component_type == "DETERMINISTIC_ENGINE"
    assert dem_engine.is_experimental is False
    assert dem_engine.governance_warning is None
    assert dem_engine.details["window_days"] == 243
    assert dem_engine.details["total_orders"] == 750

    inv_engine = status_res.deterministic_engines["inventory_rules_engine"]
    assert inv_engine.status == "OPERATIONAL"
    assert inv_engine.component_type == "DETERMINISTIC_ENGINE"
    assert inv_engine.is_experimental is False
    assert inv_engine.details["total_skus"] == 750
    assert inv_engine.details["total_replenishment_units"] == 7635

    # Verify experimental ML model properties
    ship_model = status_res.experimental_models["shipping_delay_model"]
    assert ship_model.status == "EXPERIMENTAL"
    assert ship_model.component_type == "EXPERIMENTAL_MACHINE_LEARNING"
    assert ship_model.is_experimental is True
    assert "NOT FOR OPERATIONAL DECISION-MAKING" in ship_model.governance_warning

    dem_model = status_res.experimental_models["demand_tier_classifier"]
    assert dem_model.status == "EXPERIMENTAL"
    assert dem_model.component_type == "EXPERIMENTAL_MACHINE_LEARNING"
    assert dem_model.is_experimental is True
    assert "NOT FOR OPERATIONAL INVENTORY USE" in dem_model.governance_warning


def test_unified_intelligence_overview(populated_db: Session):
    """
    Verifies that get_intelligence_overview provides a comprehensive dashboard
    snapshot uniting demand analytics, inventory risk, and ML governance policies.
    """
    svc = IntelligenceService()
    overview = svc.get_intelligence_overview(db_source=populated_db)

    assert overview.status == "SUCCESS"
    assert "demand_intelligence" in overview.model_dump()
    assert "inventory_intelligence" in overview.model_dump()
    assert "machine_learning_governance" in overview.model_dump()

    # Demand metrics verification
    demand_data = overview.demand_intelligence
    assert demand_data["total_skus"] == 750
    assert demand_data["observation_window"]["total_days"] == 243
    assert demand_data["abc_class_distribution"]["A_skus"] == 216
    assert demand_data["zero_demand_metrics"]["sku_count"] == 265

    # Inventory metrics verification
    inv_data = overview.inventory_intelligence
    assert inv_data["total_skus"] == 750
    assert inv_data["low_stock_skus"] == 91
    assert inv_data["reorder_required_skus"] == 202
    assert inv_data["total_required_replenishment_units"] == 7635

    # Machine learning governance verification
    gov_data = overview.machine_learning_governance
    assert "policy" in gov_data
    assert "strictly governed by deterministic business rules" in gov_data["policy"]
    assert gov_data["shipping_delay_model"]["status"] == "EXPERIMENTAL"
    assert gov_data["demand_tier_classifier"]["status"] == "EXPERIMENTAL"


def test_predict_shipping_delay_execution():
    """
    Verifies real-time shipping delay inference with valid order-time features,
    correct probability normalization, risk classification, and governance warnings.
    """
    svc = IntelligenceService()
    req = ShippingDelayPredictionRequest(
        shipping_method="Standard",
        delivery_location="Bangalore",
        sport_category="Running",
        brand="Kalenji",
        customer_profile="Adult",
        customer_segment="Regular",
        shipping_cost=150.0,
        order_amount=2499.0,
        quantity=2,
        unit_price=1249.5,
        discount_pct=10.0,
        planned_lead_time_days=4,
        order_month=6,
        order_day_of_week=3,
        decision_threshold=0.50,
    )

    resp = svc.predict_shipping_delay(req)

    assert resp.status == "SUCCESS"
    assert resp.source == "EXPERIMENTAL_MACHINE_LEARNING"
    assert resp.is_experimental is True
    assert "NOT FOR OPERATIONAL DECISION-MAKING" in resp.warning
    assert resp.model_name == "Logistic_Regression"
    assert isinstance(resp.is_delayed, bool)
    assert 0.0 <= resp.delay_probability <= 1.0
    assert 0.0 <= resp.on_time_probability <= 1.0
    assert abs((resp.delay_probability + resp.on_time_probability) - 1.0) < 1e-3
    assert resp.risk_level in ["Low", "Moderate", "High"]
    assert len(resp.operational_recommendation) > 0
    assert resp.decision_threshold == 0.50
    assert resp.features_used["shipping_method"] == "Standard"


def test_predict_shipping_delay_custom_threshold():
    """
    Verifies that adjusting the decision threshold changes the binary classification output
    without altering the underlying continuous probability.
    """
    svc = IntelligenceService()
    base_data = {
        "shipping_method": "Express",
        "delivery_location": "Delhi",
        "sport_category": "Fitness",
        "brand": "Domyos",
        "customer_profile": "Adult",
        "customer_segment": "Regular",
        "shipping_cost": 250.0,
        "order_amount": 3200.0,
        "quantity": 1,
        "unit_price": 3200.0,
        "discount_pct": 5.0,
        "planned_lead_time_days": 2,
        "order_month": 4,
        "order_day_of_week": 1,
    }

    # Low threshold (0.20) -> should predict delayed
    req_low = ShippingDelayPredictionRequest(**base_data, decision_threshold=0.20)
    resp_low = svc.predict_shipping_delay(req_low)

    # High threshold (0.90) -> should predict on-time (is_delayed=False)
    req_high = ShippingDelayPredictionRequest(**base_data, decision_threshold=0.90)
    resp_high = svc.predict_shipping_delay(req_high)

    assert resp_low.delay_probability == resp_high.delay_probability
    assert resp_low.is_delayed is True
    assert resp_high.is_delayed is False


def test_predict_demand_tier_execution():
    """
    Verifies real-time demand tier classification, returning predicted class,
    confidence score, complete 4-tier probability distribution, and governance warnings.
    """
    svc = IntelligenceService()
    req = DemandTierPredictionRequest(
        sport_category="Running",
        brand="Kalenji",
        price=1899.0,
        discount_pct=15.0,
        rating=4.3,
    )

    resp = svc.predict_demand_tier(req)

    assert resp.status == "SUCCESS"
    assert resp.source == "EXPERIMENTAL_MACHINE_LEARNING"
    assert resp.is_experimental is True
    assert "NOT FOR OPERATIONAL INVENTORY USE" in resp.warning
    assert "Random Forest" in resp.model_name
    assert resp.predicted_tier in ["Zero", "Low", "Moderate", "High"]
    assert resp.predicted_tier_id in [0, 1, 2, 3]
    assert 0.0 <= resp.confidence <= 1.0

    # Probabilities across all 4 tiers sum to ~1.0
    tier_probs = resp.tier_probabilities
    assert set(tier_probs.keys()) == {"Zero", "Low", "Moderate", "High"}
    assert abs(sum(tier_probs.values()) - 1.0) < 1e-3


def test_missing_model_graceful_handling(monkeypatch):
    """
    Verifies that if a model artifact is missing or corrupted, the service
    raises HTTPException 503 instead of failing silently or producing fake predictions.
    """
    svc = IntelligenceService()
    # Force predictor to None
    monkeypatch.setattr(svc, "get_shipping_predictor", lambda: None)
    monkeypatch.setattr(svc, "get_demand_classifier", lambda: None)

    ship_req = ShippingDelayPredictionRequest(
        shipping_method="Standard",
        delivery_location="Mumbai",
        sport_category="Cycling",
        brand="Btwin",
        customer_profile="Mature",
        customer_segment="Regular",
        shipping_cost=100.0,
        order_amount=5000.0,
        quantity=1,
        unit_price=5000.0,
        discount_pct=0.0,
        planned_lead_time_days=5,
        order_month=3,
        order_day_of_week=4,
    )
    with pytest.raises(HTTPException) as exc_info_ship:
        svc.predict_shipping_delay(ship_req)
    assert exc_info_ship.value.status_code == 503
    assert "unavailable" in exc_info_ship.value.detail.lower()

    dem_req = DemandTierPredictionRequest(
        sport_category="Cycling",
        brand="Btwin",
        price=12000.0,
        discount_pct=10.0,
        rating=4.5,
    )
    with pytest.raises(HTTPException) as exc_info_dem:
        svc.predict_demand_tier(dem_req)
    assert exc_info_dem.value.status_code == 503
    assert "unavailable" in exc_info_dem.value.detail.lower()


def test_strict_isolation_ml_does_not_mutate_deterministic_rules(populated_db: Session):
    """
    CRITICAL ARCHITECTURAL VERIFICATION:
    Verifies that running ML predictions has ZERO side-effects on deterministic inventory rules.
    Replenishment requirements must remain exactly 7,635 units across 202 SKUs.
    """
    from ml.src.inventory_rules import get_inventory_risk_summary

    # Baseline before ML inference
    baseline_summary = get_inventory_risk_summary(populated_db)
    assert baseline_summary["total_required_replenishment_units"] == 7635
    assert baseline_summary["reorder_required_skus"] == 202

    # Execute batch of ML predictions
    svc = IntelligenceService()
    for _ in range(5):
        svc.predict_demand_tier(
            DemandTierPredictionRequest(
                sport_category="Running",
                brand="Kalenji",
                price=999.0,
                discount_pct=0.0,
                rating=4.0,
            )
        )

    # Post-inference re-verification
    post_summary = get_inventory_risk_summary(populated_db)
    assert post_summary["total_required_replenishment_units"] == 7635
    assert post_summary["reorder_required_skus"] == 202
    assert post_summary["low_stock_skus"] == 91
    assert post_summary["replenishment_priority_distribution"] == baseline_summary["replenishment_priority_distribution"]
