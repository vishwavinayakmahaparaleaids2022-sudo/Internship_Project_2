from typing import List
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, asc, case
from backend.app.models.inventory import Inventory
from backend.app.models.product import Product
from backend.app.schemas.analytics.inventory import (
    InventoryOverviewResponse,
    StockAvailabilitySummary,
    LowStockItem,
    CategoryInventoryItem,
)


def get_inventory_overview(db: Session) -> InventoryOverviewResponse:
    """
    Calculates overall warehouse stock metrics, low-stock alerts, and reorder requirements.
    """
    stats = db.query(
        func.count(Inventory.product_id).label("total_skus"),
        func.coalesce(func.sum(Inventory.current_stock), 0).label("total_stock_units"),
        func.sum(case((Inventory.current_stock <= Inventory.reorder_level, 1), else_=0)).label("low_stock_sku_count"),
        func.sum(case((Inventory.current_stock == 0, 1), else_=0)).label("out_of_stock_count"),
        func.sum(case((Inventory.future_inventory_requirement > 0, 1), else_=0)).label("reorder_required_count"),
        func.coalesce(func.sum(Inventory.future_inventory_requirement), 0).label("total_reorder_units_needed"),
    ).first()

    total_skus = stats.total_skus or 0
    total_stock_units = int(stats.total_stock_units or 0)
    low_stock_sku_count = int(stats.low_stock_sku_count or 0)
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
        out_of_stock_count=out_of_stock_count,
        reorder_required_count=reorder_required_count,
        total_reorder_units_needed=total_reorder_units_needed,
        stock_availability=stock_summary,
    )


def get_low_stock_products(db: Session, limit: int = 50) -> List[LowStockItem]:
    """
    Returns prioritized queue of SKUs at or below their reorder safety threshold.
    """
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
    Aggregates inventory counts, stock volumes, and low-stock instances by sport category.
    """
    results = (
        db.query(
            Product.sport_category.label("category"),
            func.count(Inventory.product_id).label("total_skus"),
            func.sum(Inventory.current_stock).label("total_stock"),
            func.sum(case((Inventory.current_stock <= Inventory.reorder_level, 1), else_=0)).label("low_stock_skus"),
            func.sum(Inventory.future_inventory_requirement).label("reorder_units_needed"),
            func.avg(Inventory.current_stock).label("avg_stock_per_sku"),
        )
        .join(Inventory, Product.product_id == Inventory.product_id)
        .group_by(Product.sport_category)
        .order_by(desc("low_stock_skus"), desc("total_stock"))
        .all()
    )

    return [
        CategoryInventoryItem(
            category=str(r.category),
            total_skus=int(r.total_skus),
            total_stock=int(r.total_stock),
            low_stock_skus=int(r.low_stock_skus),
            reorder_units_needed=int(r.reorder_units_needed),
            average_stock_per_sku=round(float(r.avg_stock_per_sku), 2),
        )
        for r in results
    ]
