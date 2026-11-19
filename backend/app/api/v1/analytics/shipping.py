from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.shipping import (
    ShippingOverviewResponse,
    ShippingMethodItem,
    ShippingDelayStatsResponse,
)
from backend.app.services.analytics.shipping_service import (
    get_shipping_overview,
    get_shipping_methods,
    get_shipping_delays,
)

router = APIRouter(prefix="/analytics/shipping", tags=["Analytics - Shipping"])


@router.get("/overview", response_model=ShippingOverviewResponse)
def get_shipping_analytics_overview(db: Session = Depends(get_db)) -> ShippingOverviewResponse:
    """
    Returns fulfillment performance, SLA adherence, and delays for completed deliveries.
    """
    return get_shipping_overview(db)


@router.get("/methods", response_model=List[ShippingMethodItem])
def get_shipping_by_methods(db: Session = Depends(get_db)) -> List[ShippingMethodItem]:
    """
    Returns fulfillment distribution, transit cost, and delay performance by shipping method.
    """
    return get_shipping_methods(db)


@router.get("/delays", response_model=ShippingDelayStatsResponse)
def get_shipping_delay_distribution(db: Session = Depends(get_db)) -> ShippingDelayStatsResponse:
    """
    Returns frequency distribution of delivery delays and delay summary statistics.
    """
    return get_shipping_delays(db)
