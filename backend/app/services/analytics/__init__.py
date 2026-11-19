from backend.app.services.analytics.overview_service import get_overview_kpis
from backend.app.services.analytics.sales_service import (
    get_monthly_sales,
    get_category_sales,
    get_top_products,
    get_payment_method_sales,
)
from backend.app.services.analytics.customer_service import (
    get_customer_segments,
    get_customer_cities,
    get_customer_profiles,
)
from backend.app.services.analytics.inventory_service import (
    get_inventory_overview,
    get_low_stock_products,
    get_category_inventory,
)
from backend.app.services.analytics.shipping_service import (
    get_shipping_overview,
    get_shipping_methods,
    get_shipping_delays,
)
from backend.app.services.analytics.returns_service import get_returns_analytics

__all__ = [
    "get_overview_kpis",
    "get_monthly_sales",
    "get_category_sales",
    "get_top_products",
    "get_payment_method_sales",
    "get_customer_segments",
    "get_customer_cities",
    "get_customer_profiles",
    "get_inventory_overview",
    "get_low_stock_products",
    "get_category_inventory",
    "get_shipping_overview",
    "get_shipping_methods",
    "get_shipping_delays",
    "get_returns_analytics",
]
