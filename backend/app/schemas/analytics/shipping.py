from typing import List, Dict
from pydantic import BaseModel, Field


class ShippingOverviewResponse(BaseModel):
    total_shipments: int = Field(..., description="Total shipment records in logistics ledger")
    delivered_shipments: int = Field(..., description="Delivered orders with completed transit")
    delayed_shipments: int = Field(..., description="Delivered orders with delivery delay > 0 days")
    on_time_shipments: int = Field(..., description="Delivered orders with delivery delay == 0 days")
    average_delivery_delay: float = Field(..., description="Average delay in days for delivered orders")
    maximum_delivery_delay: int = Field(..., description="Maximum recorded delay in days for delivered orders")
    delivery_performance_percentage: float = Field(..., description="On-time delivered orders as % of delivered orders")


class ShippingMethodItem(BaseModel):
    shipping_method: str = Field(..., description="Carrier tier: Standard, Express, or Same Day")
    shipment_count: int = Field(..., description="Total shipments assigned to method")
    average_shipping_cost: float = Field(..., description="Mean shipping charge in INR")
    average_delay: float = Field(..., description="Mean delay in days for delivered shipments")
    on_time_count: int = Field(..., description="On-time shipments count")
    delayed_count: int = Field(..., description="Delayed shipments count")


class DelayDistributionItem(BaseModel):
    delay_days: int = Field(..., description="Number of days delayed beyond expected delivery date")
    count: int = Field(..., description="Delivered orders with this delay")
    percentage: float = Field(..., description="Share of delivered orders (0-100%)")


class ShippingDelayStatsResponse(BaseModel):
    delay_distribution: List[DelayDistributionItem]
    average_delay: float = Field(..., description="Mean delay in days across delivered orders")
    median_delay: float = Field(..., description="Median delay in days across delivered orders")
    max_delay: int = Field(..., description="Max delay in days across delivered orders")
    min_delay: int = Field(..., description="Min delay in days across delivered orders")
    risk_distribution: Dict[str, int] = Field(..., description="Distribution of Delay Prediction categories")
