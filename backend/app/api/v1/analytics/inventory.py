from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.inventory import (
    InventoryOverviewResponse,
    LowStockItem,
    CategoryInventoryItem,
)
from backend.app.services.analytics.inventory_service import (
    get_inventory_overview,
    get_low_stock_products,
    get_category_inventory,
)

router = APIRouter(prefix="/analytics/inventory", tags=["Analytics - Inventory"])


@router.get("/overview", response_model=InventoryOverviewResponse)
def get_inventory_analytics_overview(db: Session = Depends(get_db)) -> InventoryOverviewResponse:
    """
    Returns inventory KPI summary: total units, low-stock count, and replenishment demands.
    """
    return get_inventory_overview(db)


@router.get("/low-stock", response_model=List[LowStockItem])
def get_inventory_low_stock(
    limit: int = Query(50, ge=1, le=750, description="Max records to return (1-750)"),
    db: Session = Depends(get_db),
) -> List[LowStockItem]:
    """
    Returns prioritized list of SKUs where current_stock <= reorder_level.
    """
    return get_low_stock_products(db, limit=limit)


@router.get("/category", response_model=List[CategoryInventoryItem])
def get_inventory_by_category(db: Session = Depends(get_db)) -> List[CategoryInventoryItem]:
    """
    Returns catalog size, stock volume, and low-stock SKUs grouped by sport category.
    """
    return get_category_inventory(db)
