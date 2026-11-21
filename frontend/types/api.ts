// API response type definitions matching FastAPI Pydantic schemas

// ─── Analytics Overview ──────────────────────────────────
export interface OverviewKPIs {
  total_orders: number;
  total_gross_sales: number;
  total_units_sold: number;
  average_order_value: number;
  total_customers: number;
  total_products: number;
  delivered_orders: number;
  cancelled_orders: number;
  returned_orders: number;
  processing_orders: number;
  shipped_orders: number;
  delivery_rate: number;
  return_rate: number;
  cancellation_rate: number;
  currency: string;
}

// ─── Monthly Sales ───────────────────────────────────────
export interface MonthlySalesItem {
  month: string;
  orders: number;
  quantity_sold: number;
  gross_sales: number;
}

// ─── Category Sales ──────────────────────────────────────
export interface CategorySalesItem {
  category: string;
  orders: number;
  quantity_sold: number;
  gross_sales: number;
  percentage_contribution: number;
}

// ─── Top Products ────────────────────────────────────────
export interface TopProductItem {
  product_id: number;
  product_name: string;
  sport_category: string;
  brand: string;
  unit_price: number;
  orders_count: number;
  quantity_sold: number;
  gross_revenue: number;
}

// ─── Demand / Brand & Product Schemas ─────────────────────
export interface DemandVelocity {
  units_per_day: number;
  units_per_month: number;
  orders_per_day: number;
  orders_per_month: number;
}

export interface BrandDemandItem {
  brand: string;
  sku_count: number;
  zero_demand_sku_count: number;
  zero_demand_pct: number;
  total_orders: number;
  total_units_sold: number;
  total_gross_revenue: number;
  average_catalog_price: number;
  revenue_contribution_pct: number;
  demand_velocity: DemandVelocity;
}

export interface ProductDemandItem {
  product_id: number;
  product_name: string;
  sport_category: string;
  brand: string;
  price: number;
  discount_pct: number;
  rating: number;
  catalog_stock: number;
  reorder_level: number;
  current_stock: number;
  total_orders: number;
  total_units_sold: number;
  total_gross_revenue: number;
  average_selling_price: number;
  first_observed_order_date: string | null;
  last_observed_order_date: string | null;
  units_per_day: number;
  units_per_month: number;
  orders_per_day: number;
  orders_per_month: number;
  is_zero_demand: boolean;
  demand_tier: string;
  revenue_contribution_pct: number;
  cumulative_revenue_pct: number;
  abc_classification: string;
}

export interface ProductDemandListResponse {
  total_count: number;
  returned_count: number;
  offset: number;
  limit: number | null;
  items: ProductDemandItem[];
}

// ─── Payment Methods ─────────────────────────────────────
export interface PaymentMethodSalesItem {
  payment_method: string;
  orders: number;
  gross_sales: number;
  percentage_contribution: number;
}

// ─── Inventory Overview ──────────────────────────────────
export interface StockAvailabilitySummary {
  healthy_stock_skus: number;
  low_stock_skus: number;
  out_of_stock_skus: number;
  healthy_stock_percentage: number;
}

export interface InventoryOverview {
  total_skus: number;
  total_stock_units: number;
  low_stock_sku_count: number;
  out_of_stock_count: number;
  reorder_required_count: number;
  total_reorder_units_needed: number;
  stock_availability: StockAvailabilitySummary;
}

// ─── Shipping Overview ───────────────────────────────────
export interface ShippingOverview {
  total_shipments: number;
  delivered_shipments: number;
  delayed_shipments: number;
  on_time_shipments: number;
  average_delivery_delay: number;
  maximum_delivery_delay: number;
  delivery_performance_percentage: number;
}

// ─── Returns Analytics ───────────────────────────────────
export interface ReturnCategoryBreakdown {
  category: string;
  returned_orders: number;
  return_rate: number;
  returned_sales: number;
}

export interface ReturnProductBreakdown {
  product_id: number;
  product_name: string;
  sport_category: string;
  returned_orders: number;
  returned_sales: number;
}

export interface ReturnsAnalytics {
  returned_orders_count: number;
  return_percentage: number;
  gross_sales_returned: number;
  category_breakdown: ReturnCategoryBreakdown[];
  product_breakdown: ReturnProductBreakdown[];
  data_notice: string;
}

// ─── Inventory Risk ──────────────────────────────────────
export interface InventoryRiskSummary {
  total_skus: number;
  low_stock_skus: number;
  low_stock_percentage: number;
  reorder_required_skus: number;
  reorder_required_percentage: number;
  total_required_replenishment_units: number;
  replenishment_priority_distribution: Record<string, number>;
  stockout_vulnerability_stats: Record<string, number>;
}

// ─── Customer Segments ───────────────────────────────────
export interface CustomerSegmentItem {
  customer_segment: string;
  customer_count: number;
  order_count: number;
  gross_sales: number;
  average_order_amount: number;
}

// ─── Health ──────────────────────────────────────────────
export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
}

// ─── Intelligence Overview ───────────────────────────────
export interface IntelligenceOverview {
  status: string;
  generated_at: string;
  demand_intelligence: Record<string, unknown>;
  inventory_intelligence: Record<string, unknown>;
  machine_learning_governance: Record<string, unknown>;
}
