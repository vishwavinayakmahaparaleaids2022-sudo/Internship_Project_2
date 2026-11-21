"""
API router for Deterministic Inventory Risk & SCM Engine (Layer 2).
Provides endpoints for inventory risk summary, prioritized reorder recommendations,
critical expedite list, and customizable stock filtering.
"""
from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.schemas.inventory_risk import (
    InventoryRiskListResponse,
    InventoryRiskSummaryResponse,
)
from ml.src.inventory_rules import (
    get_filtered_inventory_risk_products,
    get_inventory_risk_summary,
)

router = APIRouter(prefix="/inventory", tags=["Inventory Risk & Replenishment"])


@router.get("/risk/overview", response_model=InventoryRiskSummaryResponse)
def get_inventory_risk_overview(db: Session = Depends(get_db)) -> InventoryRiskSummaryResponse:
    """
    Returns high-level inventory risk metrics: low-stock count, replenishment requirements,
    and priority distribution across the catalog.
    """
    summary = get_inventory_risk_summary(source=db)
    return InventoryRiskSummaryResponse(**summary)


@router.get("/risk/products", response_model=InventoryRiskListResponse)
def get_inventory_risk_products(
    limit: Optional[int] = Query(50, ge=1, le=750, description="Max records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    priority: Optional[str] = Query(None, description="Filter by priority (CRITICAL_EXPEDITE, REORDER_STANDARD, ZERO_DEMAND_REVIEW, OVERSTOCKED, HEALTHY)"),
    is_low_stock: Optional[bool] = Query(None, description="Filter by low-stock alert boolean"),
    reorder_required: Optional[bool] = Query(None, description="Filter by reorder requirement boolean"),
    category: Optional[str] = Query(None, description="Filter by sport category"),
    brand: Optional[str] = Query(None, description="Filter by brand"),
    db: Session = Depends(get_db),
) -> InventoryRiskListResponse:
    """
    Returns prioritized list of products with Stockout Vulnerability Index (SVI),
    Days of Supply (DOI), replenishment needs, and priority tags.
    """
    result = get_filtered_inventory_risk_products(
        source=db,
        priority=priority,
        is_low_stock=is_low_stock,
        reorder_required=reorder_required,
        category=category,
        brand=brand,
        limit=limit,
        offset=offset,
    )
    return InventoryRiskListResponse(**result)


@router.get("/risk/critical", response_model=InventoryRiskListResponse)
def get_critical_expedite_inventory(
    limit: Optional[int] = Query(50, ge=1, le=750, description="Max records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    category: Optional[str] = Query(None, description="Filter by sport category"),
    brand: Optional[str] = Query(None, description="Filter by brand"),
    db: Session = Depends(get_db),
) -> InventoryRiskListResponse:
    """
    Returns immediate critical replenishment SKUs (CRITICAL_EXPEDITE) with low stock and active demand.
    """
    result = get_filtered_inventory_risk_products(
        source=db,
        priority="CRITICAL_EXPEDITE",
        category=category,
        brand=brand,
        limit=limit,
        offset=offset,
    )
    return InventoryRiskListResponse(**result)


@router.get("/replenishment", response_model=InventoryRiskListResponse)
def get_replenishment_recommendations(
    limit: Optional[int] = Query(50, ge=1, le=750, description="Max records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    category: Optional[str] = Query(None, description="Filter by sport category"),
    brand: Optional[str] = Query(None, description="Filter by brand"),
    db: Session = Depends(get_db),
) -> InventoryRiskListResponse:
    """
    Returns actionable replenishment recommendations for all SKUs requiring reorder (stock < 2 * reorder_level).
    """
    result = get_filtered_inventory_risk_products(
        source=db,
        reorder_required=True,
        category=category,
        brand=brand,
        limit=limit,
        offset=offset,
    )
    return InventoryRiskListResponse(**result)
