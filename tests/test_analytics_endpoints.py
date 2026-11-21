import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session
from backend.app.services.import_service import DataImportService


def test_analytics_overview_calculation_and_rates(api_client: TestClient, test_db_session: Session):
    """
    Verifies that GET /api/v1/analytics/overview returns exact database calculations
    and accurate rate percentages.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_orders"] == 750
    assert data["total_gross_sales"] == 14519959.0
    assert data["total_units_sold"] == 2174
    assert data["average_order_value"] == 19359.95
    assert data["total_customers"] == 750
    assert data["total_products"] == 750

    # Order statuses
    assert data["delivered_orders"] == 501
    assert data["cancelled_orders"] == 37
    assert data["returned_orders"] == 28
    assert data["processing_orders"] == 92
    assert data["shipped_orders"] == 92

    # Rates
    assert data["delivery_rate"] == 66.8
    assert data["return_rate"] == 3.73
    assert data["cancellation_rate"] == 4.93
    assert data["currency"] == "INR"


def test_analytics_overview_empty_db_handles_zero_division(api_client: TestClient):
    """
    Verifies that GET /api/v1/analytics/overview gracefully handles an empty database
    without raising ZeroDivisionError.
    """
    response = api_client.get("/api/v1/analytics/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_orders"] == 0
    assert data["total_gross_sales"] == 0.0
    assert data["total_units_sold"] == 0
    assert data["average_order_value"] == 0.0
    assert data["delivery_rate"] == 0.0
    assert data["return_rate"] == 0.0
    assert data["cancellation_rate"] == 0.0


def test_analytics_sales_monthly_aggregates(api_client: TestClient, test_db_session: Session):
    """
    Verifies monthly sales aggregation matches the 8 recorded months in the dataset.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/sales/monthly")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 8
    months = [item["month"] for item in data]
    assert months == [
        "2026-01", "2026-02", "2026-03", "2026-04",
        "2026-05", "2026-06", "2026-07", "2026-08"
    ]

    # Verify January exactly matches raw ledger: 89 orders, 259 qty, 1,600,144 sales
    jan = data[0]
    assert jan["orders"] == 89
    assert jan["quantity_sold"] == 259
    assert jan["gross_sales"] == 1600144.0

    # Total sum must equal 14,519,959.0
    assert sum(item["gross_sales"] for item in data) == 14519959.0
    assert sum(item["orders"] for item in data) == 750


def test_analytics_sales_category_and_percentage(api_client: TestClient, test_db_session: Session):
    """
    Verifies sport category sales ranking and percentage contribution calculations.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/sales/category")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 15
    top_cat = data[0]
    assert top_cat["category"] == "Yoga"
    assert top_cat["orders"] == 67
    assert top_cat["quantity_sold"] == 209
    assert top_cat["gross_sales"] == 1519802.0
    assert top_cat["percentage_contribution"] == 10.47

    # Total contribution percentage should sum to approximately 100%
    total_pct = sum(item["percentage_contribution"] for item in data)
    assert 99.9 <= total_pct <= 100.1


def test_analytics_sales_top_products_sorting_and_validation(api_client: TestClient, test_db_session: Session):
    """
    Verifies top product queries by revenue and quantity, including parameter validation.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    # Sort by revenue
    res_rev = api_client.get("/api/v1/analytics/sales/top-products?limit=5&sort_by=revenue")
    assert res_rev.status_code == 200
    data_rev = res_rev.json()
    assert len(data_rev) == 5
    assert data_rev[0]["product_id"] == 10417
    assert data_rev[0]["gross_revenue"] == 235296.0

    # Sort by quantity
    res_qty = api_client.get("/api/v1/analytics/sales/top-products?limit=5&sort_by=quantity")
    assert res_qty.status_code == 200
    data_qty = res_qty.json()
    assert len(data_qty) == 5
    assert data_qty[0]["quantity_sold"] >= data_qty[1]["quantity_sold"]

    # Sort by orders count
    res_ord = api_client.get("/api/v1/analytics/sales/top-products?limit=5&sort_by=orders")
    assert res_ord.status_code == 200
    data_ord = res_ord.json()
    assert len(data_ord) == 5
    assert data_ord[0]["orders_count"] >= data_ord[1]["orders_count"]
    # Verify product with top orders
    assert data_ord[0]["product_id"] == 10417
    assert data_ord[0]["orders_count"] == 7

    # Parameter validation: invalid sort_by
    res_invalid_sort = api_client.get("/api/v1/analytics/sales/top-products?sort_by=invalid")
    assert res_invalid_sort.status_code == 422

    # Parameter validation: invalid limit
    res_invalid_limit = api_client.get("/api/v1/analytics/sales/top-products?limit=0")
    assert res_invalid_limit.status_code == 422


def test_analytics_sales_payment_methods(api_client: TestClient, test_db_session: Session):
    """
    Verifies payment method revenue breakdown.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/sales/payment-methods")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 6
    methods = {item["payment_method"]: item for item in data}
    assert "Net Banking" in methods
    assert methods["Net Banking"]["orders"] == 133
    assert methods["Net Banking"]["gross_sales"] == 2743243.0
    assert sum(item["orders"] for item in data) == 750


def test_analytics_customers_segments(api_client: TestClient, test_db_session: Session):
    """
    Verifies customer segment aggregations.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/customers/segments")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 4
    seg_dict = {item["customer_segment"]: item for item in data}
    assert seg_dict["Regular"]["customer_count"] == 265
    assert seg_dict["New"]["customer_count"] == 188
    assert seg_dict["Occasional"]["customer_count"] == 155
    assert seg_dict["Premium"]["customer_count"] == 142
    assert sum(item["customer_count"] for item in data) == 750


def test_analytics_customers_cities(api_client: TestClient, test_db_session: Session):
    """
    Verifies city geographic distribution across 10 locations.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/customers/cities")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 10
    city_dict = {item["city"]: item for item in data}
    assert city_dict["Bengaluru"]["customer_count"] == 82
    assert city_dict["Bengaluru"]["gross_sales"] == 1693539.0
    assert sum(item["customer_count"] for item in data) == 750


def test_analytics_customers_profiles(api_client: TestClient, test_db_session: Session):
    """
    Verifies customer profile cohorts ('Mature', 'Adult', 'Young Adult').
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/customers/profiles")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 3
    prof_dict = {item["customer_profile"]: item for item in data}
    assert prof_dict["Mature"]["customer_count"] == 357
    assert prof_dict["Adult"]["customer_count"] == 267
    assert prof_dict["Young Adult"]["customer_count"] == 126
    assert sum(item["percentage"] for item in data) == 100.0


def test_analytics_inventory_overview(api_client: TestClient, test_db_session: Session):
    """
    Verifies inventory totals, low-stock alerts, and replenishment requirements.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/inventory/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_skus"] == 750
    assert data["total_stock_units"] == 93869
    assert data["low_stock_sku_count"] == 91
    assert data["out_of_stock_count"] == 0
    assert data["reorder_required_count"] == 202
    assert data["total_reorder_units_needed"] == 7635
    assert data["stock_availability"]["healthy_stock_skus"] == 659
    assert data["stock_availability"]["healthy_stock_percentage"] == 87.87


def test_analytics_inventory_low_stock(api_client: TestClient, test_db_session: Session):
    """
    Verifies prioritized low-stock SKU queue.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/inventory/low-stock?limit=10")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 10
    for item in data:
        assert item["current_stock"] <= item["reorder_level"]
        assert item["low_stock_status"] == "ALERT"


def test_analytics_inventory_category(api_client: TestClient, test_db_session: Session):
    """
    Verifies inventory metrics grouped by sport category.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/inventory/category")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 15
    assert sum(item["total_skus"] for item in data) == 750
    assert sum(item["total_stock"] for item in data) == 93869


def test_analytics_shipping_overview_excludes_non_delivered(api_client: TestClient, test_db_session: Session):
    """
    Verifies that shipping SLA calculations strictly evaluate completed ('Delivered') orders,
    excluding Processing, Shipped, Cancelled, and Returned from the delivery rate denominator.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/shipping/overview")
    assert response.status_code == 200
    data = response.json()

    assert data["total_shipments"] == 750
    assert data["delivered_shipments"] == 501
    assert data["on_time_shipments"] == 182
    assert data["delayed_shipments"] == 319
    assert data["average_delivery_delay"] == 1.38
    assert data["maximum_delivery_delay"] == 5

    # 182 / 501 * 100 = 36.33%
    assert data["delivery_performance_percentage"] == 36.33


def test_analytics_shipping_methods(api_client: TestClient, test_db_session: Session):
    """
    Verifies shipping method transit metrics and cost.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/shipping/methods")
    assert response.status_code == 200
    data = response.json()

    assert len(data) == 3
    method_dict = {item["shipping_method"]: item for item in data}
    assert method_dict["Standard"]["shipment_count"] == 491
    assert method_dict["Express"]["shipment_count"] == 206
    assert method_dict["Same Day"]["shipment_count"] == 53
    assert sum(item["shipment_count"] for item in data) == 750


def test_analytics_shipping_delays_distribution(api_client: TestClient, test_db_session: Session):
    """
    Verifies delay frequency distribution for completed deliveries.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/shipping/delays")
    assert response.status_code == 200
    data = response.json()

    assert data["average_delay"] == 1.38
    assert data["median_delay"] == 1.0
    assert data["max_delay"] == 5
    assert data["min_delay"] == 0

    dist = {item["delay_days"]: item["count"] for item in data["delay_distribution"]}
    assert dist[0] == 182
    assert sum(item["count"] for item in data["delay_distribution"]) == 501

    assert data["risk_distribution"]["High Risk"] == 194
    assert data["risk_distribution"]["Medium Risk"] == 282
    assert data["risk_distribution"]["On Time"] == 274


def test_analytics_returns_metrics(api_client: TestClient, test_db_session: Session):
    """
    Verifies return rates and category distribution for the 28 returned orders.
    """
    import_service = DataImportService()
    import_service.run_import(db=test_db_session, force_reimport=True)

    response = api_client.get("/api/v1/analytics/returns")
    assert response.status_code == 200
    data = response.json()

    # Also test the /returns/metrics alias endpoint
    metrics_response = api_client.get("/api/v1/analytics/returns/metrics")
    assert metrics_response.status_code == 200
    assert metrics_response.json() == data

    assert data["returned_orders_count"] == 28
    assert data["return_percentage"] == 3.73
    assert data["gross_sales_returned"] == 630493.0
    assert len(data["category_breakdown"]) > 0
    assert len(data["product_breakdown"]) > 0

    # Running has highest return volume
    top_ret_cat = data["category_breakdown"][0]
    assert top_ret_cat["category"] == "Running"
    assert top_ret_cat["returned_orders"] == 4
    assert top_ret_cat["returned_sales"] == 142001.0
