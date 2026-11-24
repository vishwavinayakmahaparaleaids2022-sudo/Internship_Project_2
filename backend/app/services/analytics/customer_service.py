"""
Customer Analytics & Intelligence Service.
Computes segment distribution, city rankings, demographic profile cohorts,
deterministic Pareto spend tiers, recency cohorts, and server-side paginated customer explorer.
Observation anchor date is fixed at 2026-08-31 (243-day sales window).
"""
import datetime
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy import asc, cast, desc, func, or_, String
from sqlalchemy.orm import Query as OrmQuery, Session

from backend.app.models.customer import Customer
from backend.app.models.order import Order
from backend.app.models.product import Product
from backend.app.models.shipping import Shipping
from backend.app.schemas.analytics.customers import (
    CustomerCityItem,
    CustomerDetailProduct,
    CustomerDetailResponse,
    CustomerDetailShipping,
    CustomerListItem,
    CustomerListResponse,
    CustomerOverviewResponse,
    CustomerProfileItem,
    CustomerRecencyCohortItem,
    CustomerRecencyResponse,
    CustomerSegmentItem,
    CustomerSportAffinityItem,
    CustomerValueTierItem,
    CustomerValueTiersResponse,
)

# Reference anchor date for 243-day observation window (strictly immutable)
REFERENCE_DATE = datetime.date(2026, 8, 31)

# Approved deterministic monetary tier thresholds (from Phase 4.4.1 Audit)
VIP_THRESHOLD = 32762.0
CORE_THRESHOLD = 8589.0


# =============================================================================
# Pure Calculation Helpers (Zero Side-Effects)
# =============================================================================

def _get_value_tier(amount: float) -> str:
    """Classifies a gross order spend into one of 3 empirical value tiers."""
    if amount >= VIP_THRESHOLD:
        return "VIP / High Value"
    elif amount >= CORE_THRESHOLD:
        return "Mid-Tier Shopper"
    return "Core / Budget Shopper"


def _get_recency_cohort(order_date: datetime.date) -> Tuple[str, int]:
    """Calculates elapsed days relative to 2026-08-31 anchor and assigns bimonthly cohort."""
    diff_days = max(0, (REFERENCE_DATE - order_date).days)
    if diff_days <= 60:
        return "Active (0-60d)", diff_days
    elif diff_days <= 120:
        return "Moderate (61-120d)", diff_days
    elif diff_days <= 180:
        return "Cooling Off (121-180d)", diff_days
    return "Dormant (181-243d)", diff_days


# =============================================================================
# Reusable Database Query Builders
# =============================================================================

def _query_customer_group_aggregates(db: Session, group_column: Any) -> OrmQuery:
    """
    Builds standard customer group aggregation query:
    joins Customer with Order and groups by the specified dimension column.
    """
    return (
        db.query(
            group_column,
            func.count(Customer.customer_id).label("customer_count"),
            func.count(Order.order_id).label("order_count"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("gross_sales"),
            func.coalesce(func.avg(Order.order_amount), 0.0).label("avg_order_amount"),
        )
        .join(Order, Customer.customer_id == Order.customer_id, isouter=True)
        .group_by(group_column)
    )


def _apply_text_filter(query: OrmQuery, column: Any, value: Optional[str], all_sentinel: str) -> OrmQuery:
    """Applies case-insensitive exact/pattern filter when value is provided and not the 'all' sentinel."""
    if value and value.strip() and value.strip().lower() != all_sentinel.lower():
        return query.filter(column.ilike(value.strip()))
    return query


def _apply_value_tier_filter(query: OrmQuery, value_tier: Optional[str]) -> OrmQuery:
    """Filters base customer query by empirical spend tier thresholds."""
    if not value_tier or not value_tier.strip() or value_tier.strip().lower() == "all tiers":
        return query

    tier = value_tier.strip().lower()
    if "vip" in tier:
        return query.filter(Order.order_amount >= VIP_THRESHOLD)
    elif "mid" in tier:
        return query.filter(Order.order_amount >= CORE_THRESHOLD, Order.order_amount < VIP_THRESHOLD)
    elif "core" in tier:
        return query.filter(Order.order_amount < CORE_THRESHOLD)
    return query


def _apply_customer_search(query: OrmQuery, search: Optional[str]) -> OrmQuery:
    """Filters query across customer_id, customer_name, and location."""
    if not search or not search.strip():
        return query

    term = search.strip()
    return query.filter(
        or_(
            cast(Customer.customer_id, String) == term,
            Customer.customer_name.ilike(f"%{term}%"),
            Customer.location.ilike(f"%{term}%"),
        )
    )


# =============================================================================
# Customer Analytics Service Functions
# =============================================================================

def get_customer_segments(db: Session) -> List[CustomerSegmentItem]:
    """
    Calculates customer count, order volume, gross sales, and average order value
    broken down by customer segment ('Regular', 'New', 'Occasional', 'Premium').
    """
    results = (
        _query_customer_group_aggregates(db, Customer.customer_segment)
        .order_by(desc("gross_sales"))
        .all()
    )

    return [
        CustomerSegmentItem(
            customer_segment=str(r[0]),
            customer_count=int(r.customer_count),
            order_count=int(r.order_count),
            gross_sales=float(r.gross_sales),
            average_order_amount=round(float(r.avg_order_amount), 2),
        )
        for r in results
    ]


def get_customer_cities(db: Session) -> List[CustomerCityItem]:
    """Aggregates customer registrations and revenue across Indian metropolitan cities."""
    results = (
        _query_customer_group_aggregates(db, Customer.location)
        .order_by(desc("gross_sales"))
        .all()
    )

    return [
        CustomerCityItem(
            city=str(r[0]),
            customer_count=int(r.customer_count),
            orders=int(r.order_count),
            gross_sales=float(r.gross_sales),
            average_order_value=round(float(r.avg_order_amount), 2),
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
        _query_customer_group_aggregates(db, Customer.customer_profile)
        .order_by(desc("customer_count"))
        .all()
    )

    items = []
    for r in results:
        count = int(r.customer_count)
        pct = round((count / total_customers * 100.0), 2) if total_customers > 0 else 0.0
        items.append(
            CustomerProfileItem(
                customer_profile=str(r[0]),
                customer_count=count,
                percentage=pct,
                gross_sales=float(r.gross_sales),
                average_order_amount=round(float(r.avg_order_amount), 2),
            )
        )
    return items


def get_customer_overview(db: Session) -> CustomerOverviewResponse:
    """Returns high-level aggregate KPI metrics across all 750 Decathlon customers."""
    agg = (
        db.query(
            func.count(Customer.customer_id).label("total_cust"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("total_spend"),
            func.coalesce(func.avg(Order.order_amount), 0.0).label("avg_spend"),
            func.coalesce(func.max(Order.order_amount), 0.0).label("max_spend"),
            func.coalesce(func.avg(Order.quantity), 0.0).label("avg_quantity"),
        )
        .join(Order, Customer.customer_id == Order.customer_id, isouter=True)
        .first()
    )

    total_customers = int(agg.total_cust) if agg and agg.total_cust else 0
    total_spend = float(agg.total_spend) if agg and agg.total_spend else 0.0
    avg_spend = round(float(agg.avg_spend), 2) if agg and agg.avg_spend else 0.0
    max_spend = float(agg.max_spend) if agg and agg.max_spend else 0.0
    avg_quantity = round(float(agg.avg_quantity), 2) if agg and agg.avg_quantity else 0.0

    # Top metropolitan city by customer registrations
    top_city_row = (
        db.query(
            Customer.location,
            func.count(Customer.customer_id).label("cnt"),
            func.coalesce(func.sum(Order.order_amount), 0.0).label("rev"),
        )
        .join(Order, Customer.customer_id == Order.customer_id, isouter=True)
        .group_by(Customer.location)
        .order_by(desc("cnt"), desc("rev"))
        .first()
    )
    top_city = str(top_city_row[0]) if top_city_row else "Bengaluru"
    top_city_cust_cnt = int(top_city_row[1]) if top_city_row else 0
    top_city_rev = float(top_city_row[2]) if top_city_row else 0.0

    # Dominant customer profile cohort
    top_profile_row = (
        db.query(Customer.customer_profile, func.count(Customer.customer_id).label("cnt"))
        .group_by(Customer.customer_profile)
        .order_by(desc("cnt"))
        .first()
    )
    dominant_profile = str(top_profile_row[0]) if top_profile_row else "Mature"
    dominant_profile_pct = (
        round((int(top_profile_row[1]) / total_customers * 100.0), 1)
        if (top_profile_row and total_customers > 0)
        else 0.0
    )

    return CustomerOverviewResponse(
        total_customers=total_customers,
        total_spend=round(total_spend, 2),
        average_spend=avg_spend,
        max_spend=round(max_spend, 2),
        average_basket_quantity=avg_quantity,
        top_city=top_city,
        top_city_customer_count=top_city_cust_cnt,
        top_city_revenue=round(top_city_rev, 2),
        dominant_profile=dominant_profile,
        dominant_profile_percentage=dominant_profile_pct,
    )


def get_customer_value_tiers(db: Session) -> CustomerValueTiersResponse:
    """
    Returns empirical spend stratification across the approved 3 Pareto tiers:
    - VIP / High Value (Top 20%): spend >= ₹32,762.00
    - Mid-Tier Shopper (Next 50%): ₹8,589.00 <= spend < ₹32,762.00
    - Core / Budget Shopper (Bottom 30%): spend < ₹8,589.00
    """
    orders = db.query(Order.order_amount).all()
    total_customers = len(orders)
    total_revenue = sum(float(o[0]) for o in orders)

    vip_amts = [float(o[0]) for o in orders if float(o[0]) >= VIP_THRESHOLD]
    mid_amts = [float(o[0]) for o in orders if CORE_THRESHOLD <= float(o[0]) < VIP_THRESHOLD]
    core_amts = [float(o[0]) for o in orders if float(o[0]) < CORE_THRESHOLD]

    def _build_tier(tier_id: str, label: str, desc_text: str, amts: List[float]) -> CustomerValueTierItem:
        cnt = len(amts)
        tot_rev = sum(amts)
        min_s = min(amts) if amts else 0.0
        max_s = max(amts) if amts else 0.0
        avg_s = round(tot_rev / cnt, 2) if cnt > 0 else 0.0
        c_pct = round(cnt / total_customers * 100.0, 2) if total_customers > 0 else 0.0
        r_pct = round(tot_rev / total_revenue * 100.0, 2) if total_revenue > 0 else 0.0

        return CustomerValueTierItem(
            tier_id=tier_id,
            tier_label=label,
            min_spend=round(min_s, 2),
            max_spend=round(max_s, 2),
            threshold_description=desc_text,
            customer_count=cnt,
            customer_percentage=c_pct,
            total_revenue=round(tot_rev, 2),
            revenue_percentage=r_pct,
            average_spend=avg_s,
        )

    tiers = [
        _build_tier("vip", "VIP / High Value (Top 20%)", "Spend ≥ ₹32,762 (Top ~20% of customer base)", vip_amts),
        _build_tier("mid", "Mid-Tier Shopper (Next 50%)", "₹8,589 ≤ Spend < ₹32,762 (Middle ~50% core active)", mid_amts),
        _build_tier("core", "Core / Budget Shopper (Bottom 30%)", "Spend < ₹8,589 (Bottom ~30% value shoppers)", core_amts),
    ]

    return CustomerValueTiersResponse(
        total_customers=total_customers,
        total_revenue=round(total_revenue, 2),
        tiers=tiers,
    )


def get_customer_recency(db: Session) -> CustomerRecencyResponse:
    """Returns bimonthly recency cohorts relative to fixed anchor date August 31, 2026."""
    rows = db.query(Order.order_date, Order.order_amount).all()
    total_customers = len(rows)

    active_amts, active_days = [], []
    mod_amts, mod_days = [], []
    cool_amts, cool_days = [], []
    dorm_amts, dorm_days = [], []

    for d, amt in rows:
        val = float(amt)
        diff = max(0, (REFERENCE_DATE - d).days)
        if diff <= 60:
            active_amts.append(val)
            active_days.append(diff)
        elif diff <= 120:
            mod_amts.append(val)
            mod_days.append(diff)
        elif diff <= 180:
            cool_amts.append(val)
            cool_days.append(diff)
        else:
            dorm_amts.append(val)
            dorm_days.append(diff)

    def _build_cohort(
        c_id: str, label: str, days_range: str, amts: List[float], days_list: List[int]
    ) -> CustomerRecencyCohortItem:
        cnt = len(amts)
        tot_rev = sum(amts)
        avg_s = round(tot_rev / cnt, 2) if cnt > 0 else 0.0
        c_pct = round(cnt / total_customers * 100.0, 2) if total_customers > 0 else 0.0
        min_d = min(days_list) if days_list else 0
        max_d = max(days_list) if days_list else 0

        return CustomerRecencyCohortItem(
            cohort_id=c_id,
            cohort_label=label,
            days_range=days_range,
            min_days=min_d,
            max_days=max_d,
            customer_count=cnt,
            customer_percentage=c_pct,
            total_revenue=round(tot_rev, 2),
            average_spend=avg_s,
        )

    cohorts = [
        _build_cohort("active", "Active (0-60d)", "0–60 days (July – August 2026)", active_amts, active_days),
        _build_cohort("moderate", "Moderate (61-120d)", "61–120 days (May – June 2026)", mod_amts, mod_days),
        _build_cohort("cooling_off", "Cooling Off (121-180d)", "121–180 days (March – April 2026)", cool_amts, cool_days),
        _build_cohort("dormant", "Dormant (181-243d)", "181–243 days (Jan – Feb 2026)", dorm_amts, dorm_days),
    ]

    return CustomerRecencyResponse(
        reference_date="2026-08-31",
        total_customers=total_customers,
        cohorts=cohorts,
    )


def get_customer_sport_affinities(db: Session) -> List[CustomerSportAffinityItem]:
    """Ranks top sport category preferences by customer order volume and gross revenue."""
    total_customers = db.query(func.count(Customer.customer_id)).scalar() or 0

    results = (
        db.query(
            Product.sport_category,
            func.count(Order.order_id).label("cust_orders"),
            func.sum(Order.quantity).label("total_units"),
            func.sum(Order.order_amount).label("total_rev"),
            func.avg(Order.order_amount).label("aov"),
        )
        .join(Order, Product.product_id == Order.product_id)
        .group_by(Product.sport_category)
        .order_by(desc("cust_orders"), desc("total_rev"))
        .all()
    )

    items = []
    for r in results:
        cnt = int(r.cust_orders)
        pct = round((cnt / total_customers * 100.0), 2) if total_customers > 0 else 0.0
        items.append(
            CustomerSportAffinityItem(
                sport_category=str(r.sport_category),
                customer_count=cnt,
                total_units=int(r.total_units),
                total_revenue=round(float(r.total_rev), 2),
                average_order_value=round(float(r.aov), 2),
                customer_share_pct=pct,
            )
        )
    return items


def get_customer_list(
    db: Session,
    page: int = 1,
    page_size: int = 20,
    search: Optional[str] = None,
    city: Optional[str] = None,
    segment: Optional[str] = None,
    profile: Optional[str] = None,
    value_tier: Optional[str] = None,
    category: Optional[str] = None,
    sort_by: str = "spend",
    sort_dir: str = "desc",
) -> CustomerListResponse:
    """Server-side paginated, filterable, sortable customer explorer."""
    base_query = (
        db.query(Customer, Order, Product)
        .join(Order, Customer.customer_id == Order.customer_id)
        .join(Product, Order.product_id == Product.product_id)
    )

    # Apply search and composable filters through clean helper builders
    filtered_query = _apply_customer_search(base_query, search)
    filtered_query = _apply_text_filter(filtered_query, Customer.location, city, "all cities")
    filtered_query = _apply_text_filter(filtered_query, Customer.customer_segment, segment, "all segments")
    filtered_query = _apply_text_filter(filtered_query, Customer.customer_profile, profile, "all profiles")
    filtered_query = _apply_text_filter(filtered_query, Product.sport_category, category, "all categories")
    filtered_query = _apply_value_tier_filter(filtered_query, value_tier)

    # Exact matching records count before pagination
    total_count = filtered_query.count()

    # Whitelisted sorting mapping
    sort_column_map = {
        "spend": Order.order_amount,
        "quantity": Order.quantity,
        "order_date": Order.order_date,
        "recency": Order.order_date,
        "customer_id": Customer.customer_id,
    }
    sort_col = sort_column_map.get(sort_by.lower(), Order.order_amount)

    order_expr = asc(sort_col) if sort_dir.lower() == "asc" else desc(sort_col)
    sorted_query = filtered_query.order_by(order_expr, asc(Customer.customer_id))

    # Pagination bounds
    total_pages = max(1, (total_count + page_size - 1) // page_size)
    safe_page = max(1, min(page, total_pages)) if total_count > 0 else 1
    offset = (safe_page - 1) * page_size

    rows = sorted_query.offset(offset).limit(page_size).all()

    items: List[CustomerListItem] = []
    for c_obj, o_obj, p_obj in rows:
        cohort_label, diff_days = _get_recency_cohort(o_obj.order_date)
        v_tier_label = _get_value_tier(float(o_obj.order_amount))

        items.append(
            CustomerListItem(
                customer_id=c_obj.customer_id,
                customer_name=c_obj.customer_name,
                city=c_obj.location,
                customer_segment=c_obj.customer_segment,
                customer_profile=c_obj.customer_profile,
                registration_date=str(c_obj.registration_date),
                order_id=o_obj.order_id,
                order_date=str(o_obj.order_date),
                order_amount=float(o_obj.order_amount),
                quantity=int(o_obj.quantity),
                payment_method=o_obj.payment_method,
                order_status=o_obj.order_status,
                days_since_order=diff_days,
                value_tier=v_tier_label,
                recency_cohort=cohort_label,
                product_id=p_obj.product_id,
                product_name=p_obj.product_name,
                sport_category=p_obj.sport_category,
                brand=p_obj.brand,
            )
        )

    return CustomerListResponse(
        total_count=total_count,
        returned_count=len(items),
        page=safe_page,
        page_size=page_size,
        total_pages=total_pages,
        items=items,
    )


def get_customer_detail(db: Session, customer_id: int) -> Optional[CustomerDetailResponse]:
    """Returns complete 360-degree customer detail joining Customer, Order, Product, and Shipping."""
    row = (
        db.query(Customer, Order, Product, Shipping)
        .join(Order, Customer.customer_id == Order.customer_id)
        .join(Product, Order.product_id == Product.product_id)
        .outerjoin(Shipping, Order.order_id == Shipping.order_id)
        .filter(Customer.customer_id == customer_id)
        .first()
    )

    if not row:
        return None

    c_obj, o_obj, p_obj, s_obj = row
    cohort_label, diff_days = _get_recency_cohort(o_obj.order_date)
    v_tier_label = _get_value_tier(float(o_obj.order_amount))

    shipping_info = None
    if s_obj:
        shipping_info = CustomerDetailShipping(
            shipping_method=s_obj.shipping_method,
            shipping_cost=float(s_obj.shipping_cost),
            delivery_location=s_obj.delivery_location,
            expected_delivery_date=str(s_obj.expected_delivery_date),
            actual_delivery_date=str(s_obj.actual_delivery_date),
            delivery_delay_days=int(s_obj.delivery_delay_days),
            delay_prediction=s_obj.delay_prediction,
        )

    product_info = CustomerDetailProduct(
        product_id=p_obj.product_id,
        product_name=p_obj.product_name,
        sport_category=p_obj.sport_category,
        brand=p_obj.brand,
        catalog_price=float(p_obj.price),
        discount_pct=float(p_obj.discount_pct),
        rating=float(p_obj.rating),
    )

    return CustomerDetailResponse(
        customer_id=c_obj.customer_id,
        customer_name=c_obj.customer_name,
        city=c_obj.location,
        customer_segment=c_obj.customer_segment,
        customer_profile=c_obj.customer_profile,
        registration_date=str(c_obj.registration_date),
        order_id=o_obj.order_id,
        order_date=str(o_obj.order_date),
        order_amount=float(o_obj.order_amount),
        quantity=int(o_obj.quantity),
        payment_method=o_obj.payment_method,
        order_status=o_obj.order_status,
        days_since_order=diff_days,
        value_tier=v_tier_label,
        recency_cohort=cohort_label,
        product=product_info,
        shipping=shipping_info,
    )
