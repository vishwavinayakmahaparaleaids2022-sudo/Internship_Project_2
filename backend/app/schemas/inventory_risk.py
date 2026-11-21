"""
Pydantic response schemas for Deterministic Inventory Risk & SCM Engine (Layer 2).
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class InventoryRiskProductSchema(BaseModel):
    product_id: int
    product_name: str
    sport_category: str
    brand: str
    price: float
    current_stock: int
    reorder_level: int
    is_low_stock: bool
    stock_gap: int
    required_replenishment_units: int
    stockout_vulnerability_index: float
    days_of_inventory_supply: Optional[float] = None
    doi_status: str
    replenishment_priority: str
    demand_tier: str
    abc_classification: str
    total_units_sold: int
    units_per_day: float


class InventoryRiskListResponse(BaseModel):
    total_count: int
    returned_count: int
    offset: int
    limit: Optional[int]
    items: List[InventoryRiskProductSchema]


class InventoryRiskSummaryResponse(BaseModel):
    total_skus: int
    low_stock_skus: int
    low_stock_percentage: float
    reorder_required_skus: int
    reorder_required_percentage: float
    total_required_replenishment_units: int
    replenishment_priority_distribution: Dict[str, int]
    stockout_vulnerability_stats: Dict[str, float]
