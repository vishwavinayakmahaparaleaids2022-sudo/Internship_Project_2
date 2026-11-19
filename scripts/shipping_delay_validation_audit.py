"""
Shipping Delay Model Validation & Decision Threshold Audit Script (Phase 3B.1).
Executes in-depth investigation of alert rates, training-only threshold optimization,
operational cost sensitivity, temporal validation, and calibration analysis.
"""
import json
import sys
from pathlib import Path

# Add project root to path
PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import RandomForestClassifier, HistGradientBoostingClassifier
from sklearn.dummy import DummyClassifier
from sklearn.pipeline import Pipeline
from sklearn.model_selection import StratifiedKFold, TimeSeriesSplit
from sklearn.calibration import calibration_curve
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    brier_score_loss,
)

from ml.config import (
    CATEGORICAL_FEATURES,
    NUMERICAL_FEATURES,
    RANDOM_STATE,
    TARGET_COLUMN,
    METRICS_DIR,
    REPORTS_DIR,
    MODELS_DIR,
)
from ml.src.data_loader import (
    load_shipping_data,
    filter_eligible_delivered_orders,
    engineer_order_features,
)
from ml.src.features import chronological_train_test_split, get_feature_matrices
from ml.src.preprocessing import build_preprocessing_pipeline
from ml.src.models.shipping_delay import ShippingDelayPredictor

# Domain costs (INR)
COST_FN = 500.0
COST_FP = 150.0


def run_audit():
    print("=" * 70)
    print("PHASE 3B.1: SHIPPING DELAY MODEL VALIDATION & THRESHOLD AUDIT")
    print("=" * 70)

    # 1. Load data
    raw_df = load_shipping_data()
    delivered_df, audit_meta = filter_eligible_delivered_orders(raw_df)
    enriched_df = engineer_order_features(delivered_df)
    train_df, test_df = chronological_train_test_split(enriched_df, test_size=0.20, date_col="order_date")

    X_train, y_train = get_feature_matrices(train_df, target_col=TARGET_COLUMN)
    X_test, y_test = get_feature_matrices(test_df, target_col=TARGET_COLUMN)

    print(f"Total delivered orders: {len(enriched_df)}")
    print(f"Train split: {len(train_df)} orders ({train_df['order_date'].min()} to {train_df['order_date'].max()})")
    print(f"Test split:  {len(test_df)} orders ({test_df['order_date'].min()} to {test_df['order_date'].max()})")
    print(f"Train Delayed: {y_train.sum()} ({y_train.mean():.1%}), On-Time: {(1-y_train).sum()} ({(1-y_train).mean():.1%})")
    print(f"Test Delayed:  {y_test.sum()} ({y_test.mean():.1%}), On-Time: {(1-y_test).sum()} ({(1-y_test).mean():.1%})")

    # Load serialized model
    predictor = ShippingDelayPredictor.load(MODELS_DIR / "shipping_delay_model.joblib")
    clf = predictor.pipeline.named_steps["classifier"]
    preprocessor = predictor.pipeline.named_steps["preprocessor"]

    # ---------------------------------------------------------
    # TASK 1: INVESTIGATE ALERT RATE & PREDICTION MECHANISM
    # ---------------------------------------------------------
    print("\n" + "=" * 50)
    print("TASK 1: ALERT RATE INVESTIGATION")
    print("=" * 50)

    intercept = clf.intercept_[0]
    base_rate_logit = np.log(y_train.mean() / (1 - y_train.mean()))
    intercept_prob = 1 / (1 + np.exp(-intercept))
    base_rate_prob = 1 / (1 + np.exp(-base_rate_logit))

    print(f"Logistic Regression Intercept (beta_0): {intercept:.4f}")
    print(f"Implied prior delay probability at zero features: {intercept_prob:.4f} ({intercept_prob*100:.1f}%)")
    print(f"Actual Training Base Rate: {y_train.mean():.4f} ({y_train.mean()*100:.1f}%) -> Logit: {base_rate_logit:.4f}")

    # Inspect probabilities on train and test
    train_probs = predictor.predict_proba(X_train)[:, 1]
    test_probs = predictor.predict_proba(X_test)[:, 1]

    train_preds_05 = (train_probs >= 0.50).astype(int)
    test_preds_05 = (test_probs >= 0.50).astype(int)

    print(f"\nTraining Predictions (threshold 0.50): Alert Rate = {train_preds_05.mean():.1%} ({train_preds_05.sum()}/{len(train_preds_05)})")
    print(f"Holdout Test Predictions (threshold 0.50): Alert Rate = {test_preds_05.mean():.1%} ({test_preds_05.sum()}/{len(test_preds_05)})")

    # Probability percentiles
    print("\nTrain Probability Percentiles (All):")
    for q in [10, 25, 50, 75, 90]:
        print(f"  P{q}: {np.percentile(train_probs, q):.4f}")

    print("\nTest Probability Percentiles (All):")
    for q in [10, 25, 50, 75, 90]:
        print(f"  P{q}: {np.percentile(test_probs, q):.4f}")

    print("\nTrain Probability by Actual Class:")
    print(f"  Actual On-Time (0) - Mean: {train_probs[y_train == 0].mean():.4f}, Median: {np.median(train_probs[y_train == 0]):.4f}, Std: {train_probs[y_train == 0].std():.4f}")
    print(f"  Actual Delayed (1) - Mean: {train_probs[y_train == 1].mean():.4f}, Median: {np.median(train_probs[y_train == 1]):.4f}, Std: {train_probs[y_train == 1].std():.4f}")

    print("\nTest Probability by Actual Class:")
    print(f"  Actual On-Time (0) - Mean: {test_probs[y_test == 0].mean():.4f}, Median: {np.median(test_probs[y_test == 0]):.4f}, Std: {test_probs[y_test == 0].std():.4f}")
    print(f"  Actual Delayed (1) - Mean: {test_probs[y_test == 1].mean():.4f}, Median: {np.median(test_probs[y_test == 1]):.4f}, Std: {test_probs[y_test == 1].std():.4f}")

    task1_data = {
        "intercept": float(intercept),
        "implied_prior_prob": float(intercept_prob),
        "actual_train_base_rate": float(y_train.mean()),
        "train_alert_rate_05": float(train_preds_05.mean()),
        "test_alert_rate_05": float(test_preds_05.mean()),
        "train_prob_distribution": {
            "all": {f"p{q}": float(np.percentile(train_probs, q)) for q in [10, 25, 50, 75, 90]},
            "on_time_class_0": {"mean": float(train_probs[y_train == 0].mean()), "median": float(np.median(train_probs[y_train == 0]))},
            "delayed_class_1": {"mean": float(train_probs[y_train == 1].mean()), "median": float(np.median(train_probs[y_train == 1]))},
        },
        "test_prob_distribution": {
            "all": {f"p{q}": float(np.percentile(test_probs, q)) for q in [10, 25, 50, 75, 90]},
            "on_time_class_0": {"mean": float(test_probs[y_test == 0].mean()), "median": float(np.median(test_probs[y_test == 0]))},
            "delayed_class_1": {"mean": float(test_probs[y_test == 1].mean()), "median": float(np.median(test_probs[y_test == 1]))},
        },
    }

    # ---------------------------------------------------------
    # TASK 2: TRAINING-ONLY THRESHOLD ANALYSIS (OOF PREDICTIONS)
    # ---------------------------------------------------------
    print("\n" + "=" * 50)
    print("TASK 2: TRAINING-ONLY THRESHOLD ANALYSIS (5-FOLD OOF)")
    print("=" * 50)

    skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    oof_probs = np.zeros(len(X_train))

    X_train_reset = X_train.reset_index(drop=True)
    y_train_reset = y_train.reset_index(drop=True)

    for train_idx, val_idx in skf.split(X_train_reset, y_train_reset):
        pipe = Pipeline([
            ("preprocessor", build_preprocessing_pipeline()),
            ("classifier", LogisticRegression(C=1.0, max_iter=1000, random_state=RANDOM_STATE)),
        ])
        pipe.fit(X_train_reset.iloc[train_idx], y_train_reset.iloc[train_idx])
        oof_probs[val_idx] = pipe.predict_proba(X_train_reset.iloc[val_idx])[:, 1]

    thresholds = [0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70, 0.75, 0.80]
    threshold_records = []

    for t in thresholds:
        preds = (oof_probs >= t).astype(int)
        acc = accuracy_score(y_train_reset, preds)
        bal_acc = balanced_accuracy_score(y_train_reset, preds)
        prec = precision_score(y_train_reset, preds, zero_division=0)
        rec = recall_score(y_train_reset, preds, zero_division=0)
        f1 = f1_score(y_train_reset, preds, zero_division=0)
        macro_f1 = f1_score(y_train_reset, preds, average="macro", zero_division=0)
        
        cm = confusion_matrix(y_train_reset, preds, labels=[0, 1])
        tn, fp, fn, tp = [int(v) for v in cm.ravel()]
        spec = tn / (tn + fp) if (tn + fp) > 0 else 0.0
        fp_rate = fp / (tn + fp) if (tn + fp) > 0 else 0.0
        fn_rate = fn / (tp + fn) if (tp + fn) > 0 else 0.0
        alert_rate = preds.mean()
        
        penalty = (fn * COST_FN) + (fp * COST_FP)
        penalty_per_order = penalty / len(y_train_reset)

        threshold_records.append({
            "threshold": t,
            "accuracy": round(acc, 4),
            "balanced_accuracy": round(bal_acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "specificity": round(spec, 4),
            "f1_score": round(f1, 4),
            "macro_f1": round(macro_f1, 4),
            "alert_rate": round(alert_rate, 4),
            "alerts_count": int(preds.sum()),
            "tp": tp, "fp": fp, "fn": fn, "tn": tn,
            "fp_rate": round(fp_rate, 4),
            "fn_rate": round(fn_rate, 4),
            "total_penalty_inr": round(penalty, 2),
            "penalty_per_order_inr": round(penalty_per_order, 2),
        })

    thresh_df = pd.DataFrame(threshold_records)
    print("\n--- OOF THRESHOLD SWEEP TABLE (TRAINING DATA ONLY) ---")
    cols_display = ["threshold", "alert_rate", "precision", "recall", "specificity", "accuracy", "balanced_accuracy", "macro_f1", "penalty_per_order_inr"]
    print(thresh_df[cols_display].to_string(index=False))

    # Identify optimal thresholds on training OOF
    best_penalty_row = thresh_df.loc[thresh_df["total_penalty_inr"].idxmin()]
    best_bal_acc_row = thresh_df.loc[thresh_df["balanced_accuracy"].idxmax()]
    best_macro_f1_row = thresh_df.loc[thresh_df["macro_f1"].idxmax()]

    print(f"\nTraining OOF Minimum Penalty Threshold: {best_penalty_row['threshold']:.2f} (Penalty: INR {best_penalty_row['total_penalty_inr']}, Alert Rate: {best_penalty_row['alert_rate']:.1%})")
    print(f"Training OOF Maximum Balanced Accuracy Threshold: {best_bal_acc_row['threshold']:.2f} (Bal Acc: {best_bal_acc_row['balanced_accuracy']:.4f}, Alert Rate: {best_bal_acc_row['alert_rate']:.1%})")
    print(f"Training OOF Maximum Macro F1 Threshold: {best_macro_f1_row['threshold']:.2f} (Macro F1: {best_macro_f1_row['macro_f1']:.4f}, Alert Rate: {best_macro_f1_row['alert_rate']:.1%})")

    # ---------------------------------------------------------
    # TASK 3: OPERATIONAL COST ANALYSIS & SENSITIVITY
    # ---------------------------------------------------------
    print("\n" + "=" * 50)
    print("TASK 3: OPERATIONAL COST & SENSITIVITY ANALYSIS")
    print("=" * 50)

    # Cost benchmarks on training data
    # 1. Always predict delayed
    all_delayed = np.ones(len(y_train_reset))
    cm_always = confusion_matrix(y_train_reset, all_delayed, labels=[0, 1])
    tn_a, fp_a, fn_a, tp_a = [int(v) for v in cm_always.ravel()]
    penalty_always = (fn_a * COST_FN) + (fp_a * COST_FP)

    # 2. Always predict on-time
    all_ontime = np.zeros(len(y_train_reset))
    cm_ontime = confusion_matrix(y_train_reset, all_ontime, labels=[0, 1])
    tn_o, fp_o, fn_o, tp_o = [int(v) for v in cm_ontime.ravel()]
    penalty_ontime = (fn_o * COST_FN) + (fp_o * COST_FP)

    print(f"Baseline 'Always Delayed': Penalty = INR {penalty_always:,.2f} (INR {penalty_always/len(y_train):.2f}/order), Alert Rate = 100%")
    print(f"Baseline 'Always On-Time': Penalty = INR {penalty_ontime:,.2f} (INR {penalty_ontime/len(y_train):.2f}/order), Alert Rate = 0%")
    print(f"Logistic Regression @ 0.50: Penalty = INR {thresh_df.loc[thresh_df['threshold']==0.50, 'total_penalty_inr'].values[0]:,.2f} (Alert Rate = {thresh_df.loc[thresh_df['threshold']==0.50, 'alert_rate'].values[0]:.1%})")
    print(f"Logistic Regression @ 0.60: Penalty = INR {thresh_df.loc[thresh_df['threshold']==0.60, 'total_penalty_inr'].values[0]:,.2f} (Alert Rate = {thresh_df.loc[thresh_df['threshold']==0.60, 'alert_rate'].values[0]:.1%})")
    print(f"Logistic Regression @ 0.65: Penalty = INR {thresh_df.loc[thresh_df['threshold']==0.65, 'total_penalty_inr'].values[0]:,.2f} (Alert Rate = {thresh_df.loc[thresh_df['threshold']==0.65, 'alert_rate'].values[0]:.1%})")

    # Sensitivity analysis under alternative hypothetical cost structures
    sensitivity_scenarios = [
        {"name": "Current Baseline", "fn_cost": 500.0, "fp_cost": 150.0},
        {"name": "Hypothetical Scenario A (Symmetric)", "fn_cost": 300.0, "fp_cost": 300.0},
        {"name": "Hypothetical Scenario B (Costly False Alarm)", "fn_cost": 300.0, "fp_cost": 600.0},
        {"name": "Hypothetical Scenario C (Severe Delay Penalty)", "fn_cost": 1000.0, "fp_cost": 100.0},
    ]

    sensitivity_results = []
    for scen in sensitivity_scenarios:
        fn_c, fp_c = scen["fn_cost"], scen["fp_cost"]
        # Find optimal threshold for this cost structure on OOF
        penalties = []
        for r in threshold_records:
            pen = (r["fn"] * fn_c) + (r["fp"] * fp_c)
            penalties.append(pen)
        min_idx = np.argmin(penalties)
        opt_thresh = threshold_records[min_idx]["threshold"]
        opt_pen = penalties[min_idx]
        pen_05 = (threshold_records[6]["fn"] * fn_c) + (threshold_records[6]["fp"] * fp_c)
        pen_always = (fn_a * fn_c) + (fp_a * fp_c)

        sensitivity_results.append({
            "scenario": scen["name"],
            "fn_cost": fn_c, "fp_cost": fp_c,
            "optimal_threshold_oof": opt_thresh,
            "optimal_penalty_inr": opt_pen,
            "penalty_at_05_inr": pen_05,
            "penalty_always_delayed_inr": pen_always,
        })

    sens_df = pd.DataFrame(sensitivity_results)
    print("\n--- COST SENSITIVITY SCENARIO TABLE (TRAIN OOF) ---")
    print(sens_df.to_string(index=False))

    # ---------------------------------------------------------
    # TASK 4: TEMPORAL VALIDATION (TIME-SERIES / EXPANDING WINDOW)
    # ---------------------------------------------------------
    print("\n" + "=" * 50)
    print("TASK 4: TEMPORAL VALIDATION ON TRAINING DATA")
    print("=" * 50)

    # Chronologically sort training data
    train_sorted = train_df.sort_values(by=["order_date", "order_id"]).reset_index(drop=True)
    X_train_time, y_train_time = get_feature_matrices(train_sorted, target_col=TARGET_COLUMN)

    # 4-split TimeSeriesSplit on 400 training samples
    # Split 1: train ~160, test ~60
    # Split 2: train ~220, test ~60
    # Split 3: train ~280, test ~60
    # Split 4: train ~340, test ~60
    tscv = TimeSeriesSplit(n_splits=4)
    time_cv_results = []

    fold_i = 1
    for t_train_idx, t_val_idx in tscv.split(X_train_time):
        pipe = Pipeline([
            ("preprocessor", build_preprocessing_pipeline()),
            ("classifier", LogisticRegression(C=1.0, max_iter=1000, random_state=RANDOM_STATE)),
        ])
        pipe.fit(X_train_time.iloc[t_train_idx], y_train_time.iloc[t_train_idx])
        val_probs = pipe.predict_proba(X_train_time.iloc[t_val_idx])[:, 1]
        val_preds_05 = (val_probs >= 0.50).astype(int)
        y_val_actual = y_train_time.iloc[t_val_idx].values

        val_dates = train_sorted.iloc[t_val_idx]["order_date"]
        time_cv_results.append({
            "fold": fold_i,
            "train_size": len(t_train_idx),
            "val_size": len(t_val_idx),
            "val_date_range": f"{val_dates.min()} to {val_dates.max()}",
            "val_delayed_rate": round(float(y_val_actual.mean()), 4),
            "accuracy": round(float(accuracy_score(y_val_actual, val_preds_05)), 4),
            "balanced_accuracy": round(float(balanced_accuracy_score(y_val_actual, val_preds_05)), 4),
            "macro_f1": round(float(f1_score(y_val_actual, val_preds_05, average="macro", zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_val_actual, val_probs)), 4) if len(np.unique(y_val_actual)) > 1 else None,
            "alert_rate": round(float(val_preds_05.mean()), 4),
        })
        fold_i += 1

    time_cv_df = pd.DataFrame(time_cv_results)
    print("\n--- TIME-SERIES EXPANDING-WINDOW VALIDATION TABLE ---")
    print(time_cv_df.to_string(index=False))

    print(f"\nTimeSeries CV Mean Accuracy: {time_cv_df['accuracy'].mean():.4f}")
    print(f"TimeSeries CV Mean Balanced Accuracy: {time_cv_df['balanced_accuracy'].mean():.4f}")
    print(f"TimeSeries CV Mean Macro F1: {time_cv_df['macro_f1'].mean():.4f}")
    print(f"TimeSeries CV Mean ROC-AUC: {time_cv_df['roc_auc'].mean():.4f}")
    print(f"TimeSeries CV Mean Alert Rate: {time_cv_df['alert_rate'].mean():.4f}")

    # ---------------------------------------------------------
    # TASK 5: PROBABILITY CALIBRATION & RELIABILITY
    # ---------------------------------------------------------
    print("\n" + "=" * 50)
    print("TASK 5: PROBABILITY CALIBRATION & RELIABILITY")
    print("=" * 50)

    # Compute Brier Score on OOF training probabilities
    brier_model = brier_score_loss(y_train_reset, oof_probs)
    # Baseline Brier score (predicting training mean probability 0.6425)
    baseline_probs = np.full_like(y_train_reset, y_train_reset.mean(), dtype=float)
    brier_baseline = brier_score_loss(y_train_reset, baseline_probs)

    print(f"Logistic Regression OOF Brier Score: {brier_model:.4f}")
    print(f"Naive Base-Rate Predictor Brier Score: {brier_baseline:.4f}")
    print(f"Brier Skill Score (BSS): {1 - (brier_model / brier_baseline):.4f}")

    # Calibration Curve (Reliability Diagram bins)
    prob_true, prob_pred = calibration_curve(y_train_reset, oof_probs, n_bins=5, strategy="uniform")
    calibration_bins = []
    print("\nCalibration Bins (5 uniform bins):")
    for i in range(len(prob_true)):
        print(f"  Bin {i+1}: Mean Predicted = {prob_pred[i]:.4f}, Actual Fraction Positive = {prob_true[i]:.4f}")
        calibration_bins.append({
            "bin": i + 1,
            "mean_predicted_prob": round(float(prob_pred[i]), 4),
            "actual_positive_fraction": round(float(prob_true[i]), 4),
        })

    # ---------------------------------------------------------
    # TASK 6: FINAL HOLDOUT EVALUATION AT OPTIMAL THRESHOLDS
    # ---------------------------------------------------------
    print("\n" + "=" * 50)
    print("TASK 6: FINAL HOLDOUT EVALUATION (UNTOUCHED TEST SET)")
    print("=" * 50)

    # We evaluate on holdout test set across key selected thresholds:
    # 1. Default threshold: 0.50
    # 2. Balanced accuracy / Macro F1 optimal on train OOF: e.g. 0.60 or 0.65
    # 3. Minimum penalty threshold on train OOF: 0.35 (or lowest)
    test_eval_results = []
    for t in [0.40, 0.50, 0.55, 0.60, 0.65, 0.70]:
        t_preds = (test_probs >= t).astype(int)
        acc = accuracy_score(y_test, t_preds)
        bal_acc = balanced_accuracy_score(y_test, t_preds)
        prec = precision_score(y_test, t_preds, zero_division=0)
        rec = recall_score(y_test, t_preds, zero_division=0)
        f1 = f1_score(y_test, t_preds, zero_division=0)
        macro_f1 = f1_score(y_test, t_preds, average="macro", zero_division=0)
        
        cm = confusion_matrix(y_test, t_preds, labels=[0, 1])
        tn, fp, fn, tp = [int(v) for v in cm.ravel()]
        spec = tn / (tn + fp) if (tn + fp) > 0 else 0.0
        alert_rate = t_preds.mean()
        penalty = (fn * COST_FN) + (fp * COST_FP)

        test_eval_results.append({
            "threshold": t,
            "accuracy": round(acc, 4),
            "balanced_accuracy": round(bal_acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "specificity": round(spec, 4),
            "f1_score": round(f1, 4),
            "macro_f1": round(macro_f1, 4),
            "alert_rate": round(alert_rate, 4),
            "alerts_count": int(t_preds.sum()),
            "tp": tp, "fp": fp, "fn": fn, "tn": tn,
            "total_penalty_inr": round(penalty, 2),
            "penalty_per_order_inr": round(penalty / len(y_test), 2),
        })

    test_eval_df = pd.DataFrame(test_eval_results)
    print("\n--- FINAL HOLDOUT PERFORMANCE ACROSS THRESHOLDS ---")
    cols_test = ["threshold", "alert_rate", "alerts_count", "precision", "recall", "specificity", "accuracy", "balanced_accuracy", "macro_f1", "penalty_per_order_inr"]
    print(test_eval_df[cols_test].to_string(index=False))

    # Save all audit artifacts
    audit_payload = {
        "task1_alert_rate_investigation": task1_data,
        "task2_oof_threshold_sweep": threshold_records,
        "task3_cost_sensitivity": sensitivity_results,
        "task4_temporal_validation": time_cv_results,
        "task5_calibration": {
            "brier_score_model": round(float(brier_model), 4),
            "brier_score_baseline": round(float(brier_baseline), 4),
            "brier_skill_score": round(float(1 - (brier_model / brier_baseline)), 4),
            "calibration_bins": calibration_bins,
        },
        "task6_holdout_threshold_eval": test_eval_results,
    }

    audit_json_path = METRICS_DIR / "shipping_delay_validation_audit.json"
    with open(audit_json_path, "w") as f:
        json.dump(audit_payload, f, indent=2)
    print(f"\nSaved comprehensive audit metrics to: {audit_json_path}")


if __name__ == "__main__":
    run_audit()
