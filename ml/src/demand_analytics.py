"""
Layer 1: Deterministic Demand Analytics Engine.
Computes demand velocity, product aggregations, category/brand benchmarks,
ABC Pareto classification, and zero-demand analysis from validated database records.
Uses explicit SQLAlchemy session injection with isolated pure mathematical calculations.
"""
from pathlib import Path
import sqlite3
from typing import Any, Dict, List, Optional, Union
import numpy as np
import pandas as pd
from sqlalchemy.orm import Session

from backend.app.core.database import SessionLocal
from ml.config import DB_PATH
from ml.src.inventory_rules import (
    calculate_days_of_inventory_supply,
    calculate_replenishment_requirement,
    calculate_stock_gap,
    calculate_stockout_vulnerability_index,
    classify_replenishment_priority,
)


def _execute_query(query: str, source: Any = None) -> pd.DataFrame:
    """
    Executes a SQL query and returns a pandas DataFrame.
    Prioritizes explicit SQLAlchemy Session injection.
    Falls back to a managed SessionLocal session if source is omitted or None.
    Supports sqlite3.Connection / Path for external compatibility.
    """
    if source is not None and isinstance(source, Session):
        return pd.read_sql_query(query, source.connection())
    elif source is not None and hasattr(source, "connection") and callable(getattr(source, "connection")):
        return pd.read_sql_query(query, source.connection())
    elif source is not None and isinstance(source, sqlite3.Connection):
        return pd.read_sql_query(query, source)
    elif source is not None and hasattr(source, "cursor"):
        return pd.read_sql_query(query, source)
    elif source is not None and isinstance(source, (str, Path)):
        with sqlite3.connect(str(source)) as conn:
            return pd.read_sql_query(query, conn)
    else:
        # Default: managed SQLAlchemy Session
        with SessionLocal() as session:
            return pd.read_sql_query(query, session.connection())


def _get_connection(source: Any = None):
    """
    Backwards-compatible helper to obtain a usable database connection.
    Preferred pattern: pass explicit SQLAlchemy Session directly or use _execute_query.
    """
    if source is not None and isinstance(source, Session):
        return source.connection(), False
    elif source is not None and isinstance(source, sqlite3.Connection):
        return source, False
    elif source is not None and hasattr(source, "cursor"):
        return source, False
    elif source is not None and isinstance(source, (str, Path)):
        return sqlite3.connect(str(source)), True
    else:
        return sqlite3.connect(str(DB_PATH)), True


OBSERVATION_WINDOW_QUERY = """
    SELECT 
        MIN(order_date) AS min_order_date,
        MAX(order_date) AS max_order_date,
        COUNT(order_id) AS total_orders,
        COALESCE(SUM(quantity), 0) AS total_units_sold,
        COALESCE(SUM(order_amount), 0.0) AS total_gross_revenue
    FROM orders
"""


def compute_observation_window(df: pd.DataFrame) -> Dict[str, Any]:
    """
    Pure calculation: extracts observation window metrics from aggregated orders summary.
    Has zero direct database dependencies.
    """
    min_date_str = str(df["min_order_date"].iloc[0])
    max_date_str = str(df["max_order_date"].iloc[0])

    min_dt = pd.to_datetime(min_date_str)
    max_dt = pd.to_datetime(max_date_str)
    total_days = int((max_dt - min_dt).days) + 1  # Inclusive calendar days
    total_months = round(total_days / 30.4375, 4)  # Standard average days per month

    return {
        "start_date": min_date_str,
        "end_date": max_date_str,
        "total_days": total_days,
        "total_months": total_months,
        "total_orders": int(df["total_orders"].iloc[0]),
        "total_units_sold": int(df["total_units_sold"].iloc[0]),
        "total_gross_revenue": round(float(df["total_gross_revenue"].iloc[0]), 2),
    }


def get_observation_window(source: Any = None) -> Dict[str, Any]:
    """
    Calculates the exact historical sales observation window from the database.
    Denominator for all velocity calculations: total active sales days (inclusive).
    """
    df = _execute_query(OBSERVATION_WINDOW_QUERY, source)
    return compute_observation_window(df)


CATALOG_DEMAND_QUERY = """
    SELECT 
        p.product_id,
        p.product_name,
        p.sport_category,
        p.brand,
        p.price,
        p.discount_pct,
        p.rating,
        p.stock AS catalog_stock,
        p.reorder_level,
        i.current_stock,
        COUNT(o.order_id) AS total_orders,
        COALESCE(SUM(o.quantity), 0) AS total_units_sold,
        COALESCE(SUM(o.order_amount), 0.0) AS total_gross_revenue,
        MIN(o.order_date) AS first_observed_order_date,
        MAX(o.order_date) AS last_observed_order_date
    FROM products p
    LEFT JOIN inventory i ON p.product_id = i.product_id
    LEFT JOIN orders o ON p.product_id = o.product_id
    GROUP BY p.product_id
"""


def assign_demand_tier(order_cnt: int) -> str:
    """
    Pure calculation: assigns approved 4-tier demand classification based on order count.
    """
    if order_cnt == 0:
        return "Zero"
    elif order_cnt == 1:
        return "Low"
    elif order_cnt == 2:
        return "Moderate"
    else:
        return "High"


def compute_product_demand_metrics(
    raw_df: pd.DataFrame,
    total_days: int,
    total_catalog_revenue: float,
) -> pd.DataFrame:
    """
    Pure calculation: computes demand velocity, Pareto ABC classification,
    and deterministic SCM replenishment priority on extracted product records.
    Has zero database dependencies.
    """
    df = raw_df.copy()

    # Derived demand metrics
    df["total_orders"] = df["total_orders"].astype(int)
    df["total_units_sold"] = df["total_units_sold"].astype(int)
    df["total_gross_revenue"] = df["total_gross_revenue"].round(2)

    # Average selling price (revenue / units sold, fallback to catalog price)
    df["average_selling_price"] = np.where(
        df["total_units_sold"] > 0,
        (df["total_gross_revenue"] / df["total_units_sold"]).round(2),
        df["price"],
    )

    # Demand velocity (units and orders per day and per month)
    # Month standard denominator = 30.4375 days
    df["units_per_day"] = (df["total_units_sold"] / total_days).round(6)
    df["units_per_month"] = (df["units_per_day"] * 30.4375).round(4)
    df["orders_per_day"] = (df["total_orders"] / total_days).round(6)
    df["orders_per_month"] = (df["orders_per_day"] * 30.4375).round(4)

    # Zero-demand boolean flag
    df["is_zero_demand"] = df["total_orders"] == 0

    # Demand Tier (Approved 4-tier cross-sectional categorization)
    df["demand_tier"] = df["total_orders"].apply(assign_demand_tier)

    # Sort descending by gross revenue for Pareto ABC analysis
    df = df.sort_values(
        by=["total_gross_revenue", "total_units_sold", "product_id"],
        ascending=[False, False, True],
    ).reset_index(drop=True)

    # Revenue contribution percentages
    if total_catalog_revenue > 0:
        df["revenue_contribution_pct"] = (df["total_gross_revenue"] / total_catalog_revenue * 100).round(4)
    else:
        df["revenue_contribution_pct"] = 0.0

    df["cumulative_revenue_pct"] = df["revenue_contribution_pct"].cumsum().round(4)

    # ABC Classification (Pareto: A <= 80%, B <= 95%, C > 95% + Zero revenue)
    # The marginal product that causes cumulative revenue to cross 80% is assigned to A.
    prev_cum = df["cumulative_revenue_pct"].shift(1, fill_value=0.0)

    def assign_abc(row_idx: int) -> str:
        rev = df.loc[row_idx, "total_gross_revenue"]
        if rev <= 0:
            return "C"
        prev_pct = prev_cum.iloc[row_idx]
        if prev_pct < 80.0:
            return "A"
        elif prev_pct < 95.0:
            return "B"
        else:
            return "C"

    df["abc_classification"] = [assign_abc(i) for i in range(len(df))]

    # SCM Deterministic Inventory Rules & Prioritization
    df["is_low_stock"] = df["current_stock"] < df["reorder_level"]
    df["stock_gap"] = np.maximum(0, df["reorder_level"] - df["current_stock"])
    df["required_replenishment_units"] = np.maximum(0, (2 * df["reorder_level"]) - df["current_stock"])

    df["stockout_vulnerability_index"] = [
        calculate_stockout_vulnerability_index(int(s), int(r))
        for s, r in zip(df["current_stock"], df["reorder_level"])
    ]

    df["days_of_inventory_supply"] = np.where(
        df["units_per_day"] > 0,
        (df["current_stock"] / df["units_per_day"]).round(1),
        None,
    )
    df["doi_status"] = np.where(
        df["units_per_day"] > 0,
        "VALID",
        "ZERO_OBSERVED_DEMAND",
    )

    df["replenishment_priority"] = [
        classify_replenishment_priority(int(s), int(r), float(d), doi)
        for s, r, d, doi in zip(
            df["current_stock"],
            df["reorder_level"],
            df["units_per_day"],
            df["days_of_inventory_supply"],
        )
    ]

    return df


def calculate_product_demand_dataframe(source: Any = None) -> pd.DataFrame:
    """
    Extracts all 750 catalog products and computes deterministic demand metrics,
    velocity rates, Pareto ABC classes, and demand tiers using explicit session injection.
    """
    window = get_observation_window(source)
    raw_df = _execute_query(CATALOG_DEMAND_QUERY, source)
    return compute_product_demand_metrics(
        raw_df=raw_df,
        total_days=window["total_days"],
        total_catalog_revenue=window["total_gross_revenue"],
    )


def get_product_demand_list(
    source: Any = None,
    limit: Optional[int] = None,
    offset: int = 0,
    page: Optional[int] = None,
    page_size: Optional[int] = None,
    search: Optional[str] = None,
    category: Optional[str] = None,
    brand: Optional[str] = None,
    abc_class: Optional[str] = None,
    demand_tier: Optional[str] = None,
    priority: Optional[str] = None,
    is_low_stock: Optional[bool] = None,
    reorder_required: Optional[bool] = None,
    sort_by: Optional[str] = "revenue",
    sort_dir: Optional[str] = "desc",
) -> Dict[str, Any]:
    """
    Returns filtered and paginated product-level demand list with total count.
    Supports composable filters, server-side search, safe whitelisted sorting, and dual pagination modes.
    """
    df = calculate_product_demand_dataframe(source)

    if search and search.strip():
        term = search.strip()
        df = df[
            df["product_name"].str.contains(term, case=False, na=False)
            | (df["product_id"].astype(str) == term)
        ]
    if category and category.strip():
        df = df[df["sport_category"].str.lower() == category.strip().lower()]
    if brand and brand.strip():
        df = df[df["brand"].str.lower() == brand.strip().lower()]
    if abc_class and abc_class.strip():
        df = df[df["abc_classification"].str.upper() == abc_class.strip().upper()]
    if demand_tier and demand_tier.strip():
        df = df[df["demand_tier"].str.lower() == demand_tier.strip().lower()]
    if priority and priority.strip():
        df = df[df["replenishment_priority"].str.upper() == priority.strip().upper()]
    if is_low_stock is not None:
        df = df[df["is_low_stock"] == is_low_stock]
    if reorder_required is not None:
        df = df[(df["required_replenishment_units"] > 0) == reorder_required]

    # Safe whitelisted sorting
    SORT_MAP = {
        "revenue": ["total_gross_revenue", "total_units_sold", "product_id"],
        "units": ["total_units_sold", "total_gross_revenue", "product_id"],
        "orders": ["total_orders", "total_gross_revenue", "product_id"],
        "stock": ["current_stock", "product_id"],
        "price": ["price", "product_id"],
        "rating": ["rating", "product_id"],
        "svi": ["stockout_vulnerability_index", "product_id"],
        "replenishment": ["required_replenishment_units", "product_id"],
    }
    sort_key = str(sort_by).lower() if sort_by else "revenue"
    sort_cols = SORT_MAP.get(sort_key, SORT_MAP["revenue"])
    is_ascending = (str(sort_dir).lower() == "asc")
    df = df.sort_values(by=sort_cols, ascending=[is_ascending] * len(sort_cols)).reset_index(drop=True)

    total_filtered = len(df)

    # Determine pagination offsets
    if page is not None and page > 0:
        psize = page_size if (page_size is not None and page_size > 0) else (limit if (limit is not None and limit > 0) else 20)
        eff_limit = psize
        eff_offset = (page - 1) * psize
        curr_page = page
        curr_page_size = psize
    else:
        eff_limit = limit if (limit is not None and limit > 0) else None
        eff_offset = offset if offset >= 0 else 0
        curr_page_size = eff_limit if eff_limit is not None else (total_filtered if total_filtered > 0 else 1)
        curr_page = (eff_offset // curr_page_size) + 1 if curr_page_size > 0 else 1

    total_pages = int(np.ceil(total_filtered / curr_page_size)) if (curr_page_size and curr_page_size > 0) else 1
    if total_pages == 0:
        total_pages = 1

    if eff_offset > 0:
        df = df.iloc[eff_offset:]
    if eff_limit is not None and eff_limit > 0:
        df = df.iloc[:eff_limit]

    records = df.where(pd.notnull(df), None).to_dict(orient="records")
    # Explicitly ensure date and float NaN/null become None
    for r in records:
        if pd.isna(r.get("first_observed_order_date")):
            r["first_observed_order_date"] = None
        if pd.isna(r.get("last_observed_order_date")):
            r["last_observed_order_date"] = None
        if pd.isna(r.get("days_of_inventory_supply")):
            r["days_of_inventory_supply"] = None

    return {
        "total_count": total_filtered,
        "returned_count": len(records),
        "offset": eff_offset,
        "limit": eff_limit,
        "page": curr_page,
        "page_size": curr_page_size,
        "total_pages": total_pages,
        "items": records,
    }


def calculate_category_demand_analytics(source: Any = None) -> List[Dict[str, Any]]:
    """
    Calculates aggregated demand velocity and revenue contribution across 15 sport categories.
    """
    df_prod = calculate_product_demand_dataframe(source)
    window = get_observation_window(source)
    total_days = window["total_days"]
    total_catalog_revenue = window["total_gross_revenue"]

    cat_grp = df_prod.groupby("sport_category")

    records = []
    for cat_name, grp in cat_grp:
        sku_count = len(grp)
        zero_skus = int(grp["is_zero_demand"].sum())
        total_orders = int(grp["total_orders"].sum())
        total_units = int(grp["total_units_sold"].sum())
        total_rev = round(float(grp["total_gross_revenue"].sum()), 2)
        avg_price = round(float(grp["price"].mean()), 2)
        rev_contrib = round(float(total_rev / total_catalog_revenue * 100), 2) if total_catalog_revenue > 0 else 0.0

        units_day = round(total_units / total_days, 4)
        units_month = round(units_day * 30.4375, 2)
        orders_day = round(total_orders / total_days, 4)
        orders_month = round(orders_day * 30.4375, 2)

        records.append({
            "sport_category": cat_name,
            "sku_count": sku_count,
            "zero_demand_sku_count": zero_skus,
            "zero_demand_pct": round(zero_skus / sku_count * 100, 2),
            "total_orders": total_orders,
            "total_units_sold": total_units,
            "total_gross_revenue": total_rev,
            "average_catalog_price": avg_price,
            "revenue_contribution_pct": rev_contrib,
            "demand_velocity": {
                "units_per_day": units_day,
                "units_per_month": units_month,
                "orders_per_day": orders_day,
                "orders_per_month": orders_month,
            },
        })

    # Sort descending by gross revenue
    records.sort(key=lambda r: r["total_gross_revenue"], reverse=True)
    return records


def calculate_brand_demand_analytics(source: Any = None) -> List[Dict[str, Any]]:
    """
    Calculates aggregated demand velocity and revenue contribution across all 10 brands.
    """
    df_prod = calculate_product_demand_dataframe(source)
    window = get_observation_window(source)
    total_days = window["total_days"]
    total_catalog_revenue = window["total_gross_revenue"]

    brand_grp = df_prod.groupby("brand")

    records = []
    for brand_name, grp in brand_grp:
        sku_count = len(grp)
        zero_skus = int(grp["is_zero_demand"].sum())
        total_orders = int(grp["total_orders"].sum())
        total_units = int(grp["total_units_sold"].sum())
        total_rev = round(float(grp["total_gross_revenue"].sum()), 2)
        avg_price = round(float(grp["price"].mean()), 2)
        rev_contrib = round(float(total_rev / total_catalog_revenue * 100), 2) if total_catalog_revenue > 0 else 0.0

        units_day = round(total_units / total_days, 4)
        units_month = round(units_day * 30.4375, 2)
        orders_day = round(total_orders / total_days, 4)
        orders_month = round(orders_day * 30.4375, 2)

        records.append({
            "brand": brand_name,
            "sku_count": sku_count,
            "zero_demand_sku_count": zero_skus,
            "zero_demand_pct": round(zero_skus / sku_count * 100, 2),
            "total_orders": total_orders,
            "total_units_sold": total_units,
            "total_gross_revenue": total_rev,
            "average_catalog_price": avg_price,
            "revenue_contribution_pct": rev_contrib,
            "demand_velocity": {
                "units_per_day": units_day,
                "units_per_month": units_month,
                "orders_per_day": orders_day,
                "orders_per_month": orders_month,
            },
        })

    records.sort(key=lambda r: r["total_gross_revenue"], reverse=True)
    return records


def calculate_abc_analysis_summary(
    source: Any = None,
    df_prod: Optional[pd.DataFrame] = None,
) -> Dict[str, Any]:
    """
    Generates summary metrics for ABC Pareto revenue classification.
    Accepts an optional precomputed product demand DataFrame to avoid redundant queries.
    """
    if df_prod is None:
        df_prod = calculate_product_demand_dataframe(source)
    total_skus = len(df_prod)
    total_revenue = float(df_prod["total_gross_revenue"].sum())

    classes = ["A", "B", "C"]
    summary_by_class = {}

    for c in classes:
        sub = df_prod[df_prod["abc_classification"] == c]
        cnt = len(sub)
        rev = round(float(sub["total_gross_revenue"].sum()), 2)
        rev_pct = round(rev / total_revenue * 100, 2) if total_revenue > 0 else 0.0
        sku_pct = round(cnt / total_skus * 100, 2)
        units = int(sub["total_units_sold"].sum())

        summary_by_class[c] = {
            "class": c,
            "sku_count": cnt,
            "sku_percentage": sku_pct,
            "total_revenue": rev,
            "revenue_percentage": rev_pct,
            "total_units_sold": units,
            "target_threshold_description": (
                "Top revenue drivers up to ~80% cumulative revenue" if c == "A"
                else "Intermediate contributors to next ~15% cumulative revenue" if c == "B"
                else "Long-tail & zero-revenue products (remaining ~5% of revenue)"
            ),
        }

    return {
        "total_skus": total_skus,
        "total_revenue": round(total_revenue, 2),
        "classes": summary_by_class,
    }


def get_zero_demand_summary(
    source: Any = None,
    df_prod: Optional[pd.DataFrame] = None,
) -> Dict[str, Any]:
    """
    Identifies zero-demand SKUs, category/brand exposures, and retail inventory value risk.
    Accepts an optional precomputed product demand DataFrame to avoid redundant queries.
    Note: Client dataset provides retail catalog price, not vendor manufacturing cost.
    Inventory value exposure is reported at retail valuation (current_stock * price).
    """
    if df_prod is None:
        df_prod = calculate_product_demand_dataframe(source)
    total_skus = len(df_prod)

    zero_df = df_prod[df_prod["is_zero_demand"]].copy()
    zero_count = len(zero_df)
    zero_pct = round(zero_count / total_skus * 100, 2)

    # Inventory exposure
    zero_stock_units = int(zero_df["current_stock"].sum())
    zero_retail_value = round(float((zero_df["current_stock"] * zero_df["price"]).sum()), 2)

    # Category breakdown
    cat_breakdown = zero_df["sport_category"].value_counts().to_dict()
    # Brand breakdown
    brand_breakdown = zero_df["brand"].value_counts().to_dict()

    return {
        "zero_demand_sku_count": zero_count,
        "zero_demand_percentage": zero_pct,
        "total_inventory_units_held": zero_stock_units,
        "total_retail_inventory_value_exposure": zero_retail_value,
        "valuation_type": "RETAIL_CATALOG_VALUATION (Vendor acquisition cost not provided)",
        "category_breakdown": cat_breakdown,
        "brand_breakdown": brand_breakdown,
    }


def get_demand_overview(source: Any = None) -> Dict[str, Any]:
    """
    High-level executive KPI overview combining window, demand tiers, velocity, and ABC metrics.
    """
    window = get_observation_window(source)
    df_prod = calculate_product_demand_dataframe(source)
    abc_summary = calculate_abc_analysis_summary(source=source, df_prod=df_prod)
    zero_summary = get_zero_demand_summary(source=source, df_prod=df_prod)

    tier_counts = df_prod["demand_tier"].value_counts().to_dict()

    return {
        "observation_window": window,
        "total_skus": len(df_prod),
        "daily_catalog_velocity": {
            "units_per_day": round(window["total_units_sold"] / window["total_days"], 2),
            "units_per_month": round(window["total_units_sold"] / window["total_months"], 2),
            "orders_per_day": round(window["total_orders"] / window["total_days"], 2),
            "orders_per_month": round(window["total_orders"] / window["total_months"], 2),
        },
        "demand_tier_distribution": {
            "Zero": int(tier_counts.get("Zero", 0)),
            "Low": int(tier_counts.get("Low", 0)),
            "Moderate": int(tier_counts.get("Moderate", 0)),
            "High": int(tier_counts.get("High", 0)),
        },
        "abc_class_distribution": {
            "A_skus": abc_summary["classes"]["A"]["sku_count"],
            "B_skus": abc_summary["classes"]["B"]["sku_count"],
            "C_skus": abc_summary["classes"]["C"]["sku_count"],
        },
        "zero_demand_metrics": {
            "sku_count": zero_summary["zero_demand_sku_count"],
            "sku_percentage": zero_summary["zero_demand_percentage"],
            "retail_value_exposure": zero_summary["total_retail_inventory_value_exposure"],
        },
    }
