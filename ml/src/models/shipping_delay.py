"""
Shipping Delay Predictor model wrapper, inference engine, and persistence.
"""
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import joblib
import numpy as np
import pandas as pd
from sklearn.pipeline import Pipeline

from ml.config import CATEGORICAL_FEATURES, NUMERICAL_FEATURES, PROHIBITED_FEATURES
from ml.src.features import validate_feature_matrix


class ShippingDelayPredictor:
    """
    Production-grade predictor for Order Shipping Delay classification.
    Wraps preprocessor and classifier in a unified Scikit-Learn Pipeline.
    """

    def __init__(self, pipeline: Pipeline, metadata: Optional[Dict[str, Any]] = None):
        self.pipeline = pipeline
        self.metadata = metadata or {}

    def predict(self, X: pd.DataFrame, decision_threshold: float = 0.50) -> np.ndarray:
        """
        Generate binary predictions (0 = On-Time, 1 = Delayed).
        Supports customizable decision thresholds for operational tuning.
        """
        validate_feature_matrix(X)
        if decision_threshold == 0.50:
            return self.pipeline.predict(X)
        probs = self.predict_proba(X)
        return (probs[:, 1] >= decision_threshold).astype(int)

    def predict_proba(self, X: pd.DataFrame) -> np.ndarray:
        """
        Generate class probabilities [[P(On-Time), P(Delayed)], ...].
        """
        validate_feature_matrix(X)
        if hasattr(self.pipeline, "predict_proba"):
            return self.pipeline.predict_proba(X)
        elif hasattr(self.pipeline, "decision_function"):
            scores = self.pipeline.decision_function(X)
            p1 = 1 / (1 + np.exp(-scores))
            return np.column_stack([1 - p1, p1])
        else:
            preds = self.pipeline.predict(X)
            return np.column_stack([1 - preds, preds])

    def predict_risk(
        self,
        X: pd.DataFrame,
        low_threshold: float = 0.35,
        high_threshold: float = 0.65,
        decision_threshold: float = 0.50,
    ) -> List[Dict[str, Any]]:
        """
        Calculates operational risk assessment for a batch of orders.
        Returns probability, binary flag, risk tier, and proactive business recommendation.
        """
        validate_feature_matrix(X)
        probs = self.predict_proba(X)
        preds = self.predict(X, decision_threshold=decision_threshold)

        results: List[Dict[str, Any]] = []
        for i in range(len(X)):
            prob_delayed = float(probs[i, 1])
            is_delayed_flag = int(preds[i])

            if prob_delayed >= high_threshold:
                risk_level = "High"
                recommendation = "High delay likelihood (>65%). Recommend expedited dispatch or courier rerouting."
            elif prob_delayed >= low_threshold:
                risk_level = "Moderate"
                recommendation = "Moderate delay risk. Flag for active milestone tracking and carrier check-in."
            else:
                risk_level = "Low"
                recommendation = "On-time delivery expected. Standard dispatch priority."

            results.append({
                "index": int(i),
                "is_delayed": is_delayed_flag,
                "delay_probability": round(prob_delayed, 4),
                "on_time_probability": round(1.0 - prob_delayed, 4),
                "risk_level": risk_level,
                "operational_recommendation": recommendation,
            })

        return results

    def get_feature_importance(self) -> Optional[pd.DataFrame]:
        """
        Extracts feature importance or linear coefficients if supported by estimator.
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
                return df_imp

            elif hasattr(classifier, "coef_"):
                coefficients = classifier.coef_[0]
                df_coef = pd.DataFrame({
                    "feature": feature_names,
                    "coefficient": coefficients,
                    "abs_impact": np.abs(coefficients),
                }).sort_values(by="abs_impact", ascending=False).reset_index(drop=True)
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
    def load(cls, filepath: Union[Path, str], metadata: Optional[Dict[str, Any]] = None) -> "ShippingDelayPredictor":
        """
        Loads serialized predictor pipeline from disk.
        """
        path = Path(filepath)
        if not path.exists():
            raise FileNotFoundError(f"Model file not found at: {path}")
        pipeline = joblib.load(str(path))
        return cls(pipeline=pipeline, metadata=metadata)
