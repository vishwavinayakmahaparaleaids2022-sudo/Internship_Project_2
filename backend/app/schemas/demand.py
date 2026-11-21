"""
Pydantic response schemas for Demand Analytics Engine (Layer 1).
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class ObservationWindowSchema(BaseModel):
    start_date: str = Field(..., description="First observed order date in ISO format")
    end_date: str = Field(..., description="Last observed order date in ISO format")
    total_days: int = Field(..., description="Total active sales calendar days (inclusive)")
    total_months: float = Field(..., description="Total calendar months (total_days / 30.4375)")
    total_orders: int = Field(..., description="Total customer orders across catalog")
    total_units_sold: int = Field(..., description="Total item units sold")
    total_gross_revenue: float = Field(..., description="Total gross sales revenue in INR")


class DemandVelocitySchema(BaseModel):
    units_per_day: float = Field(..., description="Average daily units sold")
    units_per_month: float = Field(..., description="Average monthly units sold (units_day * 30.4375)")
    orders_per_day: float = Field(..., description="Average daily customer orders")
    orders_per_month: float = Field(..., description="Average monthly customer orders (orders_day * 30.4375)")


class ProductDemandItemSchema(BaseModel):
    product_id: int
    product_name: str
    sport_category: str
    brand: str
    price: float
    discount_pct: float
    rating: float
    catalog_stock: int
    reorder_level: int
    current_stock: int
    total_orders: int
    total_units_sold: int
    total_gross_revenue: float
    average_selling_price: float
    first_observed_order_date: Optional[str] = None
    last_observed_order_date: Optional[str] = None
    units_per_day: float
    units_per_month: float
    orders_per_day: float
    orders_per_month: float
    is_zero_demand: bool
    demand_tier: str
    revenue_contribution_pct: float
    cumulative_revenue_pct: float
    abc_classification: str
    # SCM deterministic inventory fields
    is_low_stock: bool = False
    stock_gap: int = 0
    required_replenishment_units: int = 0
    stockout_vulnerability_index: float = 0.0
    days_of_inventory_supply: Optional[float] = None
    doi_status: str = "ZERO_OBSERVED_DEMAND"
    replenishment_priority: str = "HEALTHY"


class ProductDemandListResponse(BaseModel):
    total_count: int
    returned_count: int
    offset: int
    limit: Optional[int]
    page: Optional[int] = None
    page_size: Optional[int] = None
    total_pages: Optional[int] = None
    items: List[ProductDemandItemSchema]


class CategoryDemandItemSchema(BaseModel):
    sport_category: str
    sku_count: int
    zero_demand_sku_count: int
    zero_demand_pct: float
    total_orders: int
    total_units_sold: int
    total_gross_revenue: float
    average_catalog_price: float
    revenue_contribution_pct: float
    demand_velocity: DemandVelocitySchema


class BrandDemandItemSchema(BaseModel):
    brand: str
    sku_count: int
    zero_demand_sku_count: int
    zero_demand_pct: float
    total_orders: int
    total_units_sold: int
    total_gross_revenue: float
    average_catalog_price: float
    revenue_contribution_pct: float
    demand_velocity: DemandVelocitySchema


class ABCClassSummarySchema(BaseModel):
    class_: str = Field(..., alias="class")
    sku_count: int
    sku_percentage: float
    total_revenue: float
    revenue_percentage: float
    total_units_sold: int
    target_threshold_description: str

    model_config = ConfigDict(populate_by_name=True)


class ABCAnalysisResponse(BaseModel):
    total_skus: int
    total_revenue: float
    classes: Dict[str, ABCClassSummarySchema]


class ZeroDemandResponse(BaseModel):
    zero_demand_sku_count: int
    zero_demand_percentage: float
    total_inventory_units_held: int
    total_retail_inventory_value_exposure: float
    valuation_type: str
    category_breakdown: Dict[str, int]
    brand_breakdown: Dict[str, int]


class DemandOverviewResponse(BaseModel):
    observation_window: ObservationWindowSchema
    total_skus: int
    daily_catalog_velocity: Dict[str, float]
    demand_tier_distribution: Dict[str, int]
    abc_class_distribution: Dict[str, int]
    zero_demand_metrics: Dict[str, Any]
