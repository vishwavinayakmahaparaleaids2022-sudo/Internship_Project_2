from pathlib import Path

# Paths
ML_ROOT = Path(__file__).resolve().parent
PROJECT_ROOT = ML_ROOT.parent
DATA_DIR = PROJECT_ROOT / "data"
DB_PATH = DATA_DIR / "database" / "sports_retail.db"
MODELS_DIR = ML_ROOT / "models"
METRICS_DIR = ML_ROOT / "metrics"
REPORTS_DIR = ML_ROOT / "reports"

# Model and Metadata Artifact Paths
DEMAND_CLASSIFIER_MODEL_PATH = MODELS_DIR / "demand_classifier.joblib"
DEMAND_CLASSIFIER_METADATA_PATH = MODELS_DIR / "demand_classifier_metadata.json"
SHIPPING_DELAY_MODEL_PATH = MODELS_DIR / "shipping_delay_model.joblib"
SHIPPING_DELAY_METADATA_PATH = MODELS_DIR / "shipping_delay_metadata.json"

# Ensure runtime directories exist
MODELS_DIR.mkdir(parents=True, exist_ok=True)
METRICS_DIR.mkdir(parents=True, exist_ok=True)
REPORTS_DIR.mkdir(parents=True, exist_ok=True)

# Training Hyperparameters & Reproducibility
RANDOM_STATE = 42
CV_FOLDS = 5
TEST_SIZE = 0.20

# Feature Whitelist for Shipping Delay Prediction (Order-Time Features Only)
CATEGORICAL_FEATURES = [
    "shipping_method",
    "delivery_location",
    "sport_category",
    "brand",
    "customer_profile",
    "customer_segment",
]

NUMERICAL_FEATURES = [
    "shipping_cost",
    "order_amount",
    "quantity",
    "unit_price",
    "discount_pct",
    "planned_lead_time_days",
    "order_month",
    "order_day_of_week",
]

TARGET_COLUMN = "is_delayed"

# Prohibited Leaking Features (Must NEVER enter training feature space)
PROHIBITED_FEATURES = [
    "actual_delivery_date",
    "actual_delivery_time",
    "delivery_delay_days",
    "delay_prediction",
    "order_status",
    "future_inventory_requirement",
    "low_stock_alert",
    "order_id",
    "customer_id",
    "product_id",
]

# Feature Whitelist for Experimental Demand Tier Classifier (Product Attributes Only)
DEMAND_CLASSIFIER_CATEGORICAL_FEATURES = [
    "sport_category",
    "brand",
]

DEMAND_CLASSIFIER_NUMERICAL_FEATURES = [
    "price",
    "discount_pct",
    "rating",
]

DEMAND_TIER_LABELS = {
    0: "Zero",
    1: "Low",
    2: "Moderate",
    3: "High",
}

DEMAND_TIER_NAMES = ["Zero", "Low", "Moderate", "High"]

# Prohibited Leaking Features for Demand Classifier (Target Components & Arbitrary IDs)
DEMAND_PROHIBITED_FEATURES = [
    "total_orders",
    "total_units_sold",
    "total_revenue",
    "total_gross_revenue",
    "order_count",
    "units_sold",
    "demand_velocity",
    "product_id",
    "product_name",
    "target_tier",
    "demand_tier",
    "future_inventory_requirement",
    "low_stock_alert",
]
