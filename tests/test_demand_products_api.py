"""
Unit and integration tests for enhanced GET /api/v1/demand/products API.
Verifies server-side search, composable filtering, safe whitelisted sorting,
dual pagination modes, and deterministic SCM field enrichment.
"""
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_demand_products_default_and_scm_fields():
    """Verify default retrieval returns 750 total items with deterministic SCM fields."""
    response = client.get("/api/v1/demand/products?limit=10")
    assert response.status_code == 200
    data = response.json()
    assert data["total_count"] == 750
    assert data["returned_count"] == 10
    assert len(data["items"]) == 10

    first = data["items"][0]
    # Verify core demand fields
    assert "product_id" in first
    assert "product_name" in first
    assert "total_gross_revenue" in first
    assert "total_orders" in first
    assert "total_units_sold" in first
    assert "demand_tier" in first
    assert "abc_classification" in first

    # Verify deterministic SCM fields
    assert "is_low_stock" in first
    assert isinstance(first["is_low_stock"], bool)
    assert "required_replenishment_units" in first
    assert isinstance(first["required_replenishment_units"], int)
    assert "stockout_vulnerability_index" in first
    assert isinstance(first["stockout_vulnerability_index"], float)
    assert "replenishment_priority" in first
    assert first["replenishment_priority"] in [
        "CRITICAL_EXPEDITE", "REORDER_STANDARD", "HEALTHY", "OVERSTOCKED", "ZERO_DEMAND_REVIEW"
    ]


def test_demand_products_search():
    """Verify text search by product name and SKU ID."""
    # Search by exact title substring
    res = client.get("/api/v1/demand/products?search=Inline%20Skates")
    assert res.status_code == 200
    data = res.json()
    assert data["total_count"] > 0
    for item in data["items"]:
        assert "inline skates" in item["product_name"].lower()

    # Search by numeric product_id
    res_id = client.get("/api/v1/demand/products?search=10417")
    assert res_id.status_code == 200
    data_id = res_id.json()
    assert data_id["total_count"] == 1
    assert data_id["items"][0]["product_id"] == 10417


def test_demand_products_composable_filters():
    """Verify composable filters: category, brand, demand_tier, abc_class, priority, low_stock."""
    # Filter by priority = CRITICAL_EXPEDITE (26 verified ground truth)
    res_crit = client.get("/api/v1/demand/products?priority=CRITICAL_EXPEDITE&limit=100")
    assert res_crit.status_code == 200
    assert res_crit.json()["total_count"] == 26
    for item in res_crit.json()["items"]:
        assert item["replenishment_priority"] == "CRITICAL_EXPEDITE"

    # Filter by low_stock = true (91 verified ground truth)
    res_low = client.get("/api/v1/demand/products?is_low_stock=true&limit=100")
    assert res_low.status_code == 200
    assert res_low.json()["total_count"] == 91

    # Filter by reorder_required = true (202 verified ground truth)
    res_reorder = client.get("/api/v1/demand/products?reorder_required=true&limit=300")
    assert res_reorder.status_code == 200
    assert res_reorder.json()["total_count"] == 202

    # Composed filters: Category = Running AND Brand = Kalenji
    res_composed = client.get("/api/v1/demand/products?category=Running&brand=Kalenji")
    assert res_composed.status_code == 200
    for item in res_composed.json()["items"]:
        assert item["sport_category"].lower() == "running"
        assert item["brand"].lower() == "kalenji"


def test_demand_products_sorting():
    """Verify safe whitelisted sorting across metrics in both asc and desc orders."""
    # Sort by stock ascending
    res_stock_asc = client.get("/api/v1/demand/products?sort_by=stock&sort_dir=asc&limit=5")
    assert res_stock_asc.status_code == 200
    stocks = [item["current_stock"] for item in res_stock_asc.json()["items"]]
    assert stocks == sorted(stocks)

    # Sort by price descending
    res_price_desc = client.get("/api/v1/demand/products?sort_by=price&sort_dir=desc&limit=5")
    assert res_price_desc.status_code == 200
    prices = [item["price"] for item in res_price_desc.json()["items"]]
    assert prices == sorted(prices, reverse=True)

    # Sort by orders descending (Inline Skates 10417 should be top with 7 orders)
    res_orders_desc = client.get("/api/v1/demand/products?sort_by=orders&sort_dir=desc&limit=1")
    assert res_orders_desc.status_code == 200
    assert res_orders_desc.json()["items"][0]["product_id"] == 10417
    assert res_orders_desc.json()["items"][0]["total_orders"] == 7


def test_demand_products_page_pagination():
    """Verify dual pagination mode: page & page_size calculates page, total_pages, and offset."""
    res = client.get("/api/v1/demand/products?page=2&page_size=20")
    assert res.status_code == 200
    data = res.json()
    assert data["page"] == 2
    assert data["page_size"] == 20
    assert data["offset"] == 20
    assert data["total_pages"] == 38  # ceil(750 / 20) = 38
    assert data["returned_count"] == 20


def test_demand_products_empty_results():
    """Verify non-matching search or filter combinations return empty list with total_count=0."""
    res = client.get("/api/v1/demand/products?search=xyznonexistentproductquery123")
    assert res.status_code == 200
    data = res.json()
    assert data["total_count"] == 0
    assert data["returned_count"] == 0
    assert data["items"] == []
