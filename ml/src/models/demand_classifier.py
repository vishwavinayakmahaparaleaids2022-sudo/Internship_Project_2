"""
Layer 3: Experimental SKU Demand Tier Classifier Wrapper.
Classifies products into 4 cross-sectional demand tiers (Zero, Low, Moderate, High).
STRICT GOVERNANCE: EXPERIMENTAL DEMONSTRATION ONLY.
MUST NOT BE USED FOR REPLENISHMENT OR OPERATIONAL INVENTORY DECISIONS.
"""
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import joblib
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline

from ml.config import (
    DEMAND_CLASSIFIER_CATEGORICAL_FEATURES,
    DEMAND_CLASSIFIER_NUMERICAL_FEATURES,
    DEMAND_CLASSIFIER_MODEL_PATH,
    DEMAND_PROHIBITED_FEATURES,
    DEMAND_TIER_LABELS,
    DEMAND_TIER_NAMES,
)


def validate_demand_feature_matrix(X: pd.DataFrame) -> pd.DataFrame:
    """
    Verifies that no target components, order-derived attributes, or arbitrary IDs
    enter the feature space of the demand tier classifier. Returns validated DataFrame
    with exactly whitelisted features in standard order.
    """
    leakage = set(X.columns).intersection(set(DEMAND_PROHIBITED_FEATURES))
    if leakage:
        raise ValueError(
            f"Feature leakage detected! Prohibited columns present in demand feature matrix: {sorted(leakage)}"
        )

    expected = DEMAND_CLASSIFIER_CATEGORICAL_FEATURES + DEMAND_CLASSIFIER_NUMERICAL_FEATURES
    missing = set(expected) - set(X.columns)
    if missing:
        raise ValueError(f"Missing required feature columns for demand classifier: {sorted(missing)}")

    return X[expected].copy()


class DemandTierClassifier:
    """
    Experimental Classifier wrapper for SKU Demand Tier Prediction.
    Provides multi-class inference, probability estimates, and feature importance.
    """

    def __init__(self, pipeline: Pipeline, metadata: Optional[Dict[str, Any]] = None):
        self.pipeline = pipeline
        self.metadata = metadata or {}
        self.governance_status = "EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE"

    def predict(self, X: pd.DataFrame) -> np.ndarray:
        """
        Generate integer class predictions (0 = Zero, 1 = Low, 2 = Moderate, 3 = High).
        """
        X_clean = validate_demand_feature_matrix(X)
        return self.pipeline.predict(X_clean)

    def predict_labels(self, X: pd.DataFrame) -> List[str]:
        """
        Generate human-readable tier names ('Zero', 'Low', 'Moderate', 'High').
        """
        preds = self.predict(X)
        return [DEMAND_TIER_LABELS.get(int(p), "Unknown") for p in preds]

    def predict_proba(self, X: pd.DataFrame) -> np.ndarray:
        """
        Generate class probabilities across all 4 demand tiers.
        """
        X_clean = validate_demand_feature_matrix(X)
        return self.pipeline.predict_proba(X_clean)

    def predict_tier_summary(self, X: pd.DataFrame) -> Dict[str, int]:
        """
        Summarizes distribution of predicted tiers for the input dataset.
        """
        labels = self.predict_labels(X)
        counts = {tier: 0 for tier in DEMAND_TIER_NAMES}
        for lbl in labels:
            if lbl in counts:
                counts[lbl] += 1
        return counts

    def predict_with_explanations(self, X: pd.DataFrame) -> List[Dict[str, Any]]:
        """
        Returns rich prediction records with predicted tier, probabilities, confidence,
        and governance disclaimer.
        """
        X_clean = validate_demand_feature_matrix(X)
        preds = self.pipeline.predict(X_clean)
        probs = self.pipeline.predict_proba(X_clean)

        results = []
        for i in range(len(X_clean)):
            tier_int = int(preds[i])
            tier_label = DEMAND_TIER_LABELS.get(tier_int, "Unknown")
            prob_dict = {
                DEMAND_TIER_LABELS[j]: round(float(probs[i, j]), 4)
                for j in range(probs.shape[1])
            }
            results.append({
                "index": i,
                "predicted_tier_id": tier_int,
                "predicted_tier": tier_label,
                "tier_probabilities": prob_dict,
                "confidence": round(float(np.max(probs[i])), 4),
                "governance_note": self.governance_status,
            })
        return results

    def get_feature_importance(self, as_dict: bool = False) -> Union[pd.DataFrame, Dict[str, float], None]:
        """
        Extracts feature importances if supported by underlying classifier.
        Returns pd.DataFrame or Dict[str, float] if as_dict=True.
        """
        try:
            preprocessor = self.pipeline.named_steps.get("preprocessor")
            classifier = self.pipeline.named_steps.get("classifier")

            if preprocessor is None or classifier is None:
                return None

            feature_names = preprocessor.get_feature_names_out()

            if hasattr(classifier, "feature_importances_"):
                importances = classifier.feature_importances_
                df_imp = pd.DataFrame({
                    "feature": feature_names,
                    "importance": importances,
                }).sort_values(by="importance", ascending=False).reset_index(drop=True)
                if as_dict:
                    return dict(zip(df_imp["feature"], [round(float(v), 4) for v in df_imp["importance"]]))
                return df_imp

            elif hasattr(classifier, "coef_"):
                # Average absolute coefficient across all 4 classes
                mean_abs_coef = np.mean(np.abs(classifier.coef_), axis=0)
                df_coef = pd.DataFrame({
                    "feature": feature_names,
                    "mean_abs_impact": mean_abs_coef,
                }).sort_values(by="mean_abs_impact", ascending=False).reset_index(drop=True)
                if as_dict:
                    return dict(zip(df_coef["feature"], [round(float(v), 4) for v in df_coef["mean_abs_impact"]]))
                return df_coef

        except Exception:
            return None

        return None

    def save(self, filepath: Union[Path, str]) -> None:
        """
        Serializes predictor pipeline to disk via Joblib.
        """
        path = Path(filepath)
        path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump(self.pipeline, str(path))

    @classmethod
    def load(
        cls,
        filepath: Optional[Union[Path, str]] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> "DemandTierClassifier":
        """
        Loads serialized predictor pipeline from disk.
        """
        target_path = Path(filepath) if filepath is not None else DEMAND_CLASSIFIER_MODEL_PATH
        if not target_path.exists():
            raise FileNotFoundError(f"Model file not found at: {target_path}")
        pipeline = joblib.load(str(target_path))
        return cls(pipeline=pipeline, metadata=metadata)
