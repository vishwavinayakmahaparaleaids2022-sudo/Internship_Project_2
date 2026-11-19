from typing import List
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from backend.app.models.customer import Customer
from backend.app.models.order import Order
from backend.app.schemas.analytics.customers import (
    CustomerSegmentItem,
    CustomerCityItem,
    CustomerProfileItem,
)


def get_customer_segments(db: Session) -> List[CustomerSegmentItem]:
    """
    Calculates customer count, order volume, gross sales, and average order value
    broken down by customer segment. Note: Each customer placed exactly one order.
    """
    results = (
        db.query(
            Customer.customer_segment,
            func.count(Customer.customer_id).label("customer_count"),
            func.count(Order.order_id).label("order_count"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("gross_sales"),
            func.coalesce(func.avg(Order.order_amount), 0.0).label("avg_order_amount"),
        )
        .join(Order, Customer.customer_id == Order.customer_id, isouter=True)
        .group_by(Customer.customer_segment)
        .order_by(desc("gross_sales"))
        .all()
    )

    return [
        CustomerSegmentItem(
            customer_segment=str(r.customer_segment),
            customer_count=int(r.customer_count),
            order_count=int(r.order_count),
            gross_sales=float(r.gross_sales),
            average_order_amount=round(float(r.avg_order_amount), 2),
        )
        for r in results
    ]


def get_customer_cities(db: Session) -> List[CustomerCityItem]:
    """
    Aggregates customer registrations and revenue across Indian metropolitan cities.
    """
    results = (
        db.query(
            Customer.location.label("city"),
            func.count(Customer.customer_id).label("customer_count"),
            func.count(Order.order_id).label("orders"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("gross_sales"),
            func.coalesce(func.avg(Order.order_amount), 0.0).label("avg_order_val"),
        )
        .join(Order, Customer.customer_id == Order.customer_id, isouter=True)
        .group_by(Customer.location)
        .order_by(desc("gross_sales"))
        .all()
    )

    return [
        CustomerCityItem(
            city=str(r.city),
            customer_count=int(r.customer_count),
            orders=int(r.orders),
            gross_sales=float(r.gross_sales),
            average_order_value=round(float(r.avg_order_val), 2),
        )
        for r in results
    ]


def get_customer_profiles(db: Session) -> List[CustomerProfileItem]:
    """
    Calculates distribution and revenue metrics across customer profile cohorts
    ('Mature', 'Adult', 'Young Adult').
    """
    total_customers = db.query(func.count(Customer.customer_id)).scalar() or 0

    results = (
        db.query(
            Customer.customer_profile,
            func.count(Customer.customer_id).label("customer_count"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("gross_sales"),
            func.coalesce(func.avg(Order.order_amount), 0.0).label("avg_order_amount"),
        )
        .join(Order, Customer.customer_id == Order.customer_id, isouter=True)
        .group_by(Customer.customer_profile)
        .order_by(desc("customer_count"))
        .all()
    )

    items = []
    for r in results:
        count = int(r.customer_count)
        pct = round((count / total_customers * 100.0), 2) if total_customers > 0 else 0.0
        items.append(
            CustomerProfileItem(
                customer_profile=str(r.customer_profile),
                customer_count=count,
                percentage=pct,
                gross_sales=float(r.gross_sales),
                average_order_amount=round(float(r.avg_order_amount), 2),
            )
        )
    return items
