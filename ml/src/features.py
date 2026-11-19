"""
Feature management, whitelist enforcement, leakage prevention, and temporal splitting.
"""
from typing import List, Optional, Tuple, Union
import pandas as pd

from ml.config import (
    CATEGORICAL_FEATURES,
    NUMERICAL_FEATURES,
    PROHIBITED_FEATURES,
    TARGET_COLUMN,
    TEST_SIZE,
)


def validate_feature_matrix(X: pd.DataFrame) -> None:
    """
    Strictly verifies that no prohibited, target-leaking, or identifier columns
    enter the feature space. Raises ValueError if any violation is detected.
    """
    leakage = set(X.columns).intersection(set(PROHIBITED_FEATURES))
    if leakage:
        raise ValueError(
            f"CRITICAL TARGET LEAKAGE DETECTED! Prohibited columns present in feature matrix: {sorted(leakage)}"
        )

    expected_features = set(CATEGORICAL_FEATURES + NUMERICAL_FEATURES)
    current_features = set(X.columns)
    missing = expected_features - current_features
    if missing:
        raise ValueError(f"Missing required feature columns: {sorted(missing)}")


def get_feature_matrices(
    df: pd.DataFrame,
    target_col: Optional[str] = TARGET_COLUMN,
) -> Union[Tuple[pd.DataFrame, pd.Series], pd.DataFrame]:
    """
    Extracts whitelisted feature matrix X and optional target series y.
    Enforces strict column validation and zero target leakage.
    """
    feature_cols = CATEGORICAL_FEATURES + NUMERICAL_FEATURES
    
    # Check that required columns exist in input DataFrame
    missing_cols = [col for col in feature_cols if col not in df.columns]
    if missing_cols:
        raise KeyError(f"Input DataFrame is missing required features: {missing_cols}")

    X = df[feature_cols].copy()
    validate_feature_matrix(X)

    if target_col is not None:
        if target_col not in df.columns:
            raise KeyError(f"Target column '{target_col}' not found in DataFrame.")
        y = df[target_col].copy()
        return X, y

    return X


def chronological_train_test_split(
    df: pd.DataFrame,
    test_size: float = TEST_SIZE,
    date_col: str = "order_date",
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Splits DataFrame strictly by chronological time horizon.
    Earlier records form the training set, while later records form the holdout test set.
    Prevents temporal lookahead leakage common with random train/test splits in time-series data.
    
    Returns:
        (train_df, test_df)
    """
    if len(df) == 0:
        raise ValueError("Cannot split empty DataFrame.")

    # Sort chronologically by date column
    sort_cols = [date_col]
    if "order_id" in df.columns:
        sort_cols.append("order_id")
    
    sorted_df = df.sort_values(by=sort_cols).reset_index(drop=True)
    
    split_idx = int(len(sorted_df) * (1.0 - test_size))
    if split_idx <= 0 or split_idx >= len(sorted_df):
        raise ValueError(f"Invalid split index {split_idx} for dataset of length {len(sorted_df)} and test_size {test_size}")

    train_df = sorted_df.iloc[:split_idx].copy().reset_index(drop=True)
    test_df = sorted_df.iloc[split_idx:].copy().reset_index(drop=True)

    # Sanity verify no temporal overlap
    train_max_date = pd.to_datetime(train_df[date_col]).max()
    test_min_date = pd.to_datetime(test_df[date_col]).min()
    if train_max_date > test_min_date:
        raise ValueError(
            f"Temporal leakage in split: Train max date ({train_max_date}) > Test min date ({test_min_date})"
        )

    return train_df, test_df
