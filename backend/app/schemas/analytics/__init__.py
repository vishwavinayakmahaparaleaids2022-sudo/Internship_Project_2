from backend.app.schemas.analytics.overview import OverviewKPIsResponse
from backend.app.schemas.analytics.sales import (
    MonthlySalesItem,
    CategorySalesItem,
    TopProductItem,
    PaymentMethodSalesItem,
)
from backend.app.schemas.analytics.customers import (
    CustomerSegmentItem,
    CustomerCityItem,
    CustomerProfileItem,
)
from backend.app.schemas.analytics.inventory import (
    InventoryOverviewResponse,
    StockAvailabilitySummary,
    LowStockItem,
    CategoryInventoryItem,
)
from backend.app.schemas.analytics.shipping import (
    ShippingOverviewResponse,
    ShippingMethodItem,
    DelayDistributionItem,
    ShippingDelayStatsResponse,
)
from backend.app.schemas.analytics.returns import (
    ReturnsAnalyticsResponse,
    ReturnCategoryBreakdown,
    ReturnProductBreakdown,
)

__all__ = [
    "OverviewKPIsResponse",
    "MonthlySalesItem",
    "CategorySalesItem",
    "TopProductItem",
    "PaymentMethodSalesItem",
    "CustomerSegmentItem",
    "CustomerCityItem",
    "CustomerProfileItem",
    "InventoryOverviewResponse",
    "StockAvailabilitySummary",
    "LowStockItem",
    "CategoryInventoryItem",
    "ShippingOverviewResponse",
    "ShippingMethodItem",
    "DelayDistributionItem",
    "ShippingDelayStatsResponse",
    "ReturnsAnalyticsResponse",
    "ReturnCategoryBreakdown",
    "ReturnProductBreakdown",
]
