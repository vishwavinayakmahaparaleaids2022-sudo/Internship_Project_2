from pydantic import BaseModel, Field


class OverviewKPIsResponse(BaseModel):
    """
    General sales and operational KPIs calculated from database records.
    Order Amount represents Gross Sales (Price * Quantity).
    """
    total_orders: int = Field(..., description="Total count of recorded orders")
    total_gross_sales: float = Field(..., description="Sum of gross order amounts in INR")
    total_units_sold: int = Field(..., description="Total quantity of items ordered across all orders")
    average_order_value: float = Field(..., description="Gross revenue divided by total orders")
    total_customers: int = Field(..., description="Total count of registered customers")
    total_products: int = Field(..., description="Total SKUs in product catalog")
    delivered_orders: int = Field(..., description="Orders with status 'Delivered'")
    cancelled_orders: int = Field(..., description="Orders with status 'Cancelled'")
    returned_orders: int = Field(..., description="Orders with status 'Returned'")
    processing_orders: int = Field(..., description="Orders with status 'Processing'")
    shipped_orders: int = Field(..., description="Orders with status 'Shipped'")
    delivery_rate: float = Field(..., description="Delivered orders as % of total orders")
    return_rate: float = Field(..., description="Returned orders as % of total orders")
    cancellation_rate: float = Field(..., description="Cancelled orders as % of total orders")
    currency: str = Field("INR", description="Operational currency code")
