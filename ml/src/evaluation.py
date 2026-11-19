"""
Model evaluation, Stratified K-Fold cross validation, and multi-model benchmarking.
"""
from typing import Any, Dict, List, Tuple
import numpy as np
import pandas as pd
from sklearn.model_selection import StratifiedKFold
from sklearn.pipeline import Pipeline

from ml.config import CV_FOLDS, RANDOM_STATE
from ml.src.metrics import calculate_classification_metrics


def evaluate_pipeline(
    pipeline: Pipeline,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> Dict[str, Any]:
    """
    Evaluates a trained Pipeline on holdout test data.
    """
    y_pred = pipeline.predict(X_test)
    y_prob = None
    if hasattr(pipeline, "predict_proba"):
        try:
            y_prob = pipeline.predict_proba(X_test)
        except Exception:
            pass
    elif hasattr(pipeline, "decision_function"):
        try:
            scores = pipeline.decision_function(X_test)
            # Sigmoid approximation if needed
            y_prob = 1 / (1 + np.exp(-scores))
        except Exception:
            pass

    metrics = calculate_classification_metrics(y_test.values, y_pred, y_prob)
    return metrics


def cross_validate_pipeline(
    pipeline_factory_func,
    X_train: pd.DataFrame,
    y_train: pd.Series,
    cv_folds: int = CV_FOLDS,
    random_state: int = RANDOM_STATE,
) -> Dict[str, Any]:
    """
    Performs Stratified K-Fold Cross Validation on training split.
    """
    skf = StratifiedKFold(n_splits=cv_folds, shuffle=True, random_state=random_state)
    
    cv_metrics: Dict[str, List[float]] = {
        "accuracy": [],
        "balanced_accuracy": [],
        "precision": [],
        "recall": [],
        "f1_score": [],
        "macro_f1": [],
        "roc_auc": [],
    }

    X_arr = X_train.reset_index(drop=True)
    y_arr = y_train.reset_index(drop=True).values

    for train_idx, val_idx in skf.split(X_arr, y_arr):
        pipe = pipeline_factory_func()
        X_fold_train, X_fold_val = X_arr.iloc[train_idx], X_arr.iloc[val_idx]
        y_fold_train, y_fold_val = y_arr[train_idx], y_arr[val_idx]

        pipe.fit(X_fold_train, y_fold_train)
        y_val_pred = pipe.predict(X_fold_val)

        y_val_prob = None
        if hasattr(pipe, "predict_proba"):
            try:
                y_val_prob = pipe.predict_proba(X_fold_val)
            except Exception:
                pass

        fold_eval = calculate_classification_metrics(y_fold_val, y_val_pred, y_val_prob)
        cv_metrics["accuracy"].append(fold_eval["accuracy"])
        cv_metrics["balanced_accuracy"].append(fold_eval["balanced_accuracy"])
        cv_metrics["precision"].append(fold_eval["precision"])
        cv_metrics["recall"].append(fold_eval["recall"])
        cv_metrics["f1_score"].append(fold_eval["f1_score"])
        cv_metrics["macro_f1"].append(fold_eval["macro_f1"])
        if fold_eval["roc_auc"] is not None:
            cv_metrics["roc_auc"].append(fold_eval["roc_auc"])

    summary: Dict[str, Any] = {}
    for metric_name, values in cv_metrics.items():
        if values:
            summary[f"{metric_name}_mean"] = round(float(np.mean(values)), 4)
            summary[f"{metric_name}_std"] = round(float(np.std(values)), 4)
        else:
            summary[f"{metric_name}_mean"] = None
            summary[f"{metric_name}_std"] = None

    return summary


def benchmark_candidate_models(
    candidates: Dict[str, Any],
    X_train: pd.DataFrame,
    y_train: pd.Series,
    X_test: pd.DataFrame,
    y_test: pd.Series,
) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Trains and evaluates all candidate models against CV and test set.
    """
    results_records = []
    full_details: Dict[str, Any] = {}

    for name, factory_func in candidates.items():
        # 1. Cross Validation on Train Split
        cv_results = cross_validate_pipeline(factory_func, X_train, y_train)

        # 2. Fit on full Train Split and evaluate on Holdout Test Split
        pipeline = factory_func()
        pipeline.fit(X_train, y_train)
        test_results = evaluate_pipeline(pipeline, X_test, y_test)

        full_details[name] = {
            "cv_validation": cv_results,
            "test_evaluation": test_results,
            "fitted_pipeline": pipeline,
        }

        results_records.append({
            "model_name": name,
            "cv_macro_f1_mean": cv_results["macro_f1_mean"],
            "cv_f1_mean": cv_results["f1_score_mean"],
            "cv_acc_mean": cv_results["accuracy_mean"],
            "cv_bal_acc_mean": cv_results["balanced_accuracy_mean"],
            "cv_roc_auc_mean": cv_results.get("roc_auc_mean"),
            "test_accuracy": test_results["accuracy"],
            "test_balanced_accuracy": test_results["balanced_accuracy"],
            "test_precision": test_results["precision"],
            "test_recall": test_results["recall"],
            "test_specificity": test_results["specificity"],
            "test_f1_score": test_results["f1_score"],
            "test_macro_f1": test_results["macro_f1"],
            "test_roc_auc": test_results["roc_auc"],
            "test_pr_auc": test_results["pr_auc"],
            "test_penalty_inr": test_results["operational_cost"]["total_penalty_inr"],
            "test_penalty_per_order": test_results["operational_cost"]["penalty_per_order_inr"],
        })

    comparison_df = pd.DataFrame(results_records).sort_values(
        by=["test_macro_f1", "test_balanced_accuracy"], ascending=False
    ).reset_index(drop=True)

    return comparison_df, full_details
