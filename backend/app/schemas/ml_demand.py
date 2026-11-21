"""
Pydantic response schemas for Experimental Demand Classifier ML Endpoints (Layer 3).
"""
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class MLDemandModelStatusResponse(BaseModel):
    model_name: str
    governance_status: str
    artifact_file: str
    trained_at: Optional[str]
    random_state: int
    dataset_samples: int
    tier_definitions: Dict[str, str]
    target_distribution: Dict[str, int]
    features_whitelist: Dict[str, List[str]]
    validation_strategy: str


class MLDemandModelEvaluationResponse(BaseModel):
    governance_status: str
    selected_model_metrics: Dict[str, Any]
    majority_baseline_comparison: Dict[str, Any]
    candidate_comparison: List[Dict[str, Any]]
