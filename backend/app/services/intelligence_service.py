"""
Prediction & Intelligence Service Layer (Phase 3D).
Coordinates deterministic analytics (demand velocity, ABC Pareto, inventory rules)
and experimental machine learning inference (shipping delay, demand classifier).
Enforces strict architectural boundaries: experimental ML NEVER overrides deterministic rules.
"""
from datetime import datetime
import json
import logging
import os
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import pandas as pd
from fastapi import HTTPException
from sqlalchemy.orm import Session

from backend.app.schemas.intelligence import (
    ComponentStatusSchema,
    DemandTierPredictionRequest,
    DemandTierPredictionResponse,
    IntelligenceOverviewResponse,
    IntelligenceStatusResponse,
    ShippingDelayPredictionRequest,
    ShippingDelayPredictionResponse,
)
from ml.config import (
    CATEGORICAL_FEATURES,
    DEMAND_CLASSIFIER_CATEGORICAL_FEATURES,
    DEMAND_CLASSIFIER_METADATA_PATH,
    DEMAND_CLASSIFIER_MODEL_PATH,
    DEMAND_CLASSIFIER_NUMERICAL_FEATURES,
    NUMERICAL_FEATURES,
    SHIPPING_DELAY_METADATA_PATH,
    SHIPPING_DELAY_MODEL_PATH,
)
from ml.src.demand_analytics import (
    get_demand_overview,
    get_observation_window,
    get_product_demand_list,
)
from ml.src.inventory_rules import (
    get_filtered_inventory_risk_products,
    get_inventory_risk_summary,
)
from ml.src.models.demand_classifier import DemandTierClassifier
from ml.src.models.shipping_delay import ShippingDelayPredictor

logger = logging.getLogger(__name__)


class IntelligenceService:
    """
    Central orchestrator for the system's analytical and predictive capabilities.
    Maintains clean separation between deterministic business rules and experimental ML.
    """

    def __init__(self):
        self._shipping_predictor: Optional[ShippingDelayPredictor] = None
        self._demand_classifier: Optional[DemandTierClassifier] = None
        self._shipping_metadata: Optional[Dict[str, Any]] = None
        self._demand_metadata: Optional[Dict[str, Any]] = None

    # =========================================================================
    # MODEL LOADING & ACCESSORS (LAZY LOADING WITH SAFE CACHING)
    # =========================================================================

    def get_shipping_predictor(self) -> Optional[ShippingDelayPredictor]:
        """
        Retrieves or lazily loads the experimental Shipping Delay predictor pipeline.
        Returns None gracefully if the model artifact is missing or corrupted.
        """
        if self._shipping_predictor is None:
            if os.path.exists(SHIPPING_DELAY_MODEL_PATH):
                try:
                    self._shipping_predictor = ShippingDelayPredictor.load(SHIPPING_DELAY_MODEL_PATH)
                    logger.info("Successfully loaded ShippingDelayPredictor artifact.")
                except Exception as exc:
                    logger.error(f"Failed to load ShippingDelayPredictor from {SHIPPING_DELAY_MODEL_PATH}: {exc}")
                    self._shipping_predictor = None
            else:
                logger.warning(f"Shipping delay model artifact not found at {SHIPPING_DELAY_MODEL_PATH}")
                self._shipping_predictor = None

        return self._shipping_predictor

    def get_demand_classifier(self) -> Optional[DemandTierClassifier]:
        """
        Retrieves or lazily loads the experimental Demand Tier classifier pipeline.
        Returns None gracefully if the model artifact is missing or corrupted.
        """
        if self._demand_classifier is None:
            if os.path.exists(DEMAND_CLASSIFIER_MODEL_PATH):
                try:
                    self._demand_classifier = DemandTierClassifier.load(DEMAND_CLASSIFIER_MODEL_PATH)
                    logger.info("Successfully loaded DemandTierClassifier artifact.")
                except Exception as exc:
                    logger.error(f"Failed to load DemandTierClassifier from {DEMAND_CLASSIFIER_MODEL_PATH}: {exc}")
                    self._demand_classifier = None
            else:
                logger.warning(f"Demand classifier model artifact not found at {DEMAND_CLASSIFIER_MODEL_PATH}")
                self._demand_classifier = None

        return self._demand_classifier

    def get_shipping_metadata(self) -> Dict[str, Any]:
        """Loads and caches shipping delay model metadata."""
        if self._shipping_metadata is None:
            if os.path.exists(SHIPPING_DELAY_METADATA_PATH):
                try:
                    with open(SHIPPING_DELAY_METADATA_PATH, "r", encoding="utf-8") as f:
                        self._shipping_metadata = json.load(f)
                except Exception as exc:
                    logger.error(f"Failed to read shipping delay metadata: {exc}")
                    self._shipping_metadata = {}
            else:
                self._shipping_metadata = {}
        return self._shipping_metadata

    def get_demand_metadata(self) -> Dict[str, Any]:
        """Loads and caches demand classifier metadata."""
        if self._demand_metadata is None:
            if os.path.exists(DEMAND_CLASSIFIER_METADATA_PATH):
                try:
                    with open(DEMAND_CLASSIFIER_METADATA_PATH, "r", encoding="utf-8") as f:
                        self._demand_metadata = json.load(f)
                except Exception as exc:
                    logger.error(f"Failed to read demand classifier metadata: {exc}")
                    self._demand_metadata = {}
            else:
                self._demand_metadata = {}
        return self._demand_metadata

    # =========================================================================
    # SYSTEM STATUS & GOVERNANCE AUDITING
    # =========================================================================

    def get_system_status(self, db_source: Optional[Union[Session, Any]] = None) -> IntelligenceStatusResponse:
        """
        Conducts an operational health audit of all intelligence components:
        deterministic analytics engines and experimental machine learning models.
        """
        now_str = datetime.utcnow().isoformat()
        deterministic_statuses: Dict[str, ComponentStatusSchema] = {}
        experimental_statuses: Dict[str, ComponentStatusSchema] = {}

        # 1. Deterministic Demand Analytics Engine
        try:
            window = get_observation_window(db_source)
            deterministic_statuses["demand_analytics_engine"] = ComponentStatusSchema(
                status="OPERATIONAL",
                component_type="DETERMINISTIC_ENGINE",
                description="Exact 243-day sales observation window, SKU velocity calculations, and 80/15/5 Pareto ABC classification.",
                is_experimental=False,
                governance_warning=None,
                details={
                    "window_days": window.get("total_days", 243),
                    "total_orders": window.get("total_orders", 750),
                    "total_units_sold": window.get("total_units_sold", 2174),
                    "total_revenue": window.get("total_gross_revenue", 14519959.0),
                },
            )
        except Exception as exc:
            logger.error(f"Demand engine status check failed: {exc}")
            deterministic_statuses["demand_analytics_engine"] = ComponentStatusSchema(
                status="DEGRADED",
                component_type="DETERMINISTIC_ENGINE",
                description="Deterministic demand analytics engine encountered a database error.",
                is_experimental=False,
                governance_warning="Database query failure during status audit.",
                details={"error": str(exc)},
            )

        # 2. Deterministic SCM Inventory Rules Engine
        try:
            inv_summary = get_inventory_risk_summary(db_source)
            deterministic_statuses["inventory_rules_engine"] = ComponentStatusSchema(
                status="OPERATIONAL",
                component_type="DETERMINISTIC_ENGINE",
                description="Mathematically bounded Stockout Vulnerability Index (SVI), Days of Inventory Supply (DOI), and exact replenishment formula: max(0, 2R - S).",
                is_experimental=False,
                governance_warning=None,
                details={
                    "total_skus": inv_summary.get("total_skus", 750),
                    "low_stock_skus": inv_summary.get("low_stock_skus", 91),
                    "reorder_required_skus": inv_summary.get("reorder_required_skus", 202),
                    "total_replenishment_units": inv_summary.get("total_required_replenishment_units", 7635),
                },
            )
        except Exception as exc:
            logger.error(f"Inventory rules status check failed: {exc}")
            deterministic_statuses["inventory_rules_engine"] = ComponentStatusSchema(
                status="DEGRADED",
                component_type="DETERMINISTIC_ENGINE",
                description="Deterministic SCM inventory rules engine encountered an error.",
                is_experimental=False,
                governance_warning="Database query failure during status audit.",
                details={"error": str(exc)},
            )

        # 3. Experimental Shipping Delay Prediction Model
        ship_pred = self.get_shipping_predictor()
        ship_meta = self.get_shipping_metadata()
        if ship_pred is not None:
            experimental_statuses["shipping_delay_model"] = ComponentStatusSchema(
                status="EXPERIMENTAL",
                component_type="EXPERIMENTAL_MACHINE_LEARNING",
                description="Order shipping delay classifier (Logistic Regression). Weak predictive separation and prior alert bias; audited in Phase 3B.1.",
                is_experimental=True,
                governance_warning="EXPERIMENTAL — NOT FOR OPERATIONAL DECISION-MAKING. Model predicts ~89% alert rate at default 0.50 threshold.",
                details={
                    "model_name": ship_meta.get("model_name", "Logistic_Regression"),
                    "artifact_file": ship_meta.get("artifact_file", "shipping_delay_model.joblib"),
                    "trained_samples": ship_meta.get("dataset", {}).get("train_samples", 400),
                    "test_samples": ship_meta.get("dataset", {}).get("test_samples", 101),
                    "holdout_accuracy": ship_meta.get("evaluation_metrics", {}).get("holdout_test", {}).get("accuracy", 0.6238),
                },
            )
        else:
            experimental_statuses["shipping_delay_model"] = ComponentStatusSchema(
                status="UNAVAILABLE",
                component_type="EXPERIMENTAL_MACHINE_LEARNING",
                description="Shipping delay prediction model artifact is missing or corrupt.",
                is_experimental=True,
                governance_warning="Artifact unavailable. Train model via ml/training pipeline.",
                details={"artifact_path": str(SHIPPING_DELAY_MODEL_PATH)},
            )

        # 4. Experimental Demand Tier Classifier
        dem_clf = self.get_demand_classifier()
        dem_meta = self.get_demand_metadata()
        if dem_clf is not None:
            experimental_statuses["demand_tier_classifier"] = ComponentStatusSchema(
                status="EXPERIMENTAL",
                component_type="EXPERIMENTAL_MACHINE_LEARNING",
                description="4-tier SKU demand classifier (Random Forest). Cross-sectional product attributes do not outperform majority baseline; audited in Phase 3C.1 & 3C.2.",
                is_experimental=True,
                governance_warning="EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE. Does not supersede deterministic replenishment formulas.",
                details={
                    "model_name": dem_meta.get("model_name", "Demand_Tier_Classifier (Random Forest)"),
                    "artifact_file": dem_meta.get("artifact_file", "demand_classifier.joblib"),
                    "dataset_samples": dem_meta.get("dataset_samples", 750),
                    "cv_accuracy": dem_meta.get("selected_model_metrics", {}).get("accuracy", 0.244),
                    "dummy_baseline_accuracy": dem_meta.get("majority_baseline_comparison", {}).get("accuracy", 0.396),
                },
            )
        else:
            experimental_statuses["demand_tier_classifier"] = ComponentStatusSchema(
                status="UNAVAILABLE",
                component_type="EXPERIMENTAL_MACHINE_LEARNING",
                description="Demand tier classifier model artifact is missing or corrupt.",
                is_experimental=True,
                governance_warning="Artifact unavailable. Train model via ml/training pipeline.",
                details={"artifact_path": str(DEMAND_CLASSIFIER_MODEL_PATH)},
            )

        # Overall system status
        all_deterministic_ok = all(s.status == "OPERATIONAL" for s in deterministic_statuses.values())
        system_status = "HEALTHY" if all_deterministic_ok else "DEGRADED"

        return IntelligenceStatusResponse(
            system_status=system_status,
            generated_at=now_str,
            deterministic_engines=deterministic_statuses,
            experimental_models=experimental_statuses,
        )

    # =========================================================================
    # UNIFIED INTELLIGENCE OVERVIEW
    # =========================================================================

    def get_intelligence_overview(self, db_source: Optional[Union[Session, Any]] = None) -> IntelligenceOverviewResponse:
        """
        Generates an executive unified dashboard snapshot combining deterministic
        demand intelligence, SCM replenishment risk, and ML governance policies.
        """
        now_str = datetime.utcnow().isoformat()

        # Demand intelligence (deterministic Layer 1)
        demand_overview = get_demand_overview(db_source)

        # Inventory intelligence (deterministic Layer 2)
        inv_summary = get_inventory_risk_summary(db_source)

        # Machine learning governance summary
        ml_governance = {
            "policy": (
                "Operational replenishment and dispatch decisions are strictly governed by deterministic business rules. "
                "Machine learning models are isolated for exploratory risk estimation and demonstration purposes only."
            ),
            "shipping_delay_model": {
                "status": "EXPERIMENTAL",
                "warning": "EXPERIMENTAL — NOT FOR OPERATIONAL DECISION-MAKING",
                "default_threshold_alert_rate": "89.1%",
                "brier_skill_score": -0.1493,
                "operational_guidance": "Requires manual milestone tracking for high-risk flags; do not automate carrier rerouting.",
            },
            "demand_tier_classifier": {
                "status": "EXPERIMENTAL",
                "warning": "EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE",
                "baseline_comparison": "Random Forest CV Accuracy (24.4%) does not exceed Dummy majority baseline (39.6%).",
                "operational_guidance": "Must NEVER override the approved replenishment formula: max(0, 2R - S).",
            },
        }

        return IntelligenceOverviewResponse(
            status="SUCCESS",
            generated_at=now_str,
            demand_intelligence=demand_overview,
            inventory_intelligence=inv_summary,
            machine_learning_governance=ml_governance,
        )

    # =========================================================================
    # EXPERIMENTAL ML INFERENCE: SHIPPING DELAY
    # =========================================================================

    def predict_shipping_delay(self, request: ShippingDelayPredictionRequest) -> ShippingDelayPredictionResponse:
        """
        Executes real-time inference using the experimental Shipping Delay predictor.
        Strictly enforces feature whitelist and formats output with prominent governance disclaimers.
        """
        predictor = self.get_shipping_predictor()
        if predictor is None:
            raise HTTPException(
                status_code=503,
                detail="Shipping delay prediction model artifact is currently unavailable. Ensure model is trained and persisted.",
            )

        feature_dict = {
            "shipping_method": request.shipping_method,
            "delivery_location": request.delivery_location,
            "sport_category": request.sport_category,
            "brand": request.brand,
            "customer_profile": request.customer_profile,
            "customer_segment": request.customer_segment,
            "shipping_cost": float(request.shipping_cost),
            "order_amount": float(request.order_amount),
            "quantity": int(request.quantity),
            "unit_price": float(request.unit_price),
            "discount_pct": float(request.discount_pct),
            "planned_lead_time_days": int(request.planned_lead_time_days),
            "order_month": int(request.order_month),
            "order_day_of_week": int(request.order_day_of_week),
        }

        df_input = pd.DataFrame([feature_dict])

        try:
            risk_results = predictor.predict_risk(
                df_input,
                decision_threshold=request.decision_threshold,
            )
            result = risk_results[0]
        except Exception as exc:
            logger.error(f"Inference error in ShippingDelayPredictor: {exc}")
            raise HTTPException(status_code=400, detail=f"Feature validation or prediction error: {str(exc)}")

        ship_meta = self.get_shipping_metadata()
        model_name = ship_meta.get("model_name", "Logistic_Regression")

        return ShippingDelayPredictionResponse(
            status="SUCCESS",
            source="EXPERIMENTAL_MACHINE_LEARNING",
            is_experimental=True,
            warning="EXPERIMENTAL — NOT FOR OPERATIONAL DECISION-MAKING",
            model_name=model_name,
            model_version="v1.0-experimental",
            is_delayed=bool(result["is_delayed"] == 1),
            delay_probability=float(result["delay_probability"]),
            on_time_probability=float(result["on_time_probability"]),
            risk_level=str(result["risk_level"]),
            operational_recommendation=str(result["operational_recommendation"]),
            decision_threshold=float(request.decision_threshold),
            features_used=feature_dict,
            generated_at=datetime.utcnow().isoformat(),
        )

    # =========================================================================
    # EXPERIMENTAL ML INFERENCE: DEMAND TIER
    # =========================================================================

    def predict_demand_tier(self, request: DemandTierPredictionRequest) -> DemandTierPredictionResponse:
        """
        Executes real-time inference using the experimental Demand Tier classifier.
        Strictly enforces feature whitelist and returns full tier probability distributions.
        """
        classifier = self.get_demand_classifier()
        if classifier is None:
            raise HTTPException(
                status_code=503,
                detail="Demand tier classifier model artifact is currently unavailable. Ensure model is trained and persisted.",
            )

        feature_dict = {
            "sport_category": request.sport_category,
            "brand": request.brand,
            "price": float(request.price),
            "discount_pct": float(request.discount_pct),
            "rating": float(request.rating),
        }

        df_input = pd.DataFrame([feature_dict])

        try:
            explanations = classifier.predict_with_explanations(df_input)
            expl = explanations[0]
        except Exception as exc:
            logger.error(f"Inference error in DemandTierClassifier: {exc}")
            raise HTTPException(status_code=400, detail=f"Feature validation or prediction error: {str(exc)}")

        dem_meta = self.get_demand_metadata()
        model_name = dem_meta.get("model_name", "Demand_Tier_Classifier (Random Forest)")

        return DemandTierPredictionResponse(
            status="SUCCESS",
            source="EXPERIMENTAL_MACHINE_LEARNING",
            is_experimental=True,
            warning="EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE",
            model_name=model_name,
            model_version="v1.0-experimental",
            predicted_tier=str(expl["predicted_tier"]),
            predicted_tier_id=int(expl["predicted_tier_id"]),
            confidence=float(expl["confidence"]),
            tier_probabilities=expl["tier_probabilities"],
            features_used=feature_dict,
            generated_at=datetime.utcnow().isoformat(),
        )


# Global service instance for dependency injection
intelligence_service = IntelligenceService()
