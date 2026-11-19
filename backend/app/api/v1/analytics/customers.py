from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.customers import (
    CustomerSegmentItem,
    CustomerCityItem,
    CustomerProfileItem,
)
from backend.app.services.analytics.customer_service import (
    get_customer_segments,
    get_customer_cities,
    get_customer_profiles,
)

router = APIRouter(prefix="/analytics/customers", tags=["Analytics - Customers"])


@router.get("/segments", response_model=List[CustomerSegmentItem])
def get_customers_by_segment(db: Session = Depends(get_db)) -> List[CustomerSegmentItem]:
    """
    Returns metrics grouped by customer segment ('Regular', 'New', 'Occasional', 'Premium').
    Notice: Each customer placed exactly one order in this historical dataset.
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
