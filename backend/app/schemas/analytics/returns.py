from typing import List
from pydantic import BaseModel, Field


class ReturnCategoryBreakdown(BaseModel):
    category: str = Field(..., description="Sport category")
    returned_orders: int = Field(..., description="Count of returned orders in this category")
    return_rate: float = Field(..., description="Category return rate (returned orders / total category orders * 100)")
    returned_sales: float = Field(..., description="Gross order amount of returned orders in category")


class ReturnProductBreakdown(BaseModel):
    product_id: int
    product_name: str
    sport_category: str
    returned_orders: int
    returned_sales: float


class ReturnsAnalyticsResponse(BaseModel):
    returned_orders_count: int = Field(..., description="Total orders with status 'Returned'")
    return_percentage: float = Field(..., description="Returned orders as % of total orders")
    gross_sales_returned: float = Field(..., description="Gross sales value of returned orders in INR")
    category_breakdown: List[ReturnCategoryBreakdown]
    product_breakdown: List[ReturnProductBreakdown]
    data_notice: str = Field(
        "Notice: The client dataset contains exactly 28 returned orders (3.73% return rate) without standalone return-reason tables.",
        description="Dataset limitation disclosure"
    )
