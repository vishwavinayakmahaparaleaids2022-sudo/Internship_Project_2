from typing import List
from pydantic import BaseModel, Field


class MonthlySalesItem(BaseModel):
    month: str = Field(..., description="Year-Month formatted string (e.g. '2026-01')")
    orders: int = Field(..., description="Number of orders in the month")
    quantity_sold: int = Field(..., description="Total units sold in the month")
    gross_sales: float = Field(..., description="Gross revenue generated in the month in INR")


class CategorySalesItem(BaseModel):
    category: str = Field(..., description="Sport category name")
    orders: int = Field(..., description="Number of orders in this category")
    quantity_sold: int = Field(..., description="Units sold in this category")
    gross_sales: float = Field(..., description="Gross revenue in INR")
    percentage_contribution: float = Field(..., description="Share of total gross sales (0-100%)")


class TopProductItem(BaseModel):
    product_id: int
    product_name: str
    sport_category: str
    brand: str
    unit_price: float
    orders_count: int
    quantity_sold: int
    gross_revenue: float


class PaymentMethodSalesItem(BaseModel):
    payment_method: str = Field(..., description="Payment channel (UPI, Wallet, etc.)")
    orders: int = Field(..., description="Order count for this channel")
    gross_sales: float = Field(..., description="Total gross sales in INR")
    percentage_contribution: float = Field(..., description="Share of total gross sales (0-100%)")
