"""
Pydantic schemas for the Unified Prediction & Intelligence Service Layer (Phase 3D).
Defines standard response wrappers, component status models, and request/response
contracts for deterministic intelligence and experimental ML inference.
"""
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


# =========================================================================
# SYSTEM & COMPONENT STATUS SCHEMAS
# =========================================================================

class ComponentStatusSchema(BaseModel):
    """
    Status of an analytical engine or predictive model component.
    """
    status: str = Field(..., description="Operational status: OPERATIONAL, EXPERIMENTAL, UNAVAILABLE, or DEGRADED")
    component_type: str = Field(..., description="DETERMINISTIC_ENGINE or EXPERIMENTAL_MACHINE_LEARNING")
    description: str = Field(..., description="Summary of component capability and purpose")
    is_experimental: bool = Field(..., description="True if component output is experimental and not for operational decisions")
    governance_warning: Optional[str] = Field(None, description="Mandatory governance advisory if experimental")
    details: Dict[str, Any] = Field(default_factory=dict, description="Metadata, metrics, or runtime details")


class IntelligenceStatusResponse(BaseModel):
    """
    Unified health and readiness status across all analytical and ML components.
    """
    system_status: str = Field(..., description="Overall intelligence layer status: HEALTHY or DEGRADED")
    generated_at: str = Field(..., description="ISO 8601 timestamp of status evaluation")
    deterministic_engines: Dict[str, ComponentStatusSchema] = Field(
        ..., description="Status of deterministic demand analytics and SCM inventory rules"
    )
    experimental_models: Dict[str, ComponentStatusSchema] = Field(
        ..., description="Status and governance of experimental ML models (Shipping Delay, Demand Classifier)"
    )


class IntelligenceOverviewResponse(BaseModel):
    """
    Executive unified intelligence dashboard snapshot combining deterministic
    KPIs and machine learning readiness.
    """
    status: str = Field("SUCCESS", description="Operation status")
    generated_at: str = Field(..., description="ISO 8601 timestamp of snapshot generation")
    demand_intelligence: Dict[str, Any] = Field(
        ..., description="Deterministic sales window, velocity benchmarks, ABC Pareto, and zero-demand analysis"
    )
    inventory_intelligence: Dict[str, Any] = Field(
        ..., description="Deterministic low-stock counts, replenishment demands, SVI, and priority distributions"
    )
    machine_learning_governance: Dict[str, Any] = Field(
        ..., description="Audited performance, alert rates, and operational governance boundaries for ML models"
    )


# =========================================================================
# SHIPPING DELAY PREDICTION SCHEMAS
# =========================================================================

class ShippingDelayPredictionRequest(BaseModel):
    """
    Input feature payload for single-order Shipping Delay prediction.
    Only order-time features are permitted; post-order outcomes are strictly prohibited.
    """
    shipping_method: str = Field(..., description="Delivery speed (e.g., Standard, Express, Same Day)")
    delivery_location: str = Field(..., description="Destination city/region")
    sport_category: str = Field(..., description="Product sport category")
    brand: str = Field(..., description="Brand name")
    customer_profile: str = Field(..., description="Customer age demographic (Young Adult, Adult, Mature)")
    customer_segment: str = Field(..., description="Customer classification (Regular, Premium, New, Occasional)")
    shipping_cost: float = Field(..., ge=0.0, description="Customer-facing shipping charge in INR")
    order_amount: float = Field(..., gt=0.0, description="Gross order monetary value in INR")
    quantity: int = Field(..., ge=1, description="Quantity of items ordered")
    unit_price: float = Field(..., gt=0.0, description="Price per unit in INR")
    discount_pct: float = Field(0.0, ge=0.0, le=100.0, description="Applied promotional discount percentage")
    planned_lead_time_days: int = Field(..., ge=0, description="Promised lead time in calendar days")
    order_month: int = Field(..., ge=1, le=12, description="Month of order placement (1-12)")
    order_day_of_week: int = Field(..., ge=0, le=6, description="Day of week (0=Monday, 6=Sunday)")
    decision_threshold: float = Field(0.50, ge=0.01, le=0.99, description="Probability cutoff for delay classification")


class ShippingDelayPredictionResponse(BaseModel):
    """
    Standardized inference response for Order Shipping Delay prediction.
    Clearly marks output as experimental with prominent governance advisories.
    """
    status: str = Field("SUCCESS", description="Prediction execution status")
    source: str = Field("EXPERIMENTAL_MACHINE_LEARNING", description="Processing source")
    is_experimental: bool = Field(True, description="Always True: shipping model is strictly experimental")
    warning: str = Field(
        "EXPERIMENTAL — NOT FOR OPERATIONAL DECISION-MAKING",
        description="Mandatory governance disclaimer: model has weak predictive separation and prior alert bias",
    )
    model_name: str = Field(..., description="Underlying model architecture")
    model_version: str = Field("v1.0-experimental", description="Model version tag")
    is_delayed: bool = Field(..., description="Predicted delay flag based on decision threshold")
    delay_probability: float = Field(..., description="Estimated probability of shipping delay P(delay=1)")
    on_time_probability: float = Field(..., description="Estimated probability of on-time delivery P(delay=0)")
    risk_level: str = Field(..., description="Risk tier classification: Low, Moderate, or High")
    operational_recommendation: str = Field(..., description="Advisory insight based on estimated delay probability")
    decision_threshold: float = Field(..., description="Applied probability decision threshold")
    features_used: Dict[str, Any] = Field(..., description="Echo of input features validated and evaluated")
    generated_at: str = Field(..., description="ISO 8601 timestamp of inference")


# =========================================================================
# DEMAND TIER PREDICTION SCHEMAS
# =========================================================================

class DemandTierPredictionRequest(BaseModel):
    """
    Input feature payload for SKU Demand Tier classification.
    Only intrinsic product catalog attributes are allowed; sales targets are strictly prohibited.
    """
    sport_category: str = Field(..., description="Sport category")
    brand: str = Field(..., description="Brand name")
    price: float = Field(..., gt=0.0, description="Catalog price in INR")
    discount_pct: float = Field(0.0, ge=0.0, le=100.0, description="Promotional discount percentage")
    rating: float = Field(..., ge=0.0, le=5.0, description="Average customer rating")


class DemandTierPredictionResponse(BaseModel):
    """
    Standardized inference response for SKU Demand Tier prediction.
    Marks output as experimental demonstration with clear probability distributions.
    """
    status: str = Field("SUCCESS", description="Prediction execution status")
    source: str = Field("EXPERIMENTAL_MACHINE_LEARNING", description="Processing source")
    is_experimental: bool = Field(True, description="Always True: demand classifier is demonstration only")
    warning: str = Field(
        "EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE",
        description="Mandatory governance disclaimer: model does not outperform majority class baseline",
    )
    model_name: str = Field(..., description="Underlying model architecture")
    model_version: str = Field("v1.0-experimental", description="Model version tag")
    predicted_tier: str = Field(..., description="Predicted demand tier name: Zero, Low, Moderate, or High")
    predicted_tier_id: int = Field(..., description="Predicted integer class (0=Zero, 1=Low, 2=Moderate, 3=High)")
    confidence: float = Field(..., description="Probability of the top predicted class")
    tier_probabilities: Dict[str, float] = Field(..., description="Full probability distribution across all 4 tiers")
    features_used: Dict[str, Any] = Field(..., description="Echo of product features evaluated")
    generated_at: str = Field(..., description="ISO 8601 timestamp of inference")
