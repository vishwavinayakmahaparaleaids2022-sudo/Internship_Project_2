"""
API router for Experimental Demand Classifier (Layer 3).
Provides metadata and cross-validation evaluation metrics demonstrating
governance controls and experimental status.
"""
import json
import os
from pathlib import Path
from fastapi import APIRouter, HTTPException

from backend.app.schemas.ml_demand import (
    MLDemandModelEvaluationResponse,
    MLDemandModelStatusResponse,
)
from ml.config import DEMAND_CLASSIFIER_METADATA_PATH, METRICS_DIR

router = APIRouter(prefix="/ml/demand-model", tags=["ML - Demand Model (Experimental)"])


@router.get("/status", response_model=MLDemandModelStatusResponse)
def get_demand_model_status() -> MLDemandModelStatusResponse:
    """
    Returns governance status, feature whitelist, target distribution, and training configuration.
    """
    if not os.path.exists(DEMAND_CLASSIFIER_METADATA_PATH):
        raise HTTPException(status_code=404, detail="Demand classifier model metadata not found. Run training script first.")
    
    with open(DEMAND_CLASSIFIER_METADATA_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)
        
    return MLDemandModelStatusResponse(
        model_name=meta.get("model_name", "Demand_Tier_Classifier"),
        governance_status=meta.get("governance_status", "EXPERIMENTAL DEMONSTRATION ONLY"),
        artifact_file=meta.get("artifact_file", "demand_classifier.joblib"),
        trained_at=meta.get("trained_at"),
        random_state=meta.get("random_state", 42),
        dataset_samples=meta.get("dataset_samples", 750),
        tier_definitions=meta.get("tier_definitions", {}),
        target_distribution=meta.get("target_distribution", {}),
        features_whitelist=meta.get("features", {}),
        validation_strategy=meta.get("validation_strategy", "5-Fold Stratified Cross-Validation"),
    )


@router.get("/evaluation", response_model=MLDemandModelEvaluationResponse)
def get_demand_model_evaluation() -> MLDemandModelEvaluationResponse:
    """
    Returns rigorous 5-fold cross-validation performance metrics comparing the experimental
    Random Forest and Logistic Regression models against the majority Dummy baseline.
    """
    comparison_path = os.path.join(METRICS_DIR, "demand_classifier_comparison.json")
    metrics_path = os.path.join(METRICS_DIR, "demand_classifier_metrics.json")
    
    if not os.path.exists(comparison_path) or not os.path.exists(metrics_path):
        raise HTTPException(status_code=404, detail="Demand classifier evaluation metrics not found.")
        
    with open(comparison_path, "r", encoding="utf-8") as f:
        comparison = json.load(f)
        
    with open(metrics_path, "r", encoding="utf-8") as f:
        metrics = json.load(f)
        
    selected_metrics = metrics.get("Random_Forest", {})
    majority_baseline = metrics.get("Dummy_Baseline", {})
    
    return MLDemandModelEvaluationResponse(
        governance_status="EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE",
        selected_model_metrics=selected_metrics,
        majority_baseline_comparison=majority_baseline,
        candidate_comparison=comparison,
    )
