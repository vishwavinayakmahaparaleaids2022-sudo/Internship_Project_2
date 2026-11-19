# Machine Learning Engine — Sports Retail Analytics & Prediction System

This directory houses the Machine Learning infrastructure, model implementations, training pipelines, evaluation metrics, and serialized artifacts for the Sports Retail Analytics system.

---

## 1. Directory Structure

```text
ml/
├── config.py                 # Central ML configuration, hyperparams, feature whitelist & blacklist
├── src/
│   ├── __init__.py
│   ├── data_loader.py        # Database query, delivered-order filtering (501 records), feature derivations
│   ├── features.py           # Strict whitelist validation, anti-leakage checks, chronological splitting
│   ├── preprocessing.py      # ColumnTransformer (StandardScaler + OneHotEncoder)
│   ├── metrics.py            # Classification metrics, confusion matrix, operational cost calculation
│   ├── evaluation.py         # Pipeline evaluation, 5-fold Stratified CV, multi-model benchmarking
│   └── models/
│       ├── __init__.py
│       └── shipping_delay.py # ShippingDelayPredictor production wrapper (predict, proba, risk tiers, save/load)
├── training/
│   └── train_shipping_delay.py  # End-to-end training and serialization pipeline
├── models/                   # Serialized model binaries (.joblib) and metadata (.json)
│   ├── shipping_delay_model.joblib
│   └── shipping_delay_metadata.json
├── metrics/                  # Benchmark JSON reports and confusion matrices
│   ├── model_comparison.json
│   ├── confusion_matrix.json
│   └── feature_importance.json
└── reports/                  # Detailed evaluation reports
```

---

## 2. Feature Whitelist & Anti-Leakage Guardrails

### 2.1 Whitelisted Order-Time Features
Only features available at the exact instant an order is placed are permitted into the feature matrix:

- **Categoricals (6)**: `shipping_method`, `delivery_location`, `sport_category`, `brand`, `customer_profile`, `customer_segment`
- **Numericals (8)**: `shipping_cost`, `order_amount`, `quantity`, `unit_price`, `discount_pct`, `planned_lead_time_days`, `order_month`, `order_day_of_week`

### 2.2 Prohibited Features (Strictly Enforced)
The following columns are forbidden from entering the feature matrix:
- `actual_delivery_date`, `actual_delivery_time`: Post-fulfillment information
- `delivery_delay_days`, `delay_prediction`: Target leakage
- `order_status`: Downstream status indicator
- `future_inventory_requirement`, `low_stock_alert`: Inventory SCM metrics
- `order_id`, `customer_id`, `product_id`: Arbitrary identifiers

Validation is enforced by `ml/src/features.py::validate_feature_matrix(X)` which raises a `ValueError` immediately upon detecting any prohibited column.

---

## 3. Training & Model Benchmarking

To execute the end-to-end training pipeline, run:

```bash
python -m ml.training.train_shipping_delay
```

### Pipeline Workflow:
1. Queries the SQLite database (`data/database/sports_retail.db`).
2. Filters the 501 delivered ground-truth records (excludes 249 non-delivered orders).
3. Applies chronological holdout split (80% train: 400 orders; 20% test: 101 orders).
4. Evaluates 4 candidate architectures:
   - `Dummy_Baseline`
   - `Logistic_Regression` (Selected)
   - `Random_Forest`
   - `Hist_Gradient_Boosting`
5. Performs 5-Fold Stratified Cross-Validation on the training split.
6. Evaluates holdout test performance on Macro F1, Balanced Accuracy, Precision, Recall, and Operational Penalty.
7. Serializes the best performing model to `ml/models/shipping_delay_model.joblib` and persists metadata to `ml/models/shipping_delay_metadata.json`.

---

## 4. Model Inference & Risk Scoring Example

```python
from pathlib import Path
import pandas as pd
from ml.src.models.shipping_delay import ShippingDelayPredictor

# 1. Load trained predictor
model_path = Path("ml/models/shipping_delay_model.joblib")
predictor = ShippingDelayPredictor.load(model_path)

# 2. Prepare order-time feature payload (must adhere to feature whitelist)
order_features = pd.DataFrame([{
    "shipping_method": "Express",
    "delivery_location": "Pune",
    "sport_category": "Running",
    "brand": "Kalenji",
    "customer_profile": "Fitness Enthusiast",
    "customer_segment": "Regular",
    "shipping_cost": 250.0,
    "order_amount": 3499.0,
    "quantity": 1,
    "unit_price": 3499.0,
    "discount_pct": 0.10,
    "planned_lead_time_days": 3,
    "order_month": 8,
    "order_day_of_week": 2,
}])

# 3. Generate predictions & operational risk assessment
predictions = predictor.predict(order_features)        # [1] (Delayed)
probabilities = predictor.predict_proba(order_features) # [[0.38, 0.62]]
risk_assessment = predictor.predict_risk(order_features)

print(risk_assessment)
# Output:
# [{
#   'index': 0,
#   'is_delayed': 1,
#   'delay_probability': 0.62,
#   'on_time_probability': 0.38,
#   'risk_level': 'Moderate',
#   'operational_recommendation': 'Moderate delay risk. Flag for active milestone tracking and carrier check-in.'
# }]
```

---

## 5. Running Automated Tests

Run the dedicated ML test suite:

```bash
pytest tests/test_ml_shipping_delay.py -v
```

Run the full system test suite (API + Data Engineering + ML):

```bash
pytest -v
```
*(All 44 automated tests passing).*
