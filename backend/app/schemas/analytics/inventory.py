from typing import Dict, Any
from pydantic import BaseModel, Field


class StockAvailabilitySummary(BaseModel):
    healthy_stock_skus: int = Field(..., description="SKUs where current stock > reorder level")
    low_stock_skus: int = Field(..., description="SKUs where current stock <= reorder level")
    out_of_stock_skus: int = Field(..., description="SKUs where current stock == 0")
    healthy_stock_percentage: float = Field(..., description="Healthy SKUs as percentage of total catalog")


class InventoryOverviewResponse(BaseModel):
    total_skus: int = Field(..., description="Total product SKUs tracked in inventory")
    total_stock_units: int = Field(..., description="Total physical units across all SKUs")
    low_stock_sku_count: int = Field(..., description="SKUs flagged with Low-stock Alert (current <= reorder level)")
    immediate_stock_gap: int = Field(..., description="Total deficit units below reorder safety thresholds across low-stock SKUs")
    out_of_stock_count: int = Field(..., description="SKUs with zero current stock")
    reorder_required_count: int = Field(..., description="SKUs with positive future inventory requirements")
    total_reorder_units_needed: int = Field(..., description="Total restock quantity needed across all SKUs")
    stock_availability: StockAvailabilitySummary


class LowStockItem(BaseModel):
    product_id: int
    product_name: str
    sport_category: str
    current_stock: int
    reorder_level: int
    future_inventory_requirement: int
    low_stock_status: str


class CategoryInventoryItem(BaseModel):
    category: str = Field(..., description="Sport category")
    total_skus: int = Field(..., description="SKU count in category")
    total_stock: int = Field(..., description="Total physical units in category")
    total_retail_value: float = Field(0.0, description="Total retail inventory value in category")
    low_stock_skus: int = Field(..., description="Low-stock SKUs in category")
    reorder_units_needed: int = Field(..., description="Replenishment units required in category")
    average_stock_per_sku: float = Field(..., description="Mean stock units per SKU in category")
    stock_percentage: float = Field(0.0, description="Category percentage of total stock")
    retail_value_percentage: float = Field(0.0, description="Category percentage of total retail value")


class BrandInventoryItem(BaseModel):
    brand: str = Field(..., description="Portfolio brand name")
    total_skus: int = Field(..., description="SKU count for brand")
    total_stock: int = Field(..., description="Total physical units for brand")
    total_retail_value: float = Field(..., description="Total retail inventory value for brand")
    low_stock_skus: int = Field(..., description="Low-stock SKUs for brand")
    reorder_units_needed: int = Field(..., description="Replenishment units required for brand")
    average_stock_per_sku: float = Field(..., description="Mean stock units per SKU for brand")
    stock_percentage: float = Field(..., description="Brand percentage of total catalog stock")
    retail_value_percentage: float = Field(..., description="Brand percentage of total retail inventory value")


class ValuationPriorityItem(BaseModel):
    priority: str
    priority_label: str
    sku_count: int
    stock_units: int
    stock_percentage: float
    retail_value: float
    retail_value_percentage: float


class ValuationAbcItem(BaseModel):
    abc_tier: str
    sku_count: int
    stock_units: int
    stock_percentage: float
    retail_value: float
    retail_value_percentage: float
    sales_revenue: float
    sales_percentage: float


class InventoryValuationResponse(BaseModel):
    total_catalog_stock: int
    total_retail_inventory_value: float
    valuation_type: str = "Retail Selling Price Exposure"
    disclaimer: str
    by_scm_priority: list[ValuationPriorityItem]
    by_abc_tier: list[ValuationAbcItem]


class SkuInventoryDetailResponse(BaseModel):
    product_id: int
    product_name: str
    sport_category: str
    brand: str
    price: float
    discount_pct: float
    rating: float
    current_stock: int
    reorder_level: int
    stock_gap: int
    required_replenishment_units: int
    is_low_stock: bool
    stockout_vulnerability_index: float
    days_of_inventory_supply: float | None = None
    doi_status: str
    replenishment_priority: str
    demand_tier: str
    abc_classification: str
    total_units_sold: int
    total_gross_revenue: float
    units_per_day: float
    retail_inventory_value: float
    status_reason: str

