from typing import List
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from backend.app.models.order import Order
from backend.app.models.product import Product
from backend.app.schemas.analytics.sales import (
    MonthlySalesItem,
    CategorySalesItem,
    TopProductItem,
    PaymentMethodSalesItem,
)


def get_monthly_sales(db: Session) -> List[MonthlySalesItem]:
    """
    Calculates monthly aggregated sales, order count, and units sold.
    Matches the original 'Monthly Yearly Sales' ledger.
    """
    month_expr = func.strftime("%Y-%m", Order.order_date).label("month")
    results = (
        db.query(
            month_expr,
            func.count(Order.order_id).label("orders"),
            func.sum(Order.quantity).label("quantity_sold"),
            func.sum(Order.order_amount).label("gross_sales"),
        )
        .group_by(month_expr)
        .order_by(month_expr)
        .all()
    )

    return [
        MonthlySalesItem(
            month=str(row.month),
            orders=int(row.orders),
            quantity_sold=int(row.quantity_sold),
            gross_sales=float(row.gross_sales),
        )
        for row in results
    ]


def get_category_sales(db: Session) -> List[CategorySalesItem]:
    """
    Calculates gross sales, orders, and percentage contribution grouped by sport category.
    """
    total_sales = db.query(func.coalesce(func.sum(Order.order_amount), 0.0)).scalar() or 0.0

    results = (
        db.query(
            Product.sport_category.label("category"),
            func.count(Order.order_id).label("orders"),
            func.sum(Order.quantity).label("quantity_sold"),
            func.sum(Order.order_amount).label("gross_sales"),
        )
        .join(Order, Product.product_id == Order.product_id)
        .group_by(Product.sport_category)
        .order_by(desc("gross_sales"))
        .all()
    )

    items = []
    for r in results:
        gross = float(r.gross_sales)
        pct = round((gross / total_sales * 100.0), 2) if total_sales > 0 else 0.0
        items.append(
            CategorySalesItem(
                category=str(r.category),
                orders=int(r.orders),
                quantity_sold=int(r.quantity_sold),
                gross_sales=gross,
                percentage_contribution=pct,
            )
        )
    return items


def get_top_products(db: Session, limit: int = 10, sort_by: str = "revenue") -> List[TopProductItem]:
    """
    Ranks top products by actual gross revenue, total quantity sold, or distinct order count.
    """
    if sort_by == "revenue":
        order_column = desc("gross_revenue")
    elif sort_by == "quantity":
        order_column = desc("quantity_sold")
    else:
        order_column = desc("orders_count")

    results = (
        db.query(
            Product.product_id,
            Product.product_name,
            Product.sport_category,
            Product.brand,
            Product.price.label("unit_price"),
            func.count(Order.order_id).label("orders_count"),
            func.sum(Order.quantity).label("quantity_sold"),
            func.sum(Order.order_amount).label("gross_revenue"),
        )
        .join(Order, Product.product_id == Order.product_id)
        .group_by(Product.product_id)
        .order_by(order_column)
        .limit(limit)
        .all()
    )

    return [
        TopProductItem(
            product_id=int(r.product_id),
            product_name=str(r.product_name),
            sport_category=str(r.sport_category),
            brand=str(r.brand),
            unit_price=float(r.unit_price),
            orders_count=int(r.orders_count),
            quantity_sold=int(r.quantity_sold),
            gross_revenue=float(r.gross_revenue),
        )
        for row, r in enumerate(results)
    ]


def get_payment_method_sales(db: Session) -> List[PaymentMethodSalesItem]:
    """
    Calculates order counts and gross revenue per payment method.
    """
    total_sales = db.query(func.coalesce(func.sum(Order.order_amount), 0.0)).scalar() or 0.0

    results = (
        db.query(
            Order.payment_method,
            func.count(Order.order_id).label("orders"),
            func.sum(Order.order_amount).label("gross_sales"),
        )
        .group_by(Order.payment_method)
        .order_by(desc("gross_sales"))
        .all()
    )

    return [
        PaymentMethodSalesItem(
            payment_method=str(r.payment_method),
            orders=int(r.orders),
            gross_sales=float(r.gross_sales),
            percentage_contribution=round((float(r.gross_sales) / total_sales * 100.0), 2) if total_sales > 0 else 0.0,
        )
        for r in results
    ]
