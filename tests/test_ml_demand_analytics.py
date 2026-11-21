"""
Unit and integration tests for Layer 1: Deterministic Demand Analytics Engine.
Verifies observation window, product demand dataframe, Pareto ABC classification,
category/brand benchmarks, and zero-demand analysis.
"""
import pytest
import pandas as pd
from sqlalchemy.orm import Session

from backend.app.services.import_service import DataImportService
from ml.src.demand_analytics import (
    get_observation_window,
    calculate_product_demand_dataframe,
    get_product_demand_list,
    calculate_category_demand_analytics,
    calculate_brand_demand_analytics,
    calculate_abc_analysis_summary,
    get_zero_demand_summary,
    get_demand_overview,
)


@pytest.fixture(scope="function")
def populated_db(test_db_session: Session) -> Session:
    import_service = DataImportService()
    report = import_service.run_import(db=test_db_session, force_reimport=True)
    assert report.status == "SUCCESS"
    return test_db_session


def test_observation_window_metrics(populated_db: Session):
    """
    Verifies the catalog-wide observation window is exactly 243 days (Jan 1, 2026 to Aug 31, 2026).
    """
    window = get_observation_window(populated_db)
    
    assert window["start_date"] == "2026-01-01"
    assert window["end_date"] == "2026-08-31"
    assert window["total_days"] == 243
    assert abs(window["total_months"] - (243 / 30.4375)) < 1e-4
    assert window["total_orders"] == 750
    assert window["total_units_sold"] == 2174
    assert window["total_gross_revenue"] == 14519959.0


def test_calculate_product_demand_dataframe_integrity(populated_db: Session):
    """
    Verifies that product demand dataframe returns all 750 SKUs with exact formulas,
    properly typed metrics, and consistent tier assignments.
    """
    df = calculate_product_demand_dataframe(populated_db)
    
    assert len(df) == 750
    assert df["product_id"].nunique() == 750
    
    # Check totals match database aggregates
    assert df["total_orders"].sum() == 750
    assert df["total_units_sold"].sum() == 2174
    assert df["total_gross_revenue"].sum() == 14519959.0
    
    # Check zero-demand counts
    zero_demand_skus = df[df["is_zero_demand"] == True]
    assert len(zero_demand_skus) == 265
    assert (zero_demand_skus["total_orders"] == 0).all()
    assert (zero_demand_skus["total_units_sold"] == 0).all()
    assert (zero_demand_skus["total_gross_revenue"] == 0.0).all()
    assert (zero_demand_skus["demand_tier"] == "Zero").all()
    
    # Check demand tiers
    tier_counts = df["demand_tier"].value_counts().to_dict()
    assert tier_counts["Zero"] == 265
    assert tier_counts["Low"] == 297       # 1 order
    assert tier_counts["Moderate"] == 132  # 2 orders
    assert tier_counts["High"] == 56       # >= 3 orders
    
    # Velocity sanity check
    assert (df["units_per_day"] >= 0.0).all()
    assert (df["orders_per_day"] >= 0.0).all()
    assert (df["units_per_month"] >= df["units_per_day"]).all()


def test_abc_pareto_revenue_classification(populated_db: Session):
    """
    Verifies the Pareto 80/15/5 revenue classification thresholds:
    Class A (~80%), Class B (~15%), Class C (~5%).
    """
    abc_summary = calculate_abc_analysis_summary(populated_db)
    
    assert abc_summary["total_skus"] == 750
    assert abc_summary["total_revenue"] == 14519959.0
    
    class_a = abc_summary["classes"]["A"]
    class_b = abc_summary["classes"]["B"]
    class_c = abc_summary["classes"]["C"]
    
    assert class_a["sku_count"] == 216
    assert abs(class_a["sku_percentage"] - 28.8) < 0.1
    assert abs(class_a["revenue_percentage"] - 80.13) < 0.1
    
    assert class_b["sku_count"] == 129
    assert abs(class_b["sku_percentage"] - 17.2) < 0.1
    assert abs(class_b["revenue_percentage"] - 14.87) < 0.1
    
    assert class_c["sku_count"] == 405
    assert abs(class_c["sku_percentage"] - 54.0) < 0.1
    assert abs(class_c["revenue_percentage"] - 5.0) < 0.1
    
    # Total SKUs check
    assert class_a["sku_count"] + class_b["sku_count"] + class_c["sku_count"] == 750


def test_category_demand_analytics(populated_db: Session):
    """
    Verifies category aggregation covers all 15 categories and sums match catalog totals.
    """
    categories = calculate_category_demand_analytics(populated_db)
    
    assert len(categories) == 15
    total_orders = sum(c["total_orders"] for c in categories)
    total_units = sum(c["total_units_sold"] for c in categories)
    total_revenue = sum(c["total_gross_revenue"] for c in categories)
    total_skus = sum(c["sku_count"] for c in categories)
    
    assert total_orders == 750
    assert total_units == 2174
    assert round(total_revenue, 2) == 14519959.0
    assert total_skus == 750


def test_brand_demand_analytics(populated_db: Session):
    """
    Verifies brand aggregation covers all 10 brands and sums match catalog totals.
    """
    brands = calculate_brand_demand_analytics(populated_db)
    
    assert len(brands) == 10
    total_orders = sum(b["total_orders"] for b in brands)
    total_units = sum(b["total_units_sold"] for b in brands)
    total_skus = sum(b["sku_count"] for b in brands)
    
    assert total_orders == 750
    assert total_units == 2174
    assert total_skus == 750


def test_zero_demand_summary(populated_db: Session):
    """
    Verifies zero-demand summary accurately calculates inventory exposure and SKU counts.
    """
    zero_summary = get_zero_demand_summary(populated_db)
    
    assert zero_summary["zero_demand_sku_count"] == 265
    assert zero_summary["zero_demand_percentage"] == 35.33
    assert zero_summary["total_inventory_units_held"] > 0
    assert zero_summary["total_retail_inventory_value_exposure"] > 0
    assert len(zero_summary["category_breakdown"]) > 0
    assert len(zero_summary["brand_breakdown"]) > 0


def test_get_product_demand_list_filtering(populated_db: Session):
    """
    Verifies pagination, sorting, and filtering in get_product_demand_list.
    """
    # Test pagination
    page1 = get_product_demand_list(populated_db, limit=20, offset=0)
    assert page1["total_count"] == 750
    assert page1["returned_count"] == 20
    assert page1["offset"] == 0
    assert len(page1["items"]) == 20
    
    # Test category filter
    cat_filter = get_product_demand_list(populated_db, category="Cycling", limit=100)
    assert cat_filter["total_count"] > 0
    for item in cat_filter["items"]:
        assert item["sport_category"] == "Cycling"
        
    # Test ABC class filter
    abc_filter = get_product_demand_list(populated_db, abc_class="A", limit=300)
    assert abc_filter["total_count"] == 216
    for item in abc_filter["items"]:
        assert item["abc_classification"] == "A"
        
    # Test demand tier filter
    tier_filter = get_product_demand_list(populated_db, demand_tier="High", limit=100)
    assert tier_filter["total_count"] == 56
    for item in tier_filter["items"]:
        assert item["demand_tier"] == "High"
