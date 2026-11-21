"""
Unit and integration tests for Layer 2: Deterministic Inventory Risk & SCM Rules Engine.
Verifies low-stock conditions, replenishment requirements, Stockout Vulnerability Index (SVI),
Days of Inventory Supply (DOI), and Replenishment Priority Matrix.
"""
import pytest
from sqlalchemy.orm import Session

from backend.app.services.import_service import DataImportService
from ml.src.inventory_rules import (
    calculate_stockout_vulnerability_index,
    calculate_days_of_inventory_supply,
    calculate_replenishment_requirement,
    calculate_stock_gap,
    classify_replenishment_priority,
    evaluate_catalog_inventory_risk,
    get_inventory_risk_summary,
    get_filtered_inventory_risk_products,
)


@pytest.fixture(scope="function")
def populated_db(test_db_session: Session) -> Session:
    import_service = DataImportService()
    report = import_service.run_import(db=test_db_session, force_reimport=True)
    assert report.status == "SUCCESS"
    return test_db_session


def test_svi_mathematical_bounds_and_monotonicity():
    """
    Verifies that SVI is continuous and strictly bounded within [0.0, 1.0].
    Also verifies monotonicity: lower stock increases SVI.
    """
    # Boundary: stock 0 -> 1.0
    svi_zero_stock = calculate_stockout_vulnerability_index(current_stock=0, reorder_level=20)
    assert svi_zero_stock == 1.0

    # Boundary: high stock (>= 2 * reorder) -> 0.0
    svi_high_stock = calculate_stockout_vulnerability_index(current_stock=100, reorder_level=20)
    assert svi_high_stock == 0.0

    # Range bound test across synthetic sweeps
    for stock in [0, 5, 10, 20, 35, 50, 100, 200]:
        for reorder in [5, 15, 30, 50]:
            svi = calculate_stockout_vulnerability_index(stock, reorder)
            assert 0.0 <= svi <= 1.0, f"SVI out of bounds: {svi} for stock={stock}, reorder={reorder}"

    # Monotonicity test: lower stock -> higher SVI (holding reorder constant)
    svi_low = calculate_stockout_vulnerability_index(current_stock=10, reorder_level=20)
    svi_med = calculate_stockout_vulnerability_index(current_stock=20, reorder_level=20)
    svi_high = calculate_stockout_vulnerability_index(current_stock=35, reorder_level=20)
    assert svi_low > svi_med > svi_high


def test_doi_valid_vs_zero_demand_handling():
    """
    Verifies that DOI calculation returns None with ZERO_OBSERVED_DEMAND status
    when demand is 0, avoiding infinite values.
    """
    doi_zero, status_zero = calculate_days_of_inventory_supply(current_stock=50, daily_demand=0.0)
    assert doi_zero is None
    assert status_zero == "ZERO_OBSERVED_DEMAND"

    doi_valid, status_valid = calculate_days_of_inventory_supply(current_stock=50, daily_demand=0.5)
    assert doi_valid == 100.0
    assert status_valid == "VALID"


def test_replenishment_requirement_and_gap_formulas():
    """
    Verifies formula: max(0, 2 * reorder_level - current_stock)
    and stock_gap: max(0, reorder_level - current_stock).
    """
    # Stock below reorder: stock=10, reorder=20 -> gap=10, replenishment = 40 - 10 = 30
    assert calculate_stock_gap(10, 20) == 10
    assert calculate_replenishment_requirement(10, 20) == 30

    # Stock between reorder and 2*reorder: stock=25, reorder=20 -> gap=0, replenishment = 40 - 25 = 15
    assert calculate_stock_gap(25, 20) == 0
    assert calculate_replenishment_requirement(25, 20) == 15

    # Stock above 2*reorder: stock=50, reorder=20 -> gap=0, replenishment = max(0, 40 - 50) = 0
    assert calculate_stock_gap(50, 20) == 0
    assert calculate_replenishment_requirement(50, 20) == 0


def test_priority_matrix_classification_rules():
    """
    Verifies priority matrix mutually exclusive classifications.
    """
    # 1. Critical Expedite: stock < reorder/2 and daily_demand > 0
    p1 = classify_replenishment_priority(
        current_stock=10,
        reorder_level=30,
        daily_demand=0.5,
        doi_days=20.0,
    )
    assert p1 == "CRITICAL_EXPEDITE"

    # 2. Reorder Standard: stock < reorder and daily_demand == 0
    p2 = classify_replenishment_priority(
        current_stock=25,
        reorder_level=30,
        daily_demand=0.0,
        doi_days=None,
    )
    assert p2 == "REORDER_STANDARD"

    # 3. Overstocked: stock >= 2*reorder and doi > 180
    p3 = classify_replenishment_priority(
        current_stock=100,
        reorder_level=30,
        daily_demand=0.1,
        doi_days=250.0,
    )
    assert p3 == "OVERSTOCKED"

    # 4. Zero Demand Review: stock >= 2*reorder and zero demand
    p4 = classify_replenishment_priority(
        current_stock=100,
        reorder_level=30,
        daily_demand=0.0,
        doi_days=None,
    )
    assert p4 == "ZERO_DEMAND_REVIEW"

    # 5. Healthy: stock >= reorder, active demand, doi <= 180
    p5 = classify_replenishment_priority(
        current_stock=70,
        reorder_level=30,
        daily_demand=0.8,
        doi_days=87.5,
    )
    assert p5 == "HEALTHY"


def test_catalog_inventory_risk_evaluation(populated_db: Session):
    """
    Verifies catalog-wide inventory risk evaluation on the 750 SKUs.
    Checks exact counts:
    - 750 total items
    - 91 low-stock items
    - 202 reorder required items
    - 7,635 total replenishment units
    - Priority distribution totals 750
    """
    items = evaluate_catalog_inventory_risk(populated_db)
    assert len(items) == 750

    low_stock_items = [it for it in items if it["is_low_stock"]]
    assert len(low_stock_items) == 91

    reorder_items = [it for it in items if it["required_replenishment_units"] > 0]
    assert len(reorder_items) == 202

    total_replenishment_units = sum(it["required_replenishment_units"] for it in items)
    assert total_replenishment_units == 7635

    summary = get_inventory_risk_summary(populated_db)
    assert summary["total_skus"] == 750
    assert summary["low_stock_skus"] == 91
    assert summary["low_stock_percentage"] == 12.13
    assert summary["reorder_required_skus"] == 202
    assert summary["reorder_required_percentage"] == 26.93
    assert summary["total_required_replenishment_units"] == 7635

    p_dist = summary["replenishment_priority_distribution"]
    assert p_dist["CRITICAL_EXPEDITE"] == 26
    assert p_dist["REORDER_STANDARD"] == 65
    assert p_dist["OVERSTOCKED"] == 347
    assert p_dist["ZERO_DEMAND_REVIEW"] == 238
    assert p_dist["HEALTHY"] == 74
    assert sum(p_dist.values()) == 750


def test_get_filtered_inventory_risk_products(populated_db: Session):
    """
    Verifies filtering, sorting, and pagination of inventory risk products.
    """
    # Critical expedite filter
    crit = get_filtered_inventory_risk_products(populated_db, priority="CRITICAL_EXPEDITE")
    assert crit["total_count"] == 26
    for it in crit["items"]:
        assert it["replenishment_priority"] == "CRITICAL_EXPEDITE"
        assert it["is_low_stock"] is True
        assert it["total_units_sold"] > 0

    # Reorder required filter
    reorder = get_filtered_inventory_risk_products(populated_db, reorder_required=True)
    assert reorder["total_count"] == 202
    for it in reorder["items"]:
        assert it["required_replenishment_units"] > 0

    # Low stock filter
    low_stock = get_filtered_inventory_risk_products(populated_db, is_low_stock=True)
    assert low_stock["total_count"] == 91
