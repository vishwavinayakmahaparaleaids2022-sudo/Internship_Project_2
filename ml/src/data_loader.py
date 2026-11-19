"""
Data extraction, eligibility filtering, and feature preparation for ML models.
"""
import sqlite3
from pathlib import Path
from typing import Any, Dict, Optional, Tuple, Union
import pandas as pd

from ml.config import DB_PATH, TARGET_COLUMN


def load_shipping_data(
    db_path: Union[Path, str] = DB_PATH,
    connection: Optional[sqlite3.Connection] = None,
) -> pd.DataFrame:
    """
    Extract merged shipping, order, product, and customer records from SQLite database.
    """
    close_conn = False
    if connection is None:
        conn = sqlite3.connect(str(db_path))
        close_conn = True
    else:
        conn = connection

    query = """
        SELECT 
            o.order_id,
            o.order_date,
            o.customer_id,
            o.product_id,
            o.order_amount,
            o.quantity,
            o.payment_method,
            o.order_status,
            p.product_name,
            p.sport_category,
            p.brand,
            p.price,
            p.discount_pct,
            p.stock,
            p.rating,
            p.reorder_level,
            c.customer_name,
            c.customer_profile,
            c.location AS customer_location,
            c.customer_segment,
            s.shipping_method,
            s.shipping_cost,
            s.delivery_location,
            s.expected_delivery_date,
            s.actual_delivery_date,
            s.delivery_delay_days,
            s.delay_prediction
        FROM orders o
        JOIN shipping s ON o.order_id = s.order_id
        JOIN products p ON o.product_id = p.product_id
        JOIN customers c ON o.customer_id = c.customer_id
        ORDER BY o.order_date ASC, o.order_id ASC
    """

    try:
        df = pd.read_sql_query(query, conn)
    finally:
        if close_conn:
            conn.close()

    return df


def filter_eligible_delivered_orders(
    df: pd.DataFrame,
) -> Tuple[pd.DataFrame, Dict[str, Any]]:
    """
    Filter for completed 'Delivered' orders to form the ground-truth training population.
    Excludes pending ('Processing', 'Shipped') and failed/reversed ('Cancelled', 'Returned') orders.
    
    Returns:
        Tuple of (filtered_df, audit_metadata)
    """
    total_count = len(df)
    status_counts = df["order_status"].value_counts().to_dict()
    
    is_delivered = df["order_status"] == "Delivered"
    delivered_df = df[is_delivered].copy()
    delivered_count = len(delivered_df)
    
    excluded_df = df[~is_delivered]
    excluded_count = len(excluded_df)
    excluded_breakdown = excluded_df["order_status"].value_counts().to_dict()

    target_distribution = {}
    if "delivery_delay_days" in delivered_df.columns:
        delayed_series = (delivered_df["delivery_delay_days"] > 0).astype(int)
        counts = delayed_series.value_counts().to_dict()
        target_distribution = {
            "on_time_0": int(counts.get(0, 0)),
            "delayed_1": int(counts.get(1, 0)),
            "delayed_pct": round(float(counts.get(1, 0) / delivered_count * 100), 2) if delivered_count > 0 else 0.0,
        }

    audit_metadata: Dict[str, Any] = {
        "total_records": total_count,
        "eligible_delivered_records": delivered_count,
        "excluded_records": excluded_count,
        "all_status_counts": status_counts,
        "excluded_breakdown": excluded_breakdown,
        "target_distribution": target_distribution,
    }

    return delivered_df, audit_metadata


def engineer_order_features(df: pd.DataFrame) -> pd.DataFrame:
    """
    Calculate strictly order-time derivable features and target label.
    Preserves all input features while appending:
      - planned_lead_time_days = expected_delivery_date - order_date
      - order_month = order_date.month
      - order_day_of_week = order_date.dayofweek
      - unit_price = price
      - is_delayed = (delivery_delay_days > 0).astype(int) (if delivery_delay_days present)
    """
    enriched = df.copy()

    # Ensure datetime format
    order_dt = pd.to_datetime(enriched["order_date"])
    expected_dt = pd.to_datetime(enriched["expected_delivery_date"])

    enriched["planned_lead_time_days"] = (expected_dt - order_dt).dt.days
    enriched["order_month"] = order_dt.dt.month
    enriched["order_day_of_week"] = order_dt.dt.dayofweek

    # Map unit_price from price if price exists
    if "price" in enriched.columns and "unit_price" not in enriched.columns:
        enriched["unit_price"] = enriched["price"]

    # Target column (only if delivery_delay_days is present)
    if "delivery_delay_days" in enriched.columns:
        enriched[TARGET_COLUMN] = (enriched["delivery_delay_days"] > 0).astype(int)

    return enriched
