"""
API router for the Unified Prediction & Intelligence Service Layer (Phase 3D).
Provides central endpoints for system-wide intelligence health status,
unified executive overview, and experimental ML predictions with governance safeguards.
"""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.schemas.intelligence import (
    DemandTierPredictionRequest,
    DemandTierPredictionResponse,
    IntelligenceOverviewResponse,
    IntelligenceStatusResponse,
    ShippingDelayPredictionRequest,
    ShippingDelayPredictionResponse,
)
from backend.app.services.intelligence_service import intelligence_service

router = APIRouter(prefix="/intelligence", tags=["Prediction & Intelligence Service Layer"])


@router.get("/status", response_model=IntelligenceStatusResponse)
def get_intelligence_system_status(db: Session = Depends(get_db)) -> IntelligenceStatusResponse:
    """
    Audits operational status and governance boundaries across all analytical engines
    and experimental machine learning models.
    """
    return intelligence_service.get_system_status(db_source=db)


@router.get("/overview", response_model=IntelligenceOverviewResponse)
def get_unified_intelligence_overview(db: Session = Depends(get_db)) -> IntelligenceOverviewResponse:
    """
    Generates a unified executive intelligence dashboard snapshot combining deterministic
    sales velocity, Pareto ABC classification, inventory risk, and ML governance policies.
    """
    return intelligence_service.get_intelligence_overview(db_source=db)


@router.post(
    "/predict/shipping-delay",
    response_model=ShippingDelayPredictionResponse,
    status_code=status.HTTP_200_OK,
)
def predict_order_shipping_delay(
    payload: ShippingDelayPredictionRequest,
) -> ShippingDelayPredictionResponse:
    """
    Executes real-time inference using the experimental Shipping Delay predictor.
    Enforces order-time feature whitelisting and returns prominent governance advisories.
    STRICT GOVERNANCE: EXPERIMENTAL — NOT FOR OPERATIONAL DECISION-MAKING.
    """
    return intelligence_service.predict_shipping_delay(payload)


@router.post(
    "/predict/demand-tier",
    response_model=DemandTierPredictionResponse,
    status_code=status.HTTP_200_OK,
)
def predict_sku_demand_tier(
    payload: DemandTierPredictionRequest,
) -> DemandTierPredictionResponse:
    """
    Executes real-time inference using the experimental Demand Tier classifier.
    Categorizes product attributes into 4 cross-sectional demand tiers with probability distributions.
    STRICT GOVERNANCE: EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE.
    """
    return intelligence_service.predict_demand_tier(payload)
