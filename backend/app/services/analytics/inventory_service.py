"""
Inventory & Supply Chain Analytics Service.
Computes warehouse overview KPIs, safety stock thresholds, category/brand stock allocation,
retail inventory valuation exposure (SCM Priority & ABC tiers), and single-SKU dossiers.
All deterministic SCM rules and zero-demand safeguards are strictly preserved.
"""
from typing import Any, Dict, List, Optional
from fastapi import HTTPException
from sqlalchemy import asc, case, desc, func
from sqlalchemy.orm import Session

from backend.app.models.inventory import Inventory
from backend.app.models.product import Product
from backend.app.schemas.analytics.inventory import (
    BrandInventoryItem,
    CategoryInventoryItem,
    InventoryOverviewResponse,
    InventoryValuationResponse,
    LowStockItem,
    SkuInventoryDetailResponse,
    StockAvailabilitySummary,
    ValuationAbcItem,
    ValuationPriorityItem,
)
from ml.src.inventory_rules import evaluate_catalog_inventory_risk

# Valuation constants & disclaimers (immutable domain rules)
CATALOG_GROSS_REVENUE = 14519959.0
ABC_SALES_REVENUE_MAP = {
    "A": 11634459.0,
    "B": 2159659.0,
    "C": 725841.0,
}
SCM_PRIORITY_DEFINITIONS = [
    ("OVERSTOCKED", "Overstocked Buffer"),
    ("ZERO_DEMAND_REVIEW", "Zero-Demand Capital Review"),
    ("HEALTHY", "Healthy Active Stock"),
    ("REORDER_STANDARD", "Standard Reorder Candidate"),
    ("CRITICAL_EXPEDITE", "Critical Expedite Alert"),
]
VALUATION_DISCLAIMER = (
    "Retail Inventory Exposure represents the theoretical gross merchandise value if every held unit were sold "
    "at full catalog price. It does NOT represent procurement cost, invested capital, or inventory holding losses, "
    "as wholesale vendor procurement prices are unavailable in this dataset."
)


# =============================================================================
# Reusable Database Query Helper
# =============================================================================

def _query_grouped_inventory_aggregates(db: Session, dimension_column: Any):
    """
    Executes standardized SQL aggregation over inventory and product catalog,
    grouped by the provided dimension (sport_category or brand).
    """
    return (
        db.query(
            dimension_column.label("dimension"),
            func.count(Inventory.product_id).label("total_skus"),
            func.sum(Inventory.current_stock).label("total_stock"),
            func.sum(Product.price * Inventory.current_stock).label("total_retail_value"),
            func.sum(case((Inventory.current_stock <= Inventory.reorder_level, 1), else_=0)).label("low_stock_skus"),
            func.sum(Inventory.future_inventory_requirement).label("reorder_units_needed"),
            func.avg(Inventory.current_stock).label("avg_stock_per_sku"),
        )
        .join(Inventory, Product.product_id == Inventory.product_id)
        .group_by(dimension_column)
        .order_by(desc("total_stock"))
        .all()
    )


# =============================================================================
# Service Endpoints Implementation
# =============================================================================

def get_inventory_overview(db: Session) -> InventoryOverviewResponse:
    """
    Calculates overall warehouse stock metrics, low-stock alerts, and replenishment requirements.
    Uses pure SQL aggregation for instant evaluation over 750 SKUs.
    """
    stats = db.query(
        func.count(Inventory.product_id).label("total_skus"),
        func.coalesce(func.sum(Inventory.current_stock), 0).label("total_stock_units"),
        func.sum(case((Inventory.current_stock <= Inventory.reorder_level, 1), else_=0)).label("low_stock_sku_count"),
        func.sum(
            case(
                (Inventory.current_stock < Inventory.reorder_level, Inventory.reorder_level - Inventory.current_stock),
                else_=0,
            )
        ).label("immediate_stock_gap"),
        func.sum(case((Inventory.current_stock == 0, 1), else_=0)).label("out_of_stock_count"),
        func.sum(case((Inventory.future_inventory_requirement > 0, 1), else_=0)).label("reorder_required_count"),
        func.coalesce(func.sum(Inventory.future_inventory_requirement), 0).label("total_reorder_units_needed"),
    ).first()

    total_skus = int(stats.total_skus or 0)
    total_stock_units = int(stats.total_stock_units or 0)
    low_stock_sku_count = int(stats.low_stock_sku_count or 0)
    immediate_stock_gap = int(stats.immediate_stock_gap or 0)
    out_of_stock_count = int(stats.out_of_stock_count or 0)
    reorder_required_count = int(stats.reorder_required_count or 0)
    total_reorder_units_needed = int(stats.total_reorder_units_needed or 0)

    healthy_skus = total_skus - low_stock_sku_count
    healthy_pct = round((healthy_skus / total_skus * 100.0), 2) if total_skus > 0 else 0.0

    stock_summary = StockAvailabilitySummary(
        healthy_stock_skus=healthy_skus,
        low_stock_skus=low_stock_sku_count,
        out_of_stock_skus=out_of_stock_count,
        healthy_stock_percentage=healthy_pct,
    )

    return InventoryOverviewResponse(
        total_skus=total_skus,
        total_stock_units=total_stock_units,
        low_stock_sku_count=low_stock_sku_count,
        immediate_stock_gap=immediate_stock_gap,
        out_of_stock_count=out_of_stock_count,
        reorder_required_count=reorder_required_count,
        total_reorder_units_needed=total_reorder_units_needed,
        stock_availability=stock_summary,
    )


def get_low_stock_products(db: Session, limit: int = 50) -> List[LowStockItem]:
    """Returns prioritized queue of SKUs at or below their reorder safety threshold."""
    results = (
        db.query(
            Inventory.product_id,
            Inventory.product_name,
            Product.sport_category,
            Inventory.current_stock,
            Inventory.reorder_level,
            Inventory.future_inventory_requirement,
            Inventory.low_stock_alert,
        )
        .join(Product, Inventory.product_id == Product.product_id)
        .filter(Inventory.current_stock <= Inventory.reorder_level)
        .order_by(asc(Inventory.current_stock))
        .limit(limit)
        .all()
    )

    return [
        LowStockItem(
            product_id=int(r.product_id),
            product_name=str(r.product_name),
            sport_category=str(r.sport_category),
            current_stock=int(r.current_stock),
            reorder_level=int(r.reorder_level),
            future_inventory_requirement=int(r.future_inventory_requirement),
            low_stock_status=str(r.low_stock_alert),
        )
        for r in results
    ]


def get_category_inventory(db: Session) -> List[CategoryInventoryItem]:
    """
    Aggregates inventory counts, stock volumes, retail value exposure, and low-stock instances by sport category.
    """
    results = _query_grouped_inventory_aggregates(db, Product.sport_category)

    total_catalog_stock = sum(int(r.total_stock) for r in results) or 1
    total_catalog_value = sum(float(r.total_retail_value) for r in results) or 1.0

    return [
        CategoryInventoryItem(
            category=str(r.dimension),
            total_skus=int(r.total_skus),
            total_stock=int(r.total_stock),
            total_retail_value=round(float(r.total_retail_value), 2),
            low_stock_skus=int(r.low_stock_skus),
            reorder_units_needed=int(r.reorder_units_needed),
            average_stock_per_sku=round(float(r.avg_stock_per_sku), 2),
            stock_percentage=round(int(r.total_stock) / total_catalog_stock * 100.0, 2),
            retail_value_percentage=round(float(r.total_retail_value) / total_catalog_value * 100.0, 2),
        )
        for r in results
    ]


def get_brand_inventory(db: Session) -> List[BrandInventoryItem]:
    """
    Aggregates inventory counts, stock volumes, retail value exposure, and low-stock instances by brand.
    """
    results = _query_grouped_inventory_aggregates(db, Product.brand)

    total_catalog_stock = sum(int(r.total_stock) for r in results) or 1
    total_catalog_value = sum(float(r.total_retail_value) for r in results) or 1.0

    return [
        BrandInventoryItem(
            brand=str(r.dimension),
            total_skus=int(r.total_skus),
            total_stock=int(r.total_stock),
            total_retail_value=round(float(r.total_retail_value), 2),
            low_stock_skus=int(r.low_stock_skus),
            reorder_units_needed=int(r.reorder_units_needed),
            average_stock_per_sku=round(float(r.avg_stock_per_sku), 2),
            stock_percentage=round(int(r.total_stock) / total_catalog_stock * 100.0, 2),
            retail_value_percentage=round(float(r.total_retail_value) / total_catalog_value * 100.0, 2),
        )
        for r in results
    ]


def get_inventory_valuation_summary(db: Session) -> InventoryValuationResponse:
    """
    Calculates aggregated retail inventory exposure broken down by SCM priority and ABC tier.
    Uses pure in-memory calculation over validated catalog risk evaluation without DataFrame overhead.
    """
    items = evaluate_catalog_inventory_risk(source=db)

    # Compute global totals
    total_stock = sum(int(it["current_stock"]) for it in items)
    total_retail_value = round(sum(float(it["current_stock"] * it["price"]) for it in items), 2)

    # SCM Priority stratification
    by_priority: List[ValuationPriorityItem] = []
    for prio_key, prio_lbl in SCM_PRIORITY_DEFINITIONS:
        matched = [it for it in items if it.get("replenishment_priority") == prio_key]
        skus = len(matched)
        units = sum(int(it["current_stock"]) for it in matched) if skus > 0 else 0
        val = round(sum(float(it["current_stock"] * it["price"]) for it in matched), 2) if skus > 0 else 0.0

        by_priority.append(
            ValuationPriorityItem(
                priority=prio_key,
                priority_label=prio_lbl,
                sku_count=skus,
                stock_units=units,
                stock_percentage=round(units / total_stock * 100.0, 2) if total_stock > 0 else 0.0,
                retail_value=val,
                retail_value_percentage=round(val / total_retail_value * 100.0, 2) if total_retail_value > 0 else 0.0,
            )
        )

    # ABC Tier stratification
    by_abc: List[ValuationAbcItem] = []
    for tier in ["A", "B", "C"]:
        matched = [it for it in items if it.get("abc_classification") == tier]
        skus = len(matched)
        units = sum(int(it["current_stock"]) for it in matched) if skus > 0 else 0
        val = round(sum(float(it["current_stock"] * it["price"]) for it in matched), 2) if skus > 0 else 0.0
        sales = ABC_SALES_REVENUE_MAP.get(tier, 0.0)

        by_abc.append(
            ValuationAbcItem(
                abc_tier=tier,
                sku_count=skus,
                stock_units=units,
                stock_percentage=round(units / total_stock * 100.0, 2) if total_stock > 0 else 0.0,
                retail_value=val,
                retail_value_percentage=round(val / total_retail_value * 100.0, 2) if total_retail_value > 0 else 0.0,
                sales_revenue=sales,
                sales_percentage=round(sales / CATALOG_GROSS_REVENUE * 100.0, 2),
            )
        )

    return InventoryValuationResponse(
        total_catalog_stock=total_stock,
        total_retail_inventory_value=total_retail_value,
        valuation_type="Retail Selling Price Exposure",
        disclaimer=VALUATION_DISCLAIMER,
        by_scm_priority=by_priority,
        by_abc_tier=by_abc,
    )


def get_sku_inventory_detail(db: Session, product_id: int) -> SkuInventoryDetailResponse:
    """
    Returns single-product detailed inventory, risk, velocity, and SCM status dossier.
    Raises HTTPException 404 if product does not exist in the catalog.
    """
    items = evaluate_catalog_inventory_risk(source=db)
    matched = [it for it in items if it["product_id"] == product_id]

    if not matched:
        raise HTTPException(status_code=404, detail=f"Product with ID {product_id} not found in catalog.")

    row = matched[0]
    stock = int(row["current_stock"])
    reorder = int(row["reorder_level"])
    units_sold = int(row["total_units_sold"])
    price = float(row["price"])
    priority = str(row["replenishment_priority"])

    # Fetch supplementary attributes
    prod = db.query(Product).filter(Product.product_id == product_id).first()
    discount_pct = float(prod.discount_pct) if prod else 0.0
    rating = float(prod.rating) if prod else 0.0

    # Deterministic status reason logic based on SCM Priority
    if priority == "CRITICAL_EXPEDITE":
        status_reason = (
            f"Critical stock deficit ({stock} units held vs {reorder} unit reorder point) "
            f"with active customer sales demand ({units_sold} units sold). Restock required immediately."
        )
    elif priority == "REORDER_STANDARD":
        if units_sold == 0:
            status_reason = (
                f"Current stock ({stock} units) is below reorder point ({reorder} units), but ZERO sales "
                f"have been observed across 243 days. Caution: restocking may cause dead capital tie-up."
            )
        else:
            status_reason = (
                f"Stock ({stock} units) is below safety reorder threshold ({reorder} units) with "
                f"moderate sales activity ({units_sold} units sold). Standard replenishment recommended."
            )
    elif priority == "ZERO_DEMAND_REVIEW":
        status_reason = (
            f"Zero customer purchases observed across the 243-day monitoring window. Holding {stock} units "
            f"(₹{stock * price:,.2f} retail exposure) above reorder threshold. Recommend commercial review."
        )
    elif priority == "OVERSTOCKED":
        doi_val = row.get("days_of_inventory_supply")
        doi_str = f"{doi_val:.0f} days" if doi_val is not None else "N/A"
        status_reason = (
            f"Excess inventory volume ({stock} units vs {reorder} reorder point) representing ~{doi_str} "
            f"of supply at current sales velocity. No replenishment required."
        )
    else:  # HEALTHY
        status_reason = (
            f"Stock volume ({stock} units) is balanced with healthy coverage above reorder point ({reorder} units) "
            f"and active inventory turnover ({units_sold} units sold)."
        )

    return SkuInventoryDetailResponse(
        product_id=int(row["product_id"]),
        product_name=str(row["product_name"]),
        sport_category=str(row["sport_category"]),
        brand=str(row["brand"]),
        price=price,
        discount_pct=discount_pct,
        rating=rating,
        current_stock=stock,
        reorder_level=reorder,
        stock_gap=int(row["stock_gap"]),
        required_replenishment_units=int(row["required_replenishment_units"]),
        is_low_stock=bool(row["is_low_stock"]),
        stockout_vulnerability_index=float(row["stockout_vulnerability_index"]),
        days_of_inventory_supply=float(row["days_of_inventory_supply"]) if row["days_of_inventory_supply"] is not None else None,
        doi_status=str(row["doi_status"]),
        replenishment_priority=priority,
        demand_tier=str(row["demand_tier"]),
        abc_classification=str(row["abc_classification"]),
        total_units_sold=units_sold,
        total_gross_revenue=round(float(price * units_sold), 2),
        units_per_day=float(row["units_per_day"]),
        retail_inventory_value=round(float(price * stock), 2),
        status_reason=status_reason,
    )
