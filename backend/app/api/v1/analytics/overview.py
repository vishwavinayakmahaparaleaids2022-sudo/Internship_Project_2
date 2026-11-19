from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.overview import OverviewKPIsResponse
from backend.app.services.analytics.overview_service import get_overview_kpis

router = APIRouter(prefix="/analytics", tags=["Analytics - Overview"])


@router.get("/overview", response_model=OverviewKPIsResponse)
def get_analytics_overview(db: Session = Depends(get_db)) -> OverviewKPIsResponse:
    """
    Returns general sales and operational KPIs across orders, customers, and fulfillment.
    Order Amount represents Gross Sales (Price * Quantity).
    """
    return get_overview_kpis(db)
