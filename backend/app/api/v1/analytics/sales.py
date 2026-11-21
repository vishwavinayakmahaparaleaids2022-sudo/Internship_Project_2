from typing import List, Literal
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.schemas.analytics.sales import (
    MonthlySalesItem,
    CategorySalesItem,
    TopProductItem,
    PaymentMethodSalesItem,
)
from backend.app.services.analytics.sales_service import (
    get_monthly_sales,
    get_category_sales,
    get_top_products,
    get_payment_method_sales,
)

router = APIRouter(prefix="/analytics/sales", tags=["Analytics - Sales"])


@router.get("/monthly", response_model=List[MonthlySalesItem])
def get_sales_monthly(db: Session = Depends(get_db)) -> List[MonthlySalesItem]:
    """
    Returns monthly orders, units sold, and gross revenue (Jan-Aug 2026).
    """
    return get_monthly_sales(db)


@router.get("/category", response_model=List[CategorySalesItem])
def get_sales_by_category(db: Session = Depends(get_db)) -> List[CategorySalesItem]:
    """
    Returns revenue, order volume, and percentage contribution grouped by sport category.
    """
    return get_category_sales(db)


@router.get("/top-products", response_model=List[TopProductItem])
def get_sales_top_products(
    limit: int = Query(10, ge=1, le=100, description="Number of products to return (1-100)"),
    sort_by: Literal["revenue", "quantity", "orders"] = Query(
        "revenue", description="Metric to sort by: 'revenue', 'quantity', or 'orders'"
    ),
    db: Session = Depends(get_db),
) -> List[TopProductItem]:
    """
    Returns top-ranked products sorted by revenue, quantity sold, or order count.
    """
    return get_top_products(db, limit=limit, sort_by=sort_by)


@router.get("/payment-methods", response_model=List[PaymentMethodSalesItem])
def get_sales_by_payment_method(db: Session = Depends(get_db)) -> List[PaymentMethodSalesItem]:
    """
    Returns order distribution and gross revenue across payment channels.
    """
    return get_payment_method_sales(db)
