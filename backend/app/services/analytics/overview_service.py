from sqlalchemy.orm import Session
from sqlalchemy import func, case
from backend.app.models.order import Order
from backend.app.models.customer import Customer
from backend.app.models.product import Product
from backend.app.schemas.analytics.overview import OverviewKPIsResponse


def get_overview_kpis(db: Session) -> OverviewKPIsResponse:
    """
    Computes high-level sales and operational KPIs directly from the relational database.
    Order Amount represents Gross Sales (Price * Quantity).
    """
    # Orders aggregate
    order_stats = db.query(
        func.count(Order.order_id).label("total_orders"),
        func.coalesce(func.sum(Order.order_amount), 0.0).label("total_gross_sales"),
        func.coalesce(func.sum(Order.quantity), 0).label("total_units_sold"),
        func.sum(case((Order.order_status == "Delivered", 1), else_=0)).label("delivered_orders"),
        func.sum(case((Order.order_status == "Cancelled", 1), else_=0)).label("cancelled_orders"),
        func.sum(case((Order.order_status == "Returned", 1), else_=0)).label("returned_orders"),
        func.sum(case((Order.order_status == "Processing", 1), else_=0)).label("processing_orders"),
        func.sum(case((Order.order_status == "Shipped", 1), else_=0)).label("shipped_orders"),
    ).first()

    total_orders = order_stats.total_orders or 0
    total_gross_sales = float(order_stats.total_gross_sales or 0.0)
    total_units_sold = int(order_stats.total_units_sold or 0)
    delivered_orders = int(order_stats.delivered_orders or 0)
    cancelled_orders = int(order_stats.cancelled_orders or 0)
    returned_orders = int(order_stats.returned_orders or 0)
    processing_orders = int(order_stats.processing_orders or 0)
    shipped_orders = int(order_stats.shipped_orders or 0)

    # Customers & Products counts
    total_customers = db.query(func.count(Customer.customer_id)).scalar() or 0
    total_products = db.query(func.count(Product.product_id)).scalar() or 0

    # Rate calculations (handling zero-division safely)
    aov = round(total_gross_sales / total_orders, 2) if total_orders > 0 else 0.0
    delivery_rate = round((delivered_orders / total_orders) * 100.0, 2) if total_orders > 0 else 0.0
    return_rate = round((returned_orders / total_orders) * 100.0, 2) if total_orders > 0 else 0.0
    cancellation_rate = round((cancelled_orders / total_orders) * 100.0, 2) if total_orders > 0 else 0.0

    return OverviewKPIsResponse(
        total_orders=total_orders,
        total_gross_sales=total_gross_sales,
        total_units_sold=total_units_sold,
        average_order_value=aov,
        total_customers=total_customers,
        total_products=total_products,
        delivered_orders=delivered_orders,
        cancelled_orders=cancelled_orders,
        returned_orders=returned_orders,
        processing_orders=processing_orders,
        shipped_orders=shipped_orders,
        delivery_rate=delivery_rate,
        return_rate=return_rate,
        cancellation_rate=cancellation_rate,
        currency="INR",
    )
