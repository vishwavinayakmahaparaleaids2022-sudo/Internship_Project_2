from typing import List
from fastapi import APIRouter, Depends, Query, Path
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.inventory import (
    InventoryOverviewResponse,
    LowStockItem,
    CategoryInventoryItem,
    BrandInventoryItem,
    InventoryValuationResponse,
    SkuInventoryDetailResponse,
)
from backend.app.services.analytics.inventory_service import (
    get_inventory_overview,
    get_low_stock_products,
    get_category_inventory,
    get_brand_inventory,
    get_inventory_valuation_summary,
    get_sku_inventory_detail,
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
    Returns catalog size, stock volume, retail value, and low-stock SKUs grouped by sport category.
    """
    return get_category_inventory(db)


@router.get("/brands", response_model=List[BrandInventoryItem])
def get_inventory_by_brand(db: Session = Depends(get_db)) -> List[BrandInventoryItem]:
    """
    Returns catalog size, stock volume, retail value, and low-stock SKUs grouped by brand.
    """
    return get_brand_inventory(db)


@router.get("/valuation", response_model=InventoryValuationResponse)
def get_inventory_valuation(db: Session = Depends(get_db)) -> InventoryValuationResponse:
    """
    Returns aggregated retail inventory exposure broken down by SCM priority and ABC tier.
    """
    return get_inventory_valuation_summary(db)


@router.get("/sku/{product_id}", response_model=SkuInventoryDetailResponse)
def get_inventory_sku_detail(
    product_id: int = Path(..., ge=1, description="Product SKU ID (10001-10750)"),
    db: Session = Depends(get_db),
) -> SkuInventoryDetailResponse:
    """
    Returns detailed inventory, risk, velocity, and SCM explanation for a single SKU.
    """
    return get_sku_inventory_detail(db, product_id=product_id)

