"""
Integration and regression tests for Phase 4.5 Inventory & SCM analytics endpoints.
Tests category stock, brand stock, valuation exposure, single-SKU dossiers, and data invariants.
"""
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_inventory_overview_metrics():
    """Verifies inventory KPI overview values and invariants."""
    res = client.get("/api/v1/analytics/inventory/overview")
    assert res.status_code == 200
    data = res.json()

    assert data["total_skus"] == 750
    assert data["total_stock_units"] == 93869
    assert data["low_stock_sku_count"] == 91
    assert data["immediate_stock_gap"] == 1633
    assert data["out_of_stock_count"] == 0
    assert data["reorder_required_count"] == 202
    assert data["total_reorder_units_needed"] == 7635
    assert data["stock_availability"]["healthy_stock_skus"] == 659
    assert data["stock_availability"]["low_stock_skus"] == 91
    assert data["stock_availability"]["out_of_stock_skus"] == 0


def test_inventory_category_distribution():
    """Verifies 15 categories, stock volumes, and retail value reconciliation."""
    res = client.get("/api/v1/analytics/inventory/category")
    assert res.status_code == 200
    data = res.json()

    assert len(data) == 15
    total_skus = sum(c["total_skus"] for c in data)
    total_stock = sum(c["total_stock"] for c in data)
    total_val = round(sum(c["total_retail_value"] for c in data), 2)
    total_low = sum(c["low_stock_skus"] for c in data)

    assert total_skus == 750
    assert total_stock == 93869
    assert total_val == 611330232.00
    assert total_low == 91

    for item in data:
        assert "category" in item
        assert item["total_stock"] > 0
        assert item["total_retail_value"] > 0
        assert item["stock_percentage"] > 0
        assert item["retail_value_percentage"] > 0


def test_inventory_brand_distribution():
    """Verifies 10 brands, stock volumes, and retail value reconciliation."""
    res = client.get("/api/v1/analytics/inventory/brands")
    assert res.status_code == 200
    data = res.json()

    assert len(data) == 10
    total_skus = sum(b["total_skus"] for b in data)
    total_stock = sum(b["total_stock"] for b in data)
    total_val = round(sum(b["total_retail_value"] for b in data), 2)
    total_low = sum(b["low_stock_skus"] for b in data)

    assert total_skus == 750
    assert total_stock == 93869
    assert total_val == 611330232.00
    assert total_low == 91

    for item in data:
        assert "brand" in item
        assert item["total_stock"] > 0
        assert item["total_retail_value"] > 0
        assert item["stock_percentage"] > 0
        assert item["retail_value_percentage"] > 0


def test_inventory_valuation_reconciliation():
    """Verifies retail valuation, 5 SCM priorities, and 3 ABC tiers."""
    res = client.get("/api/v1/analytics/inventory/valuation")
    assert res.status_code == 200
    data = res.json()

    assert data["total_catalog_stock"] == 93869
    assert data["total_retail_inventory_value"] == 611330232.00
    assert "disclaimer" in data

    # SCM Priority checks
    priorities = data["by_scm_priority"]
    assert len(priorities) == 5
    prio_map = {p["priority"]: p for p in priorities}
    assert prio_map["OVERSTOCKED"]["sku_count"] == 347
    assert prio_map["OVERSTOCKED"]["stock_units"] == 54602
    assert prio_map["ZERO_DEMAND_REVIEW"]["sku_count"] == 238
    assert prio_map["ZERO_DEMAND_REVIEW"]["stock_units"] == 32397
    assert prio_map["HEALTHY"]["sku_count"] == 74
    assert prio_map["HEALTHY"]["stock_units"] == 4682
    assert prio_map["REORDER_STANDARD"]["sku_count"] == 65
    assert prio_map["REORDER_STANDARD"]["stock_units"] == 1877
    assert prio_map["CRITICAL_EXPEDITE"]["sku_count"] == 26
    assert prio_map["CRITICAL_EXPEDITE"]["stock_units"] == 311

    total_prio_skus = sum(p["sku_count"] for p in priorities)
    total_prio_units = sum(p["stock_units"] for p in priorities)
    assert total_prio_skus == 750
    assert total_prio_units == 93869

    # ABC Tier checks
    abc_tiers = data["by_abc_tier"]
    assert len(abc_tiers) == 3
    abc_map = {a["abc_tier"]: a for a in abc_tiers}
    assert abc_map["A"]["sku_count"] == 216
    assert abc_map["A"]["stock_units"] == 25507
    assert abc_map["B"]["sku_count"] == 129
    assert abc_map["B"]["stock_units"] == 16663
    assert abc_map["C"]["sku_count"] == 405
    assert abc_map["C"]["stock_units"] == 51699

    total_abc_skus = sum(a["sku_count"] for a in abc_tiers)
    total_abc_units = sum(a["stock_units"] for a in abc_tiers)
    assert total_abc_skus == 750
    assert total_abc_units == 93869


def test_inventory_sku_detail_found():
    """Verifies single-SKU inventory dossier for valid product ID."""
    res = client.get("/api/v1/analytics/inventory/sku/10001")
    assert res.status_code == 200
    data = res.json()

    assert data["product_id"] == 10001
    assert data["product_name"] == "Badminton Racket"
    assert data["sport_category"] == "Badminton"
    assert data["current_stock"] == 194
    assert data["reorder_level"] == 16
    assert data["status_reason"] != ""
    assert data["retail_inventory_value"] == round(data["price"] * data["current_stock"], 2)


def test_inventory_sku_detail_not_found():
    """Verifies 404 error response for non-existent product ID."""
    res = client.get("/api/v1/analytics/inventory/sku/99999")
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()
