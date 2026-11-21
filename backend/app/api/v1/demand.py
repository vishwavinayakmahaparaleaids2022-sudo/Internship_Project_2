"""
API router for Demand Analytics Engine (Layer 1).
Provides high-performance endpoints for demand velocity, Pareto ABC classification,
category/brand benchmarks, and zero-demand analysis.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.schemas.demand import (
    ABCAnalysisResponse,
    BrandDemandItemSchema,
    CategoryDemandItemSchema,
    DemandOverviewResponse,
    ProductDemandListResponse,
    ZeroDemandResponse,
)
from ml.src.demand_analytics import (
    calculate_abc_analysis_summary,
    calculate_brand_demand_analytics,
    calculate_category_demand_analytics,
    get_demand_overview,
    get_product_demand_list,
    get_zero_demand_summary,
)

router = APIRouter(prefix="/demand", tags=["Demand Analytics"])


@router.get("/overview", response_model=DemandOverviewResponse)
def get_demand_kpi_overview(db: Session = Depends(get_db)) -> DemandOverviewResponse:
    """
    Returns executive KPI summary of catalog demand velocity, observation window,
    Pareto ABC distribution, and zero-demand inventory exposure.
    """
    return get_demand_overview(source=db)


@router.get("/products", response_model=ProductDemandListResponse)
def get_demand_products(
    limit: Optional[int] = Query(50, ge=1, le=750, description="Max records to return"),
    offset: int = Query(0, ge=0, description="Offset for pagination"),
    page: Optional[int] = Query(None, ge=1, description="Page number (1-based)"),
    page_size: Optional[int] = Query(None, ge=1, le=750, description="Page size"),
    search: Optional[str] = Query(None, description="Search by product name or SKU ID"),
    category: Optional[str] = Query(None, description="Filter by sport category"),
    brand: Optional[str] = Query(None, description="Filter by brand"),
    demand_tier: Optional[str] = Query(None, description="Filter by demand tier (Zero, Low, Moderate, High)"),
    abc_class: Optional[str] = Query(None, description="Filter by ABC class (A, B, C)"),
    priority: Optional[str] = Query(None, description="Filter by SCM priority (CRITICAL_EXPEDITE, REORDER_STANDARD, HEALTHY, OVERSTOCKED, ZERO_DEMAND_REVIEW)"),
    is_low_stock: Optional[bool] = Query(None, description="Filter by low-stock alert boolean"),
    reorder_required: Optional[bool] = Query(None, description="Filter by reorder requirement boolean"),
    sort_by: Optional[str] = Query("revenue", description="Field to sort by: revenue, units, orders, stock, price, rating, svi, replenishment"),
    sort_dir: Optional[str] = Query("desc", description="Sort direction: asc or desc"),
    db: Session = Depends(get_db),
) -> ProductDemandListResponse:
    """
    Returns paginated product-level demand list with sales velocity, Pareto ABC classification,
    and deterministic SCM replenishment priority. Supports composable filtering, search, sorting, and pagination.
    """
    return get_product_demand_list(
        source=db,
        limit=limit,
        offset=offset,
        page=page,
        page_size=page_size,
        search=search,
        category=category,
        brand=brand,
        abc_class=abc_class,
        demand_tier=demand_tier,
        priority=priority,
        is_low_stock=is_low_stock,
        reorder_required=reorder_required,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )


@router.get("/categories", response_model=List[CategoryDemandItemSchema])
def get_demand_by_category(db: Session = Depends(get_db)) -> List[CategoryDemandItemSchema]:
    """
    Returns demand velocity, order totals, and revenue contribution across 15 sport categories.
    """
    return calculate_category_demand_analytics(source=db)


@router.get("/brands", response_model=List[BrandDemandItemSchema])
def get_demand_by_brand(db: Session = Depends(get_db)) -> List[BrandDemandItemSchema]:
    """
    Returns demand velocity, order totals, and revenue contribution across 10 brands.
    """
    return calculate_brand_demand_analytics(source=db)


@router.get("/abc-analysis", response_model=ABCAnalysisResponse)
def get_abc_pareto_analysis(db: Session = Depends(get_db)) -> ABCAnalysisResponse:
    """
    Returns Pareto 80/15/5 revenue classification summary across the catalog.
    """
    return calculate_abc_analysis_summary(source=db)


@router.get("/zero-demand", response_model=ZeroDemandResponse)
def get_zero_demand_analysis(db: Session = Depends(get_db)) -> ZeroDemandResponse:
    """
    Returns zero-demand products count, percentage, retail inventory exposure, and category/brand breakdowns.
    """
    return get_zero_demand_summary(source=db)
