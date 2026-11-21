from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.customers import (
    CustomerSegmentItem,
    CustomerCityItem,
    CustomerProfileItem,
    CustomerOverviewResponse,
    CustomerValueTiersResponse,
    CustomerRecencyResponse,
    CustomerSportAffinityItem,
    CustomerListResponse,
    CustomerDetailResponse,
)
from backend.app.services.analytics.customer_service import (
    get_customer_segments,
    get_customer_cities,
    get_customer_profiles,
    get_customer_overview,
    get_customer_value_tiers,
    get_customer_recency,
    get_customer_sport_affinities,
    get_customer_list,
    get_customer_detail,
)

router = APIRouter(prefix="/analytics/customers", tags=["Analytics - Customers"])


@router.get("/overview", response_model=CustomerOverviewResponse)
def get_customers_overview(db: Session = Depends(get_db)) -> CustomerOverviewResponse:
    """
    Returns executive KPI summary for customer intelligence:
    Total customers, total gross spend, average order value (AOV), peak customer spend,
    average units per basket, and top performing city.
    """
    return get_customer_overview(db)


@router.get("/value-tiers", response_model=CustomerValueTiersResponse)
def get_customers_value_tiers(db: Session = Depends(get_db)) -> CustomerValueTiersResponse:
    """
    Returns empirical spend tier segmentation (VIP, Mid-Tier, Core) based on
    Pareto analysis (Top 20%, Next 50%, Lower 30%).
    """
    return get_customer_value_tiers(db)


@router.get("/recency", response_model=CustomerRecencyResponse)
def get_customers_recency(db: Session = Depends(get_db)) -> CustomerRecencyResponse:
    """
    Returns purchase recency cohorts benchmarked to the dataset reference date (2026-08-31).
    Cohorts: Active (0-60d), Moderate (61-120d), Cooling Off (121-180d), Dormant (181-243d).
    """
    return get_customer_recency(db)


@router.get("/sport-affinities", response_model=List[CustomerSportAffinityItem])
def get_customers_sport_affinities(db: Session = Depends(get_db)) -> List[CustomerSportAffinityItem]:
    """
    Returns top 15 sport category preferences ranked by customer count, total units, and sales.
    """
    return get_customer_sport_affinities(db)


@router.get("/segments", response_model=List[CustomerSegmentItem])
def get_customers_by_segment(db: Session = Depends(get_db)) -> List[CustomerSegmentItem]:
    """
    Returns metrics grouped by customer catalog segment ('Regular', 'New', 'Occasional', 'Premium').
    """
    return get_customer_segments(db)


@router.get("/cities", response_model=List[CustomerCityItem])
def get_customers_by_city(db: Session = Depends(get_db)) -> List[CustomerCityItem]:
    """
    Returns customer registrations, orders, and sales grouped by metropolitan location.
    """
    return get_customer_cities(db)


@router.get("/profiles", response_model=List[CustomerProfileItem])
def get_customers_by_profile(db: Session = Depends(get_db)) -> List[CustomerProfileItem]:
    """
    Returns demographic distribution across customer profile tiers ('Mature', 'Adult', 'Young Adult').
    """
    return get_customer_profiles(db)


@router.get("/list", response_model=CustomerListResponse)
def get_customers_table(
    page: int = Query(default=1, ge=1, description="Page number (1-based)"),
    page_size: int = Query(default=20, ge=1, le=100, description="Items per page"),
    search: Optional[str] = Query(default=None, description="Search query across customer_id, name, and city"),
    city: Optional[str] = Query(default=None, description="Filter by city"),
    segment: Optional[str] = Query(default=None, description="Filter by catalog segment"),
    profile: Optional[str] = Query(default=None, description="Filter by demographic profile"),
    value_tier: Optional[str] = Query(default=None, description="Filter by spend tier (VIP, Mid-Tier, Core)"),
    category: Optional[str] = Query(default=None, description="Filter by sport category"),
    sort_by: str = Query(default="spend", description="Sort field: spend, quantity, order_date, recency, customer_id"),
    sort_dir: str = Query(default="desc", pattern="^(asc|desc)$", description="Sort direction: asc or desc"),
    db: Session = Depends(get_db),
) -> CustomerListResponse:
    """
    Returns server-paginated, filterable, and sortable customer list for the Master Customer Explorer.
    """
    return get_customer_list(
        db=db,
        page=page,
        page_size=page_size,
        search=search,
        city=city,
        segment=segment,
        profile=profile,
        value_tier=value_tier,
        category=category,
        sort_by=sort_by,
        sort_dir=sort_dir,
    )


@router.get("/{customer_id}", response_model=CustomerDetailResponse)
def get_customer_by_id(
    customer_id: int,
    db: Session = Depends(get_db),
) -> CustomerDetailResponse:
    """
    Returns complete customer intelligence dossier joining Customer, Order, Product, and Shipping details.
    """
    detail = get_customer_detail(db, customer_id)
    if not detail:
        raise HTTPException(
            status_code=404,
            detail=f"Customer with ID {customer_id} not found in database.",
        )
    return detail
