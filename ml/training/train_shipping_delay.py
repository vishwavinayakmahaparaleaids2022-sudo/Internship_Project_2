"""
Training pipeline and benchmarking script for Shipping Delay Prediction.
Executes data extraction, filtering, chronological splitting, multi-model evaluation,
model selection, serialization, and reporting.
"""
import json
import logging
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Dict

import numpy as np
import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline

from ml.config import (
    CATEGORICAL_FEATURES,
    CV_FOLDS,
    DB_PATH,
    METRICS_DIR,
    MODELS_DIR,
    NUMERICAL_FEATURES,
    PROHIBITED_FEATURES,
    RANDOM_STATE,
    REPORTS_DIR,
    TARGET_COLUMN,
    TEST_SIZE,
)
from ml.src.data_loader import (
    engineer_order_features,
    filter_eligible_delivered_orders,
    load_shipping_data,
)
from ml.src.evaluation import benchmark_candidate_models
from ml.src.features import chronological_train_test_split, get_feature_matrices
from ml.src.models.shipping_delay import ShippingDelayPredictor
from ml.src.preprocessing import build_preprocessing_pipeline

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)],
)
logger = logging.getLogger("ml.training.shipping_delay")


def create_candidate_pipelines() -> Dict[str, Any]:
    """
    Build factory functions for baseline and candidate classification pipelines.
    """
    return {
        "Dummy_Baseline": lambda: Pipeline(
            steps=[
                ("preprocessor", build_preprocessing_pipeline()),
                ("classifier", DummyClassifier(strategy="most_frequent")),
            ]
        ),
        "Logistic_Regression": lambda: Pipeline(
            steps=[
                ("preprocessor", build_preprocessing_pipeline()),
                (
                    "classifier",
                    LogisticRegression(
                        C=1.0,
                        max_iter=1000,
                        random_state=RANDOM_STATE,
                    ),
                ),
            ]
        ),
        "Random_Forest": lambda: Pipeline(
            steps=[
                ("preprocessor", build_preprocessing_pipeline()),
                (
                    "classifier",
                    RandomForestClassifier(
                        n_estimators=100,
                        max_depth=4,
                        min_samples_split=5,
                        random_state=RANDOM_STATE,
                    ),
                ),
            ]
        ),
        "Hist_Gradient_Boosting": lambda: Pipeline(
            steps=[
                ("preprocessor", build_preprocessing_pipeline()),
                (
                    "classifier",
                    HistGradientBoostingClassifier(
                        max_iter=100,
                        max_depth=3,
                        random_state=RANDOM_STATE,
                    ),
                ),
            ]
        ),
    }


def run_training_pipeline() -> Dict[str, Any]:
    """
    Main training execution function.
    """
    logger.info("=" * 60)
    logger.info("STARTING SHIPPING DELAY MODEL TRAINING PIPELINE")
    logger.info("=" * 60)

    # 1. Load data from SQLite database
    logger.info(f"Extracting shipping records from database: {DB_PATH}")
    raw_df = load_shipping_data(db_path=DB_PATH)
    logger.info(f"Extracted {len(raw_df)} total shipping records.")

    # 2. Filter eligible delivered orders
    delivered_df, audit_meta = filter_eligible_delivered_orders(raw_df)
    logger.info(
        f"Eligible delivered ground-truth records: {audit_meta['eligible_delivered_records']} / {audit_meta['total_records']}"
    )
    logger.info(f"Excluded records breakdown: {audit_meta['excluded_breakdown']}")
    logger.info(f"Target distribution (Delivered): {audit_meta['target_distribution']}")

    # 3. Engineer order-time features
    logger.info("Engineering strictly order-time derivable features...")
    enriched_df = engineer_order_features(delivered_df)

    # 4. Chronological train/test split (80% train, 20% test)
    logger.info(f"Performing chronological holdout split (test_size={TEST_SIZE})...")
    train_df, test_df = chronological_train_test_split(
        enriched_df, test_size=TEST_SIZE, date_col="order_date"
    )

    train_start = train_df["order_date"].min()
    train_end = train_df["order_date"].max()
    test_start = test_df["order_date"].min()
    test_end = test_df["order_date"].max()

    logger.info(f"Training split: {len(train_df)} samples ({train_start} to {train_end})")
    logger.info(f"Test split:     {len(test_df)} samples ({test_start} to {test_end})")

    # 5. Extract feature matrices and enforce zero leakage
    X_train, y_train = get_feature_matrices(train_df, target_col=TARGET_COLUMN)
    X_test, y_test = get_feature_matrices(test_df, target_col=TARGET_COLUMN)

    logger.info(f"Feature set size: {X_train.shape[1]} features (Categorical: {len(CATEGORICAL_FEATURES)}, Numerical: {len(NUMERICAL_FEATURES)})")
    logger.info(f"Train label balance: Delayed={int(y_train.sum())} ({y_train.mean():.1%}), On-Time={int((1 - y_train).sum())}")
    logger.info(f"Test label balance:  Delayed={int(y_test.sum())} ({y_test.mean():.1%}), On-Time={int((1 - y_test).sum())}")

    # 6. Benchmark candidate models
    logger.info(f"Benchmarking candidate models with {CV_FOLDS}-Fold Stratified CV on training split...")
    candidates = create_candidate_pipelines()
    comparison_df, full_details = benchmark_candidate_models(
        candidates, X_train, y_train, X_test, y_test
    )

    logger.info("\n--- CANDIDATE BENCHMARK RESULTS ---")
    logger.info("\n" + comparison_df.to_string(index=False))

    # 7. Model Selection
    # Exclude naive Dummy baseline from production selection, keeping it for benchmarking
    ml_candidates_df = comparison_df[comparison_df["model_name"] != "Dummy_Baseline"].reset_index(drop=True)
    best_candidate_row = ml_candidates_df.iloc[0]
    best_model_name = str(best_candidate_row["model_name"])
    logger.info(f"\nSELECTED BEST ML MODEL: {best_model_name}")
    logger.info(
        f"Test Macro F1: {best_candidate_row['test_macro_f1']} | Test Acc: {best_candidate_row['test_accuracy']} | "
        f"Test Bal Acc: {best_candidate_row['test_balanced_accuracy']} | Test Recall: {best_candidate_row['test_recall']} | "
        f"Test Spec: {best_candidate_row['test_specificity']} | Penalty: INR {best_candidate_row['test_penalty_inr']}"
    )

    # 8. Refit selected model on full training set
    selected_factory = candidates[best_model_name]
    best_pipeline = selected_factory()
    best_pipeline.fit(X_train, y_train)

    predictor = ShippingDelayPredictor(pipeline=best_pipeline)

    # 9. Extract feature importance if available
    feature_importance_df = predictor.get_feature_importance()
    if feature_importance_df is not None:
        logger.info("\nTop 10 Influential Features:")
        logger.info("\n" + feature_importance_df.head(10).to_string(index=False))

    # 10. Persist Model and Artifacts
    model_output_path = MODELS_DIR / "shipping_delay_model.joblib"
    predictor.save(model_output_path)
    logger.info(f"Serialized best model pipeline to: {model_output_path}")

    # Prepare metadata dictionary
    best_test_eval = full_details[best_model_name]["test_evaluation"]
    best_cv_eval = full_details[best_model_name]["cv_validation"]

    metadata: Dict[str, Any] = {
        "model_name": best_model_name,
        "artifact_file": "shipping_delay_model.joblib",
        "trained_at": datetime.utcnow().isoformat(),
        "random_state": RANDOM_STATE,
        "dataset": {
            "source": "SQLite data/database/sports_retail.db",
            "total_shipping_rows": int(audit_meta["total_records"]),
            "eligible_delivered_rows": int(audit_meta["eligible_delivered_records"]),
            "excluded_non_delivered_rows": int(audit_meta["excluded_records"]),
            "excluded_breakdown": audit_meta["excluded_breakdown"],
            "train_samples": len(train_df),
            "test_samples": len(test_df),
            "split_strategy": "chronological",
            "train_date_range": [str(train_start), str(train_end)],
            "test_date_range": [str(test_start), str(test_end)],
            "train_target_distribution": {
                "delayed_1": int(y_train.sum()),
                "on_time_0": int((1 - y_train).sum()),
            },
            "test_target_distribution": {
                "delayed_1": int(y_test.sum()),
                "on_time_0": int((1 - y_test).sum()),
            },
        },
        "features": {
            "categorical": CATEGORICAL_FEATURES,
            "numerical": NUMERICAL_FEATURES,
            "target": TARGET_COLUMN,
            "prohibited_features_enforced": PROHIBITED_FEATURES,
        },
        "evaluation_metrics": {
            "cross_validation_5fold": best_cv_eval,
            "holdout_test": best_test_eval,
        },
    }

    metadata_output_path = MODELS_DIR / "shipping_delay_metadata.json"
    with open(metadata_output_path, "w") as f:
        json.dump(metadata, f, indent=2)
    logger.info(f"Saved model metadata to: {metadata_output_path}")

    # Save benchmark comparison
    comparison_output_path = METRICS_DIR / "model_comparison.json"
    comparison_df.to_json(comparison_output_path, orient="records", indent=2)
    logger.info(f"Saved candidate comparison metrics to: {comparison_output_path}")

    # Save confusion matrix details
    cm_output_path = METRICS_DIR / "confusion_matrix.json"
    with open(cm_output_path, "w") as f:
        json.dump(best_test_eval["confusion_matrix"], f, indent=2)
    logger.info(f"Saved test confusion matrix to: {cm_output_path}")

    # Save feature importance if present
    if feature_importance_df is not None:
        fi_output_path = METRICS_DIR / "feature_importance.json"
        feature_importance_df.to_json(fi_output_path, orient="records", indent=2)
        logger.info(f"Saved feature importance to: {fi_output_path}")

    logger.info("=" * 60)
    logger.info("TRAINING PIPELINE COMPLETED SUCCESSFULLY")
    logger.info("=" * 60)

    return {
        "best_model_name": best_model_name,
        "comparison_table": comparison_df.to_dict(orient="records"),
        "test_evaluation": best_test_eval,
        "cv_evaluation": best_cv_eval,
        "metadata": metadata,
    }


if __name__ == "__main__":
    run_training_pipeline()
