from typing import List
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from backend.app.models.order import Order
from backend.app.models.product import Product
from backend.app.schemas.analytics.returns import (
    ReturnsAnalyticsResponse,
    ReturnCategoryBreakdown,
    ReturnProductBreakdown,
)


def get_returns_analytics(db: Session) -> ReturnsAnalyticsResponse:
    """
    Computes return rates and gross refund exposure across categories and products.
    Uses 'Order Status == Returned' as the single source of truth for return events.
    """
    total_orders = db.query(func.count(Order.order_id)).scalar() or 0

    return_stats = (
        db.query(
            func.count(Order.order_id).label("returned_count"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("returned_sales"),
        )
        .filter(Order.order_status == "Returned")
        .first()
    )

    returned_count = int(return_stats.returned_count or 0)
    returned_sales = float(return_stats.returned_sales or 0.0)
    return_pct = round((returned_count / total_orders * 100.0), 2) if total_orders > 0 else 0.0

    # Category breakdown: calculate total orders per category and returned orders per category
    cat_totals = dict(
        db.query(Product.sport_category, func.count(Order.order_id))
        .join(Order, Product.product_id == Order.product_id)
        .group_by(Product.sport_category)
        .all()
    )

    cat_returns = (
        db.query(
            Product.sport_category.label("category"),
            func.count(Order.order_id).label("returned_orders"),
            func.sum(Order.order_amount).label("returned_sales"),
        )
        .join(Order, Product.product_id == Order.product_id)
        .filter(Order.order_status == "Returned")
        .group_by(Product.sport_category)
        .order_by(desc("returned_orders"))
        .all()
    )

    cat_items = []
    for r in cat_returns:
        cat_name = str(r.category)
        cat_total = cat_totals.get(cat_name, 1)
        cat_ret_count = int(r.returned_orders)
        rate = round((cat_ret_count / cat_total * 100.0), 2) if cat_total > 0 else 0.0
        cat_items.append(
            ReturnCategoryBreakdown(
                category=cat_name,
                returned_orders=cat_ret_count,
                return_rate=rate,
                returned_sales=float(r.returned_sales),
            )
        )

    # Product breakdown (all returned products)
    prod_returns = (
        db.query(
            Product.product_id,
            Product.product_name,
            Product.sport_category,
            func.count(Order.order_id).label("returned_orders"),
            func.sum(Order.order_amount).label("returned_sales"),
        )
        .join(Order, Product.product_id == Order.product_id)
        .filter(Order.order_status == "Returned")
        .group_by(Product.product_id)
        .order_by(desc("returned_orders"), desc("returned_sales"))
        .limit(10)
        .all()
    )

    prod_items = [
        ReturnProductBreakdown(
            product_id=int(r.product_id),
            product_name=str(r.product_name),
            sport_category=str(r.sport_category),
            returned_orders=int(r.returned_orders),
            returned_sales=float(r.returned_sales),
        )
        for r in prod_returns
    ]

    return ReturnsAnalyticsResponse(
        returned_orders_count=returned_count,
        return_percentage=return_pct,
        gross_sales_returned=returned_sales,
        category_breakdown=cat_items,
        product_breakdown=prod_items,
    )
