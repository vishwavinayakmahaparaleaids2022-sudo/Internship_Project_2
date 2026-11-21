"""
Training and evaluation pipeline for Experimental SKU Demand Tier Classifier.
Executes 5-Fold Stratified Cross-Validation across candidate architectures,
computes multi-class metrics, serializes experimental model, and records governance metadata.
"""
import json
import logging
import sqlite3
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Tuple

import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Add project root to sys.path
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ml.config import (
    DB_PATH,
    DEMAND_CLASSIFIER_CATEGORICAL_FEATURES,
    DEMAND_CLASSIFIER_NUMERICAL_FEATURES,
    DEMAND_PROHIBITED_FEATURES,
    DEMAND_TIER_LABELS,
    DEMAND_TIER_NAMES,
    METRICS_DIR,
    MODELS_DIR,
    RANDOM_STATE,
)
from ml.src.models.demand_classifier import (
    DemandTierClassifier,
    validate_demand_feature_matrix,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("ml.training.demand_classifier")


def build_demand_preprocessor() -> ColumnTransformer:
    """
    Constructs preprocessing pipeline for demand tier classification.
    """
    numeric_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    categorical_pipe = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="constant", fill_value="missing")),
            ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("num", numeric_pipe, DEMAND_CLASSIFIER_NUMERICAL_FEATURES),
            ("cat", categorical_pipe, DEMAND_CLASSIFIER_CATEGORICAL_FEATURES),
        ],
        remainder="drop",
    )


def load_demand_training_data() -> Tuple[pd.DataFrame, pd.Series, pd.DataFrame]:
    """
    Loads product attributes and computes ground-truth 4-tier demand labels.
    """
    conn = sqlite3.connect(str(DB_PATH))
    query = """
        SELECT 
            p.product_id,
            p.product_name,
            p.sport_category,
            p.brand,
            p.price,
            p.discount_pct,
            p.rating,
            COUNT(o.order_id) AS total_orders
        FROM products p
        LEFT JOIN orders o ON p.product_id = o.product_id
        GROUP BY p.product_id
        ORDER BY p.product_id ASC
    """
    try:
        df = pd.read_sql_query(query, conn)
    finally:
        conn.close()

    def get_tier(orders: int) -> int:
        if orders == 0:
            return 0  # Zero
        elif orders == 1:
            return 1  # Low
        elif orders == 2:
            return 2  # Moderate
        else:
            return 3  # High

    df["target_tier"] = df["total_orders"].apply(get_tier)

    feature_cols = DEMAND_CLASSIFIER_CATEGORICAL_FEATURES + DEMAND_CLASSIFIER_NUMERICAL_FEATURES
    X = df[feature_cols].copy()
    validate_demand_feature_matrix(X)
    y = df["target_tier"].copy()

    return X, y, df


def run_training_pipeline() -> Dict[str, Any]:
    """
    Executes cross-validation, benchmarking, serialization, and reporting.
    """
    logger.info("=" * 60)
    logger.info("STARTING EXPERIMENTAL DEMAND TIER CLASSIFIER PIPELINE")
    logger.info("=" * 60)

    X, y, df_full = load_demand_training_data()
    total_samples = len(X)
    tier_counts = y.value_counts().sort_index().to_dict()

    logger.info(f"Loaded {total_samples} products.")
    logger.info(f"Class distribution: {tier_counts} (Names: {DEMAND_TIER_NAMES})")

    candidates = {
        "Dummy_Baseline": lambda: Pipeline(
            steps=[
                ("preprocessor", build_demand_preprocessor()),
                ("classifier", DummyClassifier(strategy="most_frequent")),
            ]
        ),
        "Logistic_Regression": lambda: Pipeline(
            steps=[
                ("preprocessor", build_demand_preprocessor()),
                (
                    "classifier",
                    LogisticRegression(
                        max_iter=1000,
                        random_state=RANDOM_STATE,
                        class_weight="balanced",
                    ),
                ),
            ]
        ),
        "Random_Forest": lambda: Pipeline(
            steps=[
                ("preprocessor", build_demand_preprocessor()),
                (
                    "classifier",
                    RandomForestClassifier(
                        n_estimators=100,
                        max_depth=4,
                        random_state=RANDOM_STATE,
                        class_weight="balanced",
                    ),
                ),
            ]
        ),
    }

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    benchmarks = []
    model_oof_data: Dict[str, Any] = {}

    for name, factory in candidates.items():
        oof_preds = np.zeros(total_samples)
        oof_probs = np.zeros((total_samples, len(DEMAND_TIER_NAMES)))

        fold_accuracies = []
        fold_bal_accs = []
        fold_macro_f1s = []

        for train_idx, val_idx in skf.split(X, y):
            pipe = factory()
            X_tr, y_tr = X.iloc[train_idx], y.iloc[train_idx]
            X_val, y_val = X.iloc[val_idx], y.iloc[val_idx]

            pipe.fit(X_tr, y_tr)
            preds_val = pipe.predict(X_val)
            oof_preds[val_idx] = preds_val

            if hasattr(pipe, "predict_proba"):
                oof_probs[val_idx] = pipe.predict_proba(X_val)

            fold_accuracies.append(accuracy_score(y_val, preds_val))
            fold_bal_accs.append(balanced_accuracy_score(y_val, preds_val))
            fold_macro_f1s.append(f1_score(y_val, preds_val, average="macro", zero_division=0))

        # Overall OOF metrics
        acc = float(accuracy_score(y, oof_preds))
        bal_acc = float(balanced_accuracy_score(y, oof_preds))
        macro_f1 = float(f1_score(y, oof_preds, average="macro", zero_division=0))

        cm = confusion_matrix(y, oof_preds, labels=[0, 1, 2, 3])
        rep = classification_report(
            y, oof_preds, labels=[0, 1, 2, 3], target_names=DEMAND_TIER_NAMES, output_dict=True, zero_division=0
        )

        model_oof_data[name] = {
            "accuracy": round(acc, 4),
            "balanced_accuracy": round(bal_acc, 4),
            "macro_f1": round(macro_f1, 4),
            "cv_accuracy_std": round(float(np.std(fold_accuracies)), 4),
            "cv_macro_f1_std": round(float(np.std(fold_macro_f1s)), 4),
            "confusion_matrix": cm.tolist(),
            "per_class_metrics": {
                tier: {
                    "precision": round(float(rep[tier]["precision"]), 4),
                    "recall": round(float(rep[tier]["recall"]), 4),
                    "f1_score": round(float(rep[tier]["f1-score"]), 4),
                    "support": int(rep[tier]["support"]),
                }
                for tier in DEMAND_TIER_NAMES
            },
        }

        benchmarks.append({
            "model_name": name,
            "cv_accuracy_mean": round(acc, 4),
            "cv_accuracy_std": round(float(np.std(fold_accuracies)), 4),
            "cv_balanced_accuracy": round(bal_acc, 4),
            "cv_macro_f1_mean": round(macro_f1, 4),
            "cv_macro_f1_std": round(float(np.std(fold_macro_f1s)), 4),
        })

    comp_df = pd.DataFrame(benchmarks).sort_values(by="cv_macro_f1_mean", ascending=False).reset_index(drop=True)
    logger.info("\n--- CANDIDATE DEMAND CLASSIFIER COMPARISON ---")
    logger.info("\n" + comp_df.to_string(index=False))

    # Selected model: Random Forest (highest balanced capacity & non-linear representation)
    selected_name = "Random_Forest"
    selected_factory = candidates[selected_name]
    best_pipe = selected_factory()
    best_pipe.fit(X, y)

    selected_predictor = DemandTierClassifier(pipeline=best_pipe)
    feature_imp_df = selected_predictor.get_feature_importance()

    # Save artifacts
    model_output_path = MODELS_DIR / "demand_classifier.joblib"
    selected_predictor.save(model_output_path)
    logger.info(f"Serialized demand classifier to: {model_output_path}")

    # Metadata artifact
    metadata = {
        "model_name": "Demand_Tier_Classifier (Random Forest)",
        "governance_status": "EXPERIMENTAL DEMONSTRATION ONLY — NOT FOR OPERATIONAL INVENTORY USE",
        "description": "Cross-sectional 4-tier demand categorization based on catalog attributes.",
        "artifact_file": "demand_classifier.joblib",
        "trained_at": datetime.utcnow().isoformat(),
        "random_state": RANDOM_STATE,
        "dataset_samples": total_samples,
        "tier_definitions": {
            "Zero": "0 orders (35.33%)",
            "Low": "1 order (39.60%)",
            "Moderate": "2 orders (17.60%)",
            "High": ">=3 orders (7.47%)",
        },
        "target_distribution": {DEMAND_TIER_NAMES[k]: v for k, v in tier_counts.items()},
        "features": {
            "categorical": DEMAND_CLASSIFIER_CATEGORICAL_FEATURES,
            "numerical": DEMAND_CLASSIFIER_NUMERICAL_FEATURES,
            "prohibited_enforced": DEMAND_PROHIBITED_FEATURES,
        },
        "validation_strategy": "5-Fold Stratified Cross-Validation",
        "selected_model_metrics": model_oof_data[selected_name],
        "majority_baseline_comparison": model_oof_data["Dummy_Baseline"],
    }

    metadata_path = MODELS_DIR / "demand_classifier_metadata.json"
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2)
    logger.info(f"Saved metadata to: {metadata_path}")

    # Metrics JSON
    comp_json_path = METRICS_DIR / "demand_classifier_comparison.json"
    comp_df.to_json(comp_json_path, orient="records", indent=2)

    detailed_metrics_path = METRICS_DIR / "demand_classifier_metrics.json"
    with open(detailed_metrics_path, "w") as f:
        json.dump(model_oof_data, f, indent=2)

    if feature_imp_df is not None:
        fi_path = METRICS_DIR / "demand_classifier_feature_importance.json"
        feature_imp_df.to_json(fi_path, orient="records", indent=2)

    logger.info("=" * 60)
    logger.info("EXPERIMENTAL DEMAND CLASSIFIER PIPELINE COMPLETED")
    logger.info("=" * 60)

    return {
        "selected_model": selected_name,
        "comparison_table": comp_df.to_dict(orient="records"),
        "metrics": model_oof_data[selected_name],
    }


if __name__ == "__main__":
    run_training_pipeline()
