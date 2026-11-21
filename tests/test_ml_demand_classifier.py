"""
Unit and integration tests for Layer 3: Experimental ML Demand Tier Classifier.
Verifies feature whitelist enforcement, anti-leakage guards, model inference,
probability calibration, feature importance, and governance metadata.
"""
import os
import json
import pytest
import pandas as pd
import numpy as np

from ml.config import (
    DEMAND_CLASSIFIER_MODEL_PATH,
    DEMAND_CLASSIFIER_METADATA_PATH,
    DEMAND_CLASSIFIER_CATEGORICAL_FEATURES,
    DEMAND_CLASSIFIER_NUMERICAL_FEATURES,
    DEMAND_PROHIBITED_FEATURES,
    DEMAND_TIER_NAMES,
)
from ml.src.models.demand_classifier import (
    DemandTierClassifier,
    validate_demand_feature_matrix,
)


def test_anti_leakage_feature_validation_rejection():
    """
    Verifies that validate_demand_feature_matrix raises ValueError when prohibited
    target/leakage/identifier columns are present in the input DataFrame.
    """
    for bad_col in DEMAND_PROHIBITED_FEATURES:
        df_invalid = pd.DataFrame({
            "sport_category": ["Running"],
            "brand": ["Kalenji"],
            "price": [1500.0],
            "discount_pct": [10.0],
            "rating": [4.2],
            bad_col: [1],
        })
        with pytest.raises(ValueError, match="Feature leakage detected"):
            validate_demand_feature_matrix(df_invalid)


def test_feature_whitelist_missing_required_column_rejection():
    """
    Verifies that validate_demand_feature_matrix raises ValueError when any required
    whitelisted feature is missing.
    """
    df_missing = pd.DataFrame({
        "sport_category": ["Running"],
        "brand": ["Kalenji"],
        "price": [1500.0],
        # "discount_pct" missing
        "rating": [4.2],
    })
    with pytest.raises(ValueError, match="Missing required feature columns"):
        validate_demand_feature_matrix(df_missing)


def test_feature_whitelist_acceptance():
    """
    Verifies that validate_demand_feature_matrix accepts and returns a clean DataFrame
    containing exactly the whitelisted categorical and numerical columns in order.
    """
    df_valid = pd.DataFrame({
        "sport_category": ["Running", "Football"],
        "brand": ["Kalenji", "Kipsta"],
        "price": [1500.0, 899.0],
        "discount_pct": [10.0, 5.0],
        "rating": [4.2, 4.5],
        "arbitrary_extra_col": ["ignored", "ignored"],
    })
    cleaned = validate_demand_feature_matrix(df_valid)
    expected_cols = DEMAND_CLASSIFIER_CATEGORICAL_FEATURES + DEMAND_CLASSIFIER_NUMERICAL_FEATURES
    assert list(cleaned.columns) == expected_cols
    assert len(cleaned) == 2


def test_demand_classifier_loading_and_inference():
    """
    Verifies that the serialized demand classifier loads correctly from disk
    and produces valid predictions, labels, and probability distributions.
    """
    assert os.path.exists(DEMAND_CLASSIFIER_MODEL_PATH), "Model artifact does not exist."
    classifier = DemandTierClassifier.load()

    test_input = pd.DataFrame([
        {"sport_category": "Running", "brand": "Kalenji", "price": 1200.0, "discount_pct": 10.0, "rating": 4.1},
        {"sport_category": "Cycling", "brand": "Btwin", "price": 18500.0, "discount_pct": 15.0, "rating": 4.6},
        {"sport_category": "Fitness", "brand": "Domyos", "price": 450.0, "discount_pct": 0.0, "rating": 3.8},
    ])

    # Raw integer predictions
    preds = classifier.predict(test_input)
    assert len(preds) == 3
    assert all(p in [0, 1, 2, 3] for p in preds)

    # String labels
    labels = classifier.predict_labels(test_input)
    assert len(labels) == 3
    assert all(l in DEMAND_TIER_NAMES for l in labels)

    # Probabilities
    probas = classifier.predict_proba(test_input)
    assert probas.shape == (3, 4)
    # Each row sums to ~1.0
    for row in probas:
        assert np.isclose(np.sum(row), 1.0, atol=1e-4)

    # Tier summary
    summary = classifier.predict_tier_summary(test_input)
    assert sum(summary.values()) == 3


def test_demand_classifier_feature_importance():
    """
    Verifies that feature importance is extracted properly and is sorted in descending order.
    """
    classifier = DemandTierClassifier.load()
    fi = classifier.get_feature_importance(as_dict=True)
    assert isinstance(fi, dict)
    assert len(fi) > 0

    values = list(fi.values())
    assert values == sorted(values, reverse=True)


def test_demand_classifier_governance_and_metadata():
    """
    Verifies that the serialized metadata contains mandatory governance warnings,
    anti-leakage checks, and honest comparison to the majority baseline.
    """
    assert os.path.exists(DEMAND_CLASSIFIER_METADATA_PATH), "Metadata file does not exist."
    with open(DEMAND_CLASSIFIER_METADATA_PATH, "r", encoding="utf-8") as f:
        meta = json.load(f)

    assert "governance_status" in meta
    assert "EXPERIMENTAL DEMONSTRATION ONLY" in meta["governance_status"].upper()
    assert "NOT FOR OPERATIONAL INVENTORY USE" in meta["governance_status"].upper()

    assert meta["dataset_samples"] == 750
    assert meta["target_distribution"] == {"Zero": 265, "Low": 297, "Moderate": 132, "High": 56}

    # Verify Dummy baseline beats Random Forest in raw accuracy
    rf_acc = meta["selected_model_metrics"]["accuracy"]
    assert rf_acc < 0.396, "Random Forest should not surpass majority class accuracy (~0.396) due to weak cross-sectional signal"
