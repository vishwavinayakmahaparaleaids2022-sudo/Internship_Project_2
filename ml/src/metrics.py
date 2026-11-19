"""
Evaluation metrics and business cost calculations for classification models.
"""
from typing import Any, Dict, Optional
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
)

# Domain operational penalties (INR per incident)
COST_FALSE_NEGATIVE_DELAY = 500.0  # Surprise unpredicted delay (customer churn, support tickets)
COST_FALSE_POSITIVE_DELAY = 150.0  # False alarm (unnecessary expediting, courier follow-ups)


def calculate_classification_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    y_prob: Optional[np.ndarray] = None,
) -> Dict[str, Any]:
    """
    Computes a full suite of statistical and business operational metrics.
    """
    acc = float(accuracy_score(y_true, y_pred))
    bal_acc = float(balanced_accuracy_score(y_true, y_pred))
    prec = float(precision_score(y_true, y_pred, zero_division=0))
    rec = float(recall_score(y_true, y_pred, zero_division=0))
    f1 = float(f1_score(y_true, y_pred, zero_division=0))
    macro_f1 = float(f1_score(y_true, y_pred, average="macro", zero_division=0))

    # Confusion Matrix
    cm = confusion_matrix(y_true, y_pred, labels=[0, 1])
    tn, fp, fn, tp = [int(v) for v in cm.ravel()]

    specificity = float(tn / (tn + fp)) if (tn + fp) > 0 else 0.0

    # Probability metrics
    roc_auc = None
    pr_auc = None
    if y_prob is not None:
        try:
            # Handle binary probability vector or 2D array
            if y_prob.ndim == 2:
                prob_positive = y_prob[:, 1]
            else:
                prob_positive = y_prob
            
            # ROC AUC only valid if both classes present in y_true
            if len(np.unique(y_true)) > 1:
                roc_auc = float(roc_auc_score(y_true, prob_positive))
                pr_auc = float(average_precision_score(y_true, prob_positive))
        except Exception:
            roc_auc = None
            pr_auc = None

    # Operational business penalty calculation
    total_penalty = (fn * COST_FALSE_NEGATIVE_DELAY) + (fp * COST_FALSE_POSITIVE_DELAY)
    penalty_per_order = round(total_penalty / len(y_true), 2) if len(y_true) > 0 else 0.0

    return {
        "accuracy": round(acc, 4),
        "balanced_accuracy": round(bal_acc, 4),
        "precision": round(prec, 4),
        "recall": round(rec, 4),
        "specificity": round(specificity, 4),
        "f1_score": round(f1, 4),
        "macro_f1": round(macro_f1, 4),
        "roc_auc": round(roc_auc, 4) if roc_auc is not None else None,
        "pr_auc": round(pr_auc, 4) if pr_auc is not None else None,
        "confusion_matrix": {
            "true_negatives": tn,
            "false_positives": fp,
            "false_negatives": fn,
            "true_positives": tp,
        },
        "operational_cost": {
            "fn_cost_per_incident": COST_FALSE_NEGATIVE_DELAY,
            "fp_cost_per_incident": COST_FALSE_POSITIVE_DELAY,
            "total_penalty_inr": round(total_penalty, 2),
            "penalty_per_order_inr": penalty_per_order,
        },
    }
