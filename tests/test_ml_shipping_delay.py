"""
Unit and integration tests for ML Pipeline Infrastructure and Shipping Delay Prediction (Phase 3B).
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd
import pytest

from ml.config import (
    CATEGORICAL_FEATURES,
    MODELS_DIR,
    METRICS_DIR,
    NUMERICAL_FEATURES,
    PROHIBITED_FEATURES,
    RANDOM_STATE,
    TARGET_COLUMN,
)
from ml.src.data_loader import (
    engineer_order_features,
    filter_eligible_delivered_orders,
    load_shipping_data,
)
from ml.src.evaluation import cross_validate_pipeline, evaluate_pipeline
from ml.src.features import (
    chronological_train_test_split,
    get_feature_matrices,
    validate_feature_matrix,
)
from ml.src.metrics import calculate_classification_metrics
from ml.src.models.shipping_delay import ShippingDelayPredictor
from ml.src.preprocessing import build_preprocessing_pipeline


def test_data_loader_extraction():
    """Verify data extraction loads 750 records with complete columns."""
    df = load_shipping_data()
    assert len(df) == 750
    expected_cols = [
        "order_id", "order_date", "customer_id", "product_id", "order_amount",
        "quantity", "payment_method", "order_status", "shipping_method",
        "shipping_cost", "delivery_location", "expected_delivery_date",
        "actual_delivery_date", "delivery_delay_days", "delay_prediction"
    ]
    for col in expected_cols:
        assert col in df.columns


def test_filter_eligible_delivered_orders():
    """Verify ground-truth filtering excludes non-delivered orders and records audit counts."""
    raw_df = load_shipping_data()
    delivered_df, audit = filter_eligible_delivered_orders(raw_df)

    assert len(delivered_df) == 501
    assert audit["total_records"] == 750
    assert audit["eligible_delivered_records"] == 501
    assert audit["excluded_records"] == 249
    assert audit["excluded_breakdown"] == {
        "Processing": 92,
        "Shipped": 92,
        "Cancelled": 37,
        "Returned": 28,
    }
    assert audit["target_distribution"]["delayed_1"] == 319
    assert audit["target_distribution"]["on_time_0"] == 182
    assert audit["target_distribution"]["delayed_pct"] == 63.67


def test_engineer_order_features():
    """Verify feature engineering derives order-time attributes without temporal leakage."""
    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)

    assert "planned_lead_time_days" in enriched.columns
    assert "order_month" in enriched.columns
    assert "order_day_of_week" in enriched.columns
    assert "unit_price" in enriched.columns
    assert TARGET_COLUMN in enriched.columns

    # Verify lead time is strictly non-negative
    assert (enriched["planned_lead_time_days"] >= 0).all()
    # Verify month range 1-12 and day of week 0-6
    assert enriched["order_month"].between(1, 12).all()
    assert enriched["order_day_of_week"].between(0, 6).all()


def test_leakage_prevention_validation():
    """Verify validator strictly rejects prohibited and leaking features."""
    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)

    # Valid feature matrix passes
    X = enriched[CATEGORICAL_FEATURES + NUMERICAL_FEATURES].copy()
    validate_feature_matrix(X)

    # Injecting each prohibited feature must raise ValueError
    for prohibited_col in PROHIBITED_FEATURES:
        X_leaked = X.copy()
        X_leaked[prohibited_col] = 123
        with pytest.raises(ValueError, match="CRITICAL TARGET LEAKAGE DETECTED"):
            validate_feature_matrix(X_leaked)

    # Missing required feature must raise ValueError
    X_missing = X.drop(columns=[NUMERICAL_FEATURES[0]])
    with pytest.raises(ValueError, match="Missing required feature columns"):
        validate_feature_matrix(X_missing)


def test_chronological_train_test_split():
    """Verify chronological split strictly enforces temporal ordering without future leakage."""
    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)

    train_df, test_df = chronological_train_test_split(enriched, test_size=0.20, date_col="order_date")

    assert len(train_df) == 400
    assert len(test_df) == 101
    assert len(train_df) + len(test_df) == 501

    train_max_date = pd.to_datetime(train_df["order_date"]).max()
    test_min_date = pd.to_datetime(test_df["order_date"]).min()

    assert train_max_date <= test_min_date


def test_preprocessing_pipeline_transform():
    """Verify preprocessing pipeline applies correct scaling and one-hot encoding."""
    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)
    X, y = get_feature_matrices(enriched)

    preprocessor = build_preprocessing_pipeline()
    X_trans = preprocessor.fit_transform(X)

    assert isinstance(X_trans, np.ndarray)
    assert X_trans.shape[0] == len(X)
    assert not np.isnan(X_trans).any()


def test_metrics_calculation_known_vectors():
    """Verify metric computation against deterministic synthetic test vectors."""
    y_true = np.array([1, 1, 0, 0, 1])
    y_pred = np.array([1, 0, 0, 0, 1])
    y_prob = np.array([0.9, 0.4, 0.2, 0.1, 0.8])

    metrics = calculate_classification_metrics(y_true, y_pred, y_prob)

    # 4 correct out of 5 -> 80% accuracy
    assert metrics["accuracy"] == 0.8
    # TP=2, FP=0 -> Precision=1.0
    assert metrics["precision"] == 1.0
    # TP=2, FN=1 -> Recall=2/3 = 0.6667
    assert metrics["recall"] == pytest.approx(0.6667, abs=1e-3)
    # TN=2, FP=0 -> Specificity=1.0
    assert metrics["specificity"] == 1.0
    # Operational cost: 1 FN * 500 = 500 INR
    assert metrics["operational_cost"]["total_penalty_inr"] == 500.0


def test_serialized_predictor_reload_and_predictions():
    """Verify that serialized model file exists, reloads cleanly, and outputs consistent predictions."""
    model_path = MODELS_DIR / "shipping_delay_model.joblib"
    assert model_path.exists(), f"Model artifact missing at {model_path}"

    predictor = ShippingDelayPredictor.load(model_path)

    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)
    train_df, test_df = chronological_train_test_split(enriched, test_size=0.20)
    X_test = test_df[CATEGORICAL_FEATURES + NUMERICAL_FEATURES].copy()

    preds = predictor.predict(X_test)
    assert len(preds) == len(X_test)
    assert set(preds).issubset({0, 1})

    probs = predictor.predict_proba(X_test)
    assert probs.shape == (len(X_test), 2)
    assert (probs >= 0.0).all() and (probs <= 1.0).all()
    assert np.allclose(probs.sum(axis=1), 1.0)


def test_predictor_risk_assessment_tiers():
    """Verify operational risk tier categorization and actionable recommendations."""
    model_path = MODELS_DIR / "shipping_delay_model.joblib"
    predictor = ShippingDelayPredictor.load(model_path)

    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)
    _, test_df = chronological_train_test_split(enriched, test_size=0.20)
    X_test = test_df[CATEGORICAL_FEATURES + NUMERICAL_FEATURES].copy()

    risk_results = predictor.predict_risk(X_test)
    assert len(risk_results) == len(X_test)

    valid_tiers = {"Low", "Moderate", "High"}
    for item in risk_results:
        assert item["risk_level"] in valid_tiers
        assert 0.0 <= item["delay_probability"] <= 1.0
        assert 0.0 <= item["on_time_probability"] <= 1.0
        assert "operational_recommendation" in item

        if item["delay_probability"] >= 0.65:
            assert item["risk_level"] == "High"
        elif item["delay_probability"] >= 0.35:
            assert item["risk_level"] == "Moderate"
        else:
            assert item["risk_level"] == "Low"


def test_metadata_and_metrics_artifacts():
    """Verify that all required metadata and metrics JSON artifacts exist and are valid."""
    metadata_path = MODELS_DIR / "shipping_delay_metadata.json"
    comparison_path = METRICS_DIR / "model_comparison.json"
    cm_path = METRICS_DIR / "confusion_matrix.json"

    assert metadata_path.exists()
    assert comparison_path.exists()
    assert cm_path.exists()

    with open(metadata_path, "r") as f:
        meta = json.load(f)
    assert meta["model_name"] == "Logistic_Regression"
    assert meta["dataset"]["eligible_delivered_rows"] == 501
    assert meta["dataset"]["train_samples"] == 400
    assert meta["dataset"]["test_samples"] == 101

    with open(comparison_path, "r") as f:
        comp = json.load(f)
    assert len(comp) == 4
    model_names = {c["model_name"] for c in comp}
    assert model_names == {"Dummy_Baseline", "Logistic_Regression", "Random_Forest", "Hist_Gradient_Boosting"}

    with open(cm_path, "r") as f:
        cm = json.load(f)
    assert cm["true_negatives"] + cm["false_positives"] + cm["false_negatives"] + cm["true_positives"] == 101


def test_predictor_custom_decision_threshold():
    """Verify that customizable decision thresholds dynamically adjust alert volume."""
    model_path = MODELS_DIR / "shipping_delay_model.joblib"
    predictor = ShippingDelayPredictor.load(model_path)

    raw_df = load_shipping_data()
    delivered_df, _ = filter_eligible_delivered_orders(raw_df)
    enriched = engineer_order_features(delivered_df)
    _, test_df = chronological_train_test_split(enriched, test_size=0.20)
    X_test = test_df[CATEGORICAL_FEATURES + NUMERICAL_FEATURES].copy()

    preds_50 = predictor.predict(X_test, decision_threshold=0.50)
    preds_65 = predictor.predict(X_test, decision_threshold=0.65)
    preds_80 = predictor.predict(X_test, decision_threshold=0.80)

    # Higher threshold must produce fewer or equal delay alerts
    assert preds_50.sum() >= preds_65.sum() >= preds_80.sum()
    assert preds_50.sum() == 90
    assert preds_65.sum() == 61

    risk_results_65 = predictor.predict_risk(X_test, decision_threshold=0.65)
    assert sum(r["is_delayed"] for r in risk_results_65) == 61


def test_validation_audit_artifact_integrity():
    """Verify that shipping delay validation audit metrics are properly persisted."""
    audit_json_path = METRICS_DIR / "shipping_delay_validation_audit.json"
    assert audit_json_path.exists(), f"Validation audit file missing at {audit_json_path}"

    with open(audit_json_path, "r") as f:
        audit = json.load(f)

    assert "task1_alert_rate_investigation" in audit
    assert "task2_oof_threshold_sweep" in audit
    assert "task3_cost_sensitivity" in audit
    assert "task4_temporal_validation" in audit
    assert "task5_calibration" in audit
    assert "task6_holdout_threshold_eval" in audit

    assert audit["task1_alert_rate_investigation"]["intercept"] > 0
    assert audit["task5_calibration"]["brier_skill_score"] < 0

