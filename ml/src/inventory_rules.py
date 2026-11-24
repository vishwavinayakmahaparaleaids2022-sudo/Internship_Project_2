"""
Layer 2: Deterministic Inventory Risk & SCM Engine.
Implements exact, mathematically bounded supply chain rules for low-stock alerts,
replenishment requirements, stockout vulnerability, days of supply, and priority ordering.
"""
from typing import TYPE_CHECKING, Any, Dict, List, Optional, Tuple, Union
import numpy as np
import pandas as pd

if TYPE_CHECKING:
    from sqlalchemy.orm import Session


def calculate_stockout_vulnerability_index(current_stock: int, reorder_level: int) -> float:
    """
    Calculates the Stockout Vulnerability Index (SVI).
    Bounded strictly in [0.0, 1.0] with continuous, monotonically decreasing risk:
      - 1.00: Active Stockout (current_stock == 0).
      - 0.51 - 0.99: Stock Deficit (0 < current_stock < reorder_level).
      - 0.50: Exactly at Reorder Point (current_stock == reorder_level).
      - 0.01 - 0.49: Stock Buffer (reorder_level < current_stock < 2 * reorder_level).
      - 0.00: Fully Stocked & Buffered (current_stock >= 2 * reorder_level).
    """
    if reorder_level <= 0:
        return 1.0 if current_stock <= 0 else 0.0

    if current_stock <= 0:
        return 1.0

    if current_stock < reorder_level:
        # Deficit zone: linearly scales from 1.0 (at stock=0) to 0.5 (at stock=reorder)
        svi = 1.0 - (0.5 * (current_stock / reorder_level))
        return round(float(svi), 4)
    else:
        # Buffer zone: linearly scales from 0.5 (at stock=reorder) to 0.0 (at stock=2*reorder)
        buffer_ratio = (current_stock - reorder_level) / reorder_level
        svi = 0.5 * max(0.0, 1.0 - buffer_ratio)
        return round(float(svi), 4)


def calculate_days_of_inventory_supply(
    current_stock: int, daily_demand: float
) -> Tuple[Optional[float], str]:
    """
    Calculates Days of Inventory Supply (DOI = Current Stock / Average Daily Demand).
    Explicitly separates numeric duration from validity status:
      - 'ZERO_OBSERVED_DEMAND': daily_demand <= 0.0 (no orders in 243-day window; DOI undefined).
      - 'VALID': daily_demand > 0.0 (finite days of stock available).
    """
    if daily_demand <= 0.0:
        return None, "ZERO_OBSERVED_DEMAND"
    
    doi = round(float(current_stock / daily_demand), 1)
    return doi, "VALID"


def calculate_replenishment_requirement(current_stock: int, reorder_level: int) -> int:
    """
    Client's approved deterministic replenishment formula:
    required_stock = max(0, 2 * reorder_level - current_stock)
    """
    return max(0, (2 * reorder_level) - current_stock)


def calculate_stock_gap(current_stock: int, reorder_level: int) -> int:
    """
    Calculates immediate deficit below reorder point:
    stock_gap = max(0, reorder_level - current_stock)
    """
    return max(0, reorder_level - current_stock)


def classify_replenishment_priority(
    current_stock: int,
    reorder_level: int,
    daily_demand: float,
    doi_days: Optional[float],
) -> str:
    """
    Deterministic 5-tier SCM Replenishment Priority Matrix:
      1. CRITICAL_EXPEDITE: Stockout or severe deficit (<50% reorder level) on active demand SKU.
      2. REORDER_STANDARD: Stock below reorder level (current_stock < reorder_level).
      3. ZERO_DEMAND_REVIEW: Zero sales observed in 243 days with capital tied up in stock.
      4. OVERSTOCKED: Active demand SKU with >180 days of supply and stock > 2x reorder point.
      5. HEALTHY: Stocked above reorder point with active turnover and balanced DOI.
    """
    if current_stock <= 0:
        return "CRITICAL_EXPEDITE"

    # Severe deficit with active customer demand
    if current_stock < (reorder_level / 2.0) and daily_demand > 0:
        return "CRITICAL_EXPEDITE"

    # Standard low-stock condition
    if current_stock < reorder_level:
        return "REORDER_STANDARD"

    # Zero-demand capital tie-up
    if daily_demand <= 0:
        return "ZERO_DEMAND_REVIEW"

    # Overstocked with excessive days of supply
    if doi_days is not None and doi_days > 180.0 and current_stock >= (2 * reorder_level):
        return "OVERSTOCKED"

    return "HEALTHY"


def evaluate_catalog_inventory_risk(source: Any = None) -> List[Dict[str, Any]]:
    """
    Applies deterministic SCM rules to evaluate inventory risk across all 750 catalog SKUs.
    """
    from ml.src.demand_analytics import calculate_product_demand_dataframe
    df_prod = calculate_product_demand_dataframe(source)

    records: List[Dict[str, Any]] = []
    for _, row in df_prod.iterrows():
        pid = int(row["product_id"])
        stock = int(row["current_stock"])
        reorder = int(row["reorder_level"])
        daily_demand = float(row["units_per_day"])

        is_low = stock < reorder
        gap = calculate_stock_gap(stock, reorder)
        replenish_req = calculate_replenishment_requirement(stock, reorder)
        svi = calculate_stockout_vulnerability_index(stock, reorder)
        doi_val, doi_status = calculate_days_of_inventory_supply(stock, daily_demand)
        priority = classify_replenishment_priority(stock, reorder, daily_demand, doi_val)

        records.append({
            "product_id": pid,
            "product_name": row["product_name"],
            "sport_category": row["sport_category"],
            "brand": row["brand"],
            "price": float(row["price"]),
            "current_stock": stock,
            "reorder_level": reorder,
            "is_low_stock": is_low,
            "stock_gap": gap,
            "required_replenishment_units": replenish_req,
            "stockout_vulnerability_index": svi,
            "days_of_inventory_supply": doi_val,
            "doi_status": doi_status,
            "replenishment_priority": priority,
            "demand_tier": row["demand_tier"],
            "abc_classification": row["abc_classification"],
            "total_units_sold": int(row["total_units_sold"]),
            "units_per_day": daily_demand,
        })

    return records


def get_inventory_risk_summary(source: Any = None) -> Dict[str, Any]:
    """
    High-level inventory risk and fulfillment summary across the entire catalog.
    """
    items = evaluate_catalog_inventory_risk(source)
    df_items = pd.DataFrame(items)

    total_skus = len(df_items)
    low_stock_count = int(df_items["is_low_stock"].sum())
    reorder_required_count = int((df_items["required_replenishment_units"] > 0).sum())
    total_replenish_units = int(df_items["required_replenishment_units"].sum())

    priority_counts = df_items["replenishment_priority"].value_counts().to_dict()

    return {
        "total_skus": total_skus,
        "low_stock_skus": low_stock_count,
        "low_stock_percentage": round(low_stock_count / total_skus * 100, 2),
        "reorder_required_skus": reorder_required_count,
        "reorder_required_percentage": round(reorder_required_count / total_skus * 100, 2),
        "total_required_replenishment_units": total_replenish_units,
        "replenishment_priority_distribution": {
            "CRITICAL_EXPEDITE": int(priority_counts.get("CRITICAL_EXPEDITE", 0)),
            "REORDER_STANDARD": int(priority_counts.get("REORDER_STANDARD", 0)),
            "HEALTHY": int(priority_counts.get("HEALTHY", 0)),
            "OVERSTOCKED": int(priority_counts.get("OVERSTOCKED", 0)),
            "ZERO_DEMAND_REVIEW": int(priority_counts.get("ZERO_DEMAND_REVIEW", 0)),
        },
        "stockout_vulnerability_stats": {
            "mean_svi": round(float(df_items["stockout_vulnerability_index"].mean()), 4),
            "median_svi": round(float(df_items["stockout_vulnerability_index"].median()), 4),
            "max_svi": round(float(df_items["stockout_vulnerability_index"].max()), 4),
        },
    }


def get_filtered_inventory_risk_products(
    source: Any = None,
    priority: Optional[str] = None,
    is_low_stock: Optional[bool] = None,
    reorder_required: Optional[bool] = None,
    category: Optional[str] = None,
    brand: Optional[str] = None,
    limit: Optional[int] = None,
    offset: int = 0,
) -> Dict[str, Any]:
    """
    Returns filtered, paginated inventory risk items with total count.
    """
    items = evaluate_catalog_inventory_risk(source)
    df = pd.DataFrame(items)

    if priority:
        df = df[df["replenishment_priority"].str.upper() == priority.upper()]
    if is_low_stock is not None:
        df = df[df["is_low_stock"] == is_low_stock]
    if reorder_required is not None:
        if reorder_required:
            df = df[df["required_replenishment_units"] > 0]
        else:
            df = df[df["required_replenishment_units"] == 0]
    if category:
        df = df[df["sport_category"].str.lower() == category.lower()]
    if brand:
        df = df[df["brand"].str.lower() == brand.lower()]

    total_filtered = len(df)

    # Sort prioritized: SVI descending, required_replenishment descending
    df = df.sort_values(
        by=["stockout_vulnerability_index", "required_replenishment_units", "product_id"],
        ascending=[False, False, True],
    ).reset_index(drop=True)

    if offset > 0:
        df = df.iloc[offset:]
    if limit is not None and limit > 0:
        df = df.iloc[:limit]

    records = df.to_dict(orient="records")
    return {
        "total_count": total_filtered,
        "returned_count": len(records),
        "offset": offset,
        "limit": limit,
        "items": records,
    }
