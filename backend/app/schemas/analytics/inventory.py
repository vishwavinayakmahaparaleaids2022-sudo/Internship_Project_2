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
    low_stock_skus: int = Field(..., description="Low-stock SKUs in category")
    reorder_units_needed: int = Field(..., description="Replenishment units required in category")
    average_stock_per_sku: float = Field(..., description="Mean stock units per SKU in category")
