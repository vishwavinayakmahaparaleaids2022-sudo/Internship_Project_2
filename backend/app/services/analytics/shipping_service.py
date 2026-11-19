from typing import List, Dict
import statistics
from sqlalchemy.orm import Session
from sqlalchemy import func, desc, and_, case
from backend.app.models.shipping import Shipping
from backend.app.models.order import Order
from backend.app.schemas.analytics.shipping import (
    ShippingOverviewResponse,
    ShippingMethodItem,
    DelayDistributionItem,
    ShippingDelayStatsResponse,
)


def get_shipping_overview(db: Session) -> ShippingOverviewResponse:
    """
    Computes shipping SLA adherence and transit performance.
    In accordance with domain rules, actual delivery performance is measured solely
    across completed ('Delivered') orders, excluding undelivered, in-transit, or cancelled orders.
    """
    total_shipments = db.query(func.count(Shipping.order_id)).scalar() or 0

    delivered_stats = (
        db.query(
            func.count(Shipping.order_id).label("delivered_count"),
            func.sum(case((Shipping.delivery_delay_days == 0, 1), else_=0)).label("on_time_count"),
            func.sum(case((Shipping.delivery_delay_days > 0, 1), else_=0)).label("delayed_count"),
            func.avg(Shipping.delivery_delay_days).label("avg_delay"),
            func.max(Shipping.delivery_delay_days).label("max_delay"),
        )
        .join(Order, Shipping.order_id == Order.order_id)
        .filter(Order.order_status == "Delivered")
        .first()
    )

    delivered_count = delivered_stats.delivered_count or 0
    on_time_count = int(delivered_stats.on_time_count or 0)
    delayed_count = int(delivered_stats.delayed_count or 0)
    avg_delay = round(float(delivered_stats.avg_delay or 0.0), 2)
    max_delay = int(delivered_stats.max_delay or 0)

    perf_pct = round((on_time_count / delivered_count * 100.0), 2) if delivered_count > 0 else 0.0

    return ShippingOverviewResponse(
        total_shipments=total_shipments,
        delivered_shipments=delivered_count,
        delayed_shipments=delayed_count,
        on_time_shipments=on_time_count,
        average_delivery_delay=avg_delay,
        maximum_delivery_delay=max_delay,
        delivery_performance_percentage=perf_pct,
    )


def get_shipping_methods(db: Session) -> List[ShippingMethodItem]:
    """
    Calculates logistics metrics, shipping costs, and delay rates by carrier tier.
    """
    results = (
        db.query(
            Shipping.shipping_method,
            func.count(Shipping.order_id).label("shipment_count"),
            func.avg(Shipping.shipping_cost).label("avg_cost"),
            # Only calculate delay metrics for delivered orders
            func.avg(
                case((Order.order_status == "Delivered", Shipping.delivery_delay_days), else_=None)
            ).label("avg_delay"),
            func.sum(
                case(
                    (and_(Order.order_status == "Delivered", Shipping.delivery_delay_days == 0), 1),
                    else_=0,
                )
            ).label("on_time_count"),
            func.sum(
                case(
                    (and_(Order.order_status == "Delivered", Shipping.delivery_delay_days > 0), 1),
                    else_=0,
                )
            ).label("delayed_count"),
        )
        .join(Order, Shipping.order_id == Order.order_id)
        .group_by(Shipping.shipping_method)
        .order_by(desc("shipment_count"))
        .all()
    )

    return [
        ShippingMethodItem(
            shipping_method=str(r.shipping_method),
            shipment_count=int(r.shipment_count),
            average_shipping_cost=round(float(r.avg_cost or 0.0), 2),
            average_delay=round(float(r.avg_delay or 0.0), 2),
            on_time_count=int(r.on_time_count or 0),
            delayed_count=int(r.delayed_count or 0),
        )
        for r in results
    ]


def get_shipping_delays(db: Session) -> ShippingDelayStatsResponse:
    """
    Calculates frequency distribution of delivery delays and delay statistics
    for completed shipments.
    """
    delivered_delays = (
        db.query(Shipping.delivery_delay_days)
        .join(Order, Shipping.order_id == Order.order_id)
        .filter(Order.order_status == "Delivered")
        .all()
    )

    delays_list = [d[0] for d in delivered_delays if d[0] is not None]

    if not delays_list:
        return ShippingDelayStatsResponse(
            delay_distribution=[],
            average_delay=0.0,
            median_delay=0.0,
            max_delay=0,
            min_delay=0,
            risk_distribution={},
        )

    total_delivered = len(delays_list)
    avg_delay = round(sum(delays_list) / total_delivered, 2)
    median_delay = float(statistics.median(delays_list))
    max_delay = max(delays_list)
    min_delay = min(delays_list)

    # Distribution counts
    delay_counts: Dict[int, int] = {}
    for d in delays_list:
        delay_counts[d] = delay_counts.get(d, 0) + 1

    dist_items = [
        DelayDistributionItem(
            delay_days=days,
            count=count,
            percentage=round((count / total_delivered * 100.0), 2),
        )
        for days, count in sorted(delay_counts.items())
    ]

    # Risk distribution from sheet labels across all shipments
    risk_results = (
        db.query(Shipping.delay_prediction, func.count(Shipping.order_id))
        .group_by(Shipping.delay_prediction)
        .all()
    )
    risk_dict = {str(r[0]): int(r[1]) for r in risk_results}

    return ShippingDelayStatsResponse(
        delay_distribution=dist_items,
        average_delay=avg_delay,
        median_delay=median_delay,
        max_delay=max_delay,
        min_delay=min_delay,
        risk_distribution=risk_dict,
    )
