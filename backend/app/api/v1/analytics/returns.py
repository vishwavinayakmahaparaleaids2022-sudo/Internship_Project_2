from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.returns import ReturnsAnalyticsResponse
from backend.app.services.analytics.returns_service import get_returns_analytics

router = APIRouter(prefix="/analytics", tags=["Analytics - Returns"])


@router.get("/returns", response_model=ReturnsAnalyticsResponse)
@router.get("/returns/metrics", response_model=ReturnsAnalyticsResponse)
def get_returns_summary(db: Session = Depends(get_db)) -> ReturnsAnalyticsResponse:
    """
    Returns return volume, gross returned value, and category return rates.
    Notice: The dataset captures 28 return cases (3.73%) based on 'Order Status == Returned'.
    """
    return get_returns_analytics(db)
