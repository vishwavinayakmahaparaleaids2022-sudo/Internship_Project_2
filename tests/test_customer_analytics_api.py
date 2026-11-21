import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

client = TestClient(app)


def test_customer_overview_kpis():
    """
    Verifies that GET /api/v1/analytics/customers/overview returns exact ground truth KPIs.
    """
    response = client.get("/api/v1/analytics/customers/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_customers"] == 750
    assert data["total_spend"] == 14519959.0
    assert data["average_spend"] == 19359.95
    assert data["max_spend"] == 70405.0
    assert data["average_basket_quantity"] == 2.9
    assert data["top_city"] == "Bengaluru"
    assert data["top_city_customer_count"] == 82
    assert data["top_city_revenue"] == 1693539.0
    assert data["dominant_profile"] == "Mature"
    assert data["dominant_profile_percentage"] == 47.6


def test_customer_value_tiers():
    """
    Verifies that GET /api/v1/analytics/customers/value-tiers returns the 3 empirical spend tiers.
    VIP (top 20%): 150 customers, 47.9% spend
    Mid-Tier (next 50%): 375 customers, 45.34% spend
    Core (lower 30%): 225 customers, 6.76% spend
    """
    response = client.get("/api/v1/analytics/customers/value-tiers")
    assert response.status_code == 200
    data = response.json()

    assert data["total_customers"] == 750
    assert data["total_revenue"] == 14519959.0
    assert len(data["tiers"]) == 3

    tier_map = {t["tier_id"]: t for t in data["tiers"]}
    assert "vip" in tier_map
    assert "mid" in tier_map
    assert "core" in tier_map

    vip = tier_map["vip"]
    assert vip["customer_count"] == 150
    assert vip["customer_percentage"] == 20.0
    assert vip["revenue_percentage"] == 47.9

    mid = tier_map["mid"]
    assert mid["customer_count"] == 375
    assert mid["customer_percentage"] == 50.0
    assert mid["revenue_percentage"] == 45.34

    core = tier_map["core"]
    assert core["customer_count"] == 225
    assert core["customer_percentage"] == 30.0
    assert core["revenue_percentage"] == 6.76

    # Sum of counts must equal 750
    assert sum(t["customer_count"] for t in data["tiers"]) == 750
    # Sum of revenue must equal total
    assert sum(t["total_revenue"] for t in data["tiers"]) == 14519959.0


def test_customer_recency_cohorts():
    """
    Verifies that GET /api/v1/analytics/customers/recency returns 4 bimonthly cohorts
    anchored to 2026-08-31.
    """
    response = client.get("/api/v1/analytics/customers/recency")
    assert response.status_code == 200
    data = response.json()

    assert data["reference_date"] == "2026-08-31"
    assert data["total_customers"] == 750
    assert len(data["cohorts"]) == 4

    cohort_map = {c["cohort_id"]: c for c in data["cohorts"]}
    assert cohort_map["active"]["customer_count"] == 194
    assert cohort_map["moderate"]["customer_count"] == 184
    assert cohort_map["cooling_off"]["customer_count"] == 190
    assert cohort_map["dormant"]["customer_count"] == 182

    total_cohort_cust = sum(c["customer_count"] for c in data["cohorts"])
    assert total_cohort_cust == 750


def test_customer_sport_affinities():
    """
    Verifies that GET /api/v1/analytics/customers/sport-affinities returns top 15 sports categories.
    """
    response = client.get("/api/v1/analytics/customers/sport-affinities")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 15
    # Verify ranked descending by customer_count
    counts = [item["customer_count"] for item in data]
    assert counts == sorted(counts, reverse=True)
    assert sum(counts) == 750

    top_cat = data[0]
    assert "sport_category" in top_cat
    assert top_cat["customer_count"] > 0
    assert top_cat["total_units"] > 0
    assert top_cat["total_revenue"] > 0


def test_customer_catalog_segments():
    """
    Verifies that GET /api/v1/analytics/customers/segments returns the 4 customer segments.
    """
    response = client.get("/api/v1/analytics/customers/segments")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 4
    seg_map = {item["customer_segment"]: item["customer_count"] for item in data}
    assert seg_map["Regular"] == 265
    assert seg_map["New"] == 188
    assert seg_map["Occasional"] == 155
    assert seg_map["Premium"] == 142
    assert sum(seg_map.values()) == 750


def test_customer_cities():
    """
    Verifies that GET /api/v1/analytics/customers/cities returns top cities.
    """
    response = client.get("/api/v1/analytics/customers/cities")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 10
    assert data[0]["city"] == "Bengaluru"
    assert data[0]["customer_count"] == 82
    assert sum(item["customer_count"] for item in data) == 750


def test_customer_profiles():
    """
    Verifies that GET /api/v1/analytics/customers/profiles returns the 3 demographic profiles.
    """
    response = client.get("/api/v1/analytics/customers/profiles")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 3
    prof_map = {item["customer_profile"]: item["customer_count"] for item in data}
    assert prof_map["Mature"] == 357
    assert prof_map["Adult"] == 267
    assert prof_map["Young Adult"] == 126
    assert sum(prof_map.values()) == 750


def test_customer_list_pagination_and_sorting():
    """
    Verifies that GET /api/v1/analytics/customers/list supports pagination and sorting.
    """
    # Default page 1, size 20, sorted by spend desc
    response = client.get("/api/v1/analytics/customers/list?page=1&page_size=20")
    assert response.status_code == 200
    data = response.json()

    assert data["total_count"] == 750
    assert data["page"] == 1
    assert data["page_size"] == 20
    assert data["total_pages"] == 38
    assert len(data["items"]) == 20

    # Ensure items are ordered by spend desc
    spends = [item["order_amount"] for item in data["items"]]
    assert spends == sorted(spends, reverse=True)
    assert data["items"][0]["order_amount"] == 70405.0

    # Test sorting by customer_id asc
    resp_id = client.get("/api/v1/analytics/customers/list?page=1&page_size=10&sort_by=customer_id&sort_dir=asc")
    assert resp_id.status_code == 200
    cust_ids = [item["customer_id"] for item in resp_id.json()["items"]]
    assert cust_ids == sorted(cust_ids)
    assert cust_ids[0] == 20001


def test_customer_list_filters():
    """
    Verifies that GET /api/v1/analytics/customers/list supports filtering.
    """
    # Filter by value_tier=VIP
    resp_vip = client.get("/api/v1/analytics/customers/list?value_tier=VIP&page_size=100")
    assert resp_vip.status_code == 200
    data_vip = resp_vip.json()
    assert data_vip["total_count"] == 150
    assert all("VIP" in item["value_tier"] for item in data_vip["items"])

    # Filter by city=Mumbai
    resp_mumbai = client.get("/api/v1/analytics/customers/list?city=Mumbai")
    assert resp_mumbai.status_code == 200
    data_mumbai = resp_mumbai.json()
    assert data_mumbai["total_count"] == 76
    assert all(item["city"] == "Mumbai" for item in data_mumbai["items"])

    # Filter by segment=Premium
    resp_prem = client.get("/api/v1/analytics/customers/list?segment=Premium")
    assert resp_prem.status_code == 200
    assert resp_prem.json()["total_count"] == 142

    # Filter by profile=Mature
    resp_mature = client.get("/api/v1/analytics/customers/list?profile=Mature")
    assert resp_mature.status_code == 200
    assert resp_mature.json()["total_count"] == 357

    # Search by customer id
    resp_search_id = client.get("/api/v1/analytics/customers/list?search=20001")
    assert resp_search_id.status_code == 200
    assert resp_search_id.json()["total_count"] == 1
    assert resp_search_id.json()["items"][0]["customer_id"] == 20001


def test_customer_detail_endpoint():
    """
    Verifies that GET /api/v1/analytics/customers/{customer_id} returns complete customer dossier.
    """
    # Customer 20001
    response = client.get("/api/v1/analytics/customers/20001")
    assert response.status_code == 200
    data = response.json()

    assert data["customer_id"] == 20001
    assert data["customer_name"] == "Customer 20001"
    assert data["city"] is not None
    assert data["customer_segment"] is not None
    assert data["customer_profile"] is not None
    assert "Shopper" in data["value_tier"] or "VIP" in data["value_tier"]
    assert data["days_since_order"] >= 0
    assert data["recency_cohort"] is not None
    assert data["product"] is not None
    assert data["product"]["product_name"] is not None


def test_customer_detail_not_found():
    """
    Verifies that GET /api/v1/analytics/customers/999999 returns 404.
    """
    response = client.get("/api/v1/analytics/customers/999999")
    assert response.status_code == 404
    assert "not found" in response.json()["detail"].lower()
