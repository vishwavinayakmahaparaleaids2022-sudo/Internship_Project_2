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
  is_low_stock: boolean;
  stock_gap: number;
  required_replenishment_units: number;
  stockout_vulnerability_index: number;
  days_of_inventory_supply: number | null;
  doi_status: string;
  replenishment_priority: string;
}

export interface ProductDemandListResponse {
  total_count: number;
  returned_count: number;
  offset: number;
  limit: number | null;
  page?: number | null;
  page_size?: number | null;
  total_pages?: number | null;
  items: ProductDemandItem[];
}

export interface ProductDemandQueryParams {
  limit?: number;
  offset?: number;
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  brand?: string;
  demandTier?: string;
  abcClass?: string;
  priority?: string;
  isLowStock?: boolean;
  reorderRequired?: boolean;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

// ─── ABC Analysis ────────────────────────────────────────
export interface ABCClassItem {
  class: string;
  sku_count: number;
  sku_percentage: number;
  total_revenue: number;
  revenue_percentage: number;
  total_units_sold: number;
  target_threshold_description: string;
}

export interface ABCAnalysisResponse {
  total_skus: number;
  total_revenue: number;
  classes: {
    A: ABCClassItem;
    B: ABCClassItem;
    C: ABCClassItem;
  };
}

// ─── Zero Demand ─────────────────────────────────────────
export interface ZeroDemandResponse {
  zero_demand_sku_count: number;
  zero_demand_percentage: number;
  total_inventory_units_held: number;
  total_retail_inventory_value_exposure: number;
  valuation_type: string;
  category_breakdown: Record<string, number>;
  brand_breakdown: Record<string, number>;
}

// ─── ML Demand Model ─────────────────────────────────────
export interface MLDemandModelEvaluation {
  governance_status: string;
  selected_model_metrics: {
    accuracy: number;
    balanced_accuracy: number;
    macro_f1: number;
    cv_accuracy_std: number;
    cv_macro_f1_std: number;
    confusion_matrix: number[][];
    per_class_metrics: Record<string, { precision: number; recall: number; f1_score: number; support: number }>;
  };
  majority_baseline_comparison: {
    accuracy: number;
    balanced_accuracy: number;
    macro_f1: number;
    cv_accuracy_std: number;
    cv_macro_f1_std: number;
    per_class_metrics: Record<string, { precision: number; recall: number; f1_score: number; support: number }>;
  };
  candidate_comparison: Array<{
    model_name: string;
    cv_accuracy_mean: number;
    cv_accuracy_std: number;
    cv_balanced_accuracy: number;
    cv_macro_f1_mean: number;
    cv_macro_f1_std: number;
  }>;
}

export interface DemandTierPredictionRequest {
  sport_category: string;
  brand: string;
  price: number;
  discount_pct: number;
  rating: number;
}

export interface DemandTierPredictionResponse {
  status: string;
  source: string;
  is_experimental: boolean;
  warning: string;
  model_name: string;
  model_version: string;
  predicted_tier: string;
  predicted_tier_id: number;
  confidence: number;
  tier_probabilities: Record<string, number>;
  features_used: Record<string, unknown>;
  generated_at: string;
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
  immediate_stock_gap: number;
  out_of_stock_count: number;
  reorder_required_count: number;
  total_reorder_units_needed: number;
  stock_availability: StockAvailabilitySummary;
}

export interface CategoryInventoryItem {
  category: string;
  total_skus: number;
  total_stock: number;
  total_retail_value?: number;
  low_stock_skus: number;
  reorder_units_needed: number;
  average_stock_per_sku: number;
  stock_percentage?: number;
  retail_value_percentage?: number;
}

export interface BrandInventoryItem {
  brand: string;
  total_skus: number;
  total_stock: number;
  total_retail_value: number;
  low_stock_skus: number;
  reorder_units_needed: number;
  average_stock_per_sku: number;
  stock_percentage: number;
  retail_value_percentage: number;
}

export interface ValuationPriorityItem {
  priority: string;
  priority_label: string;
  sku_count: number;
  stock_units: number;
  stock_percentage: number;
  retail_value: number;
  retail_value_percentage: number;
}

export interface ValuationAbcItem {
  abc_tier: string;
  sku_count: number;
  stock_units: number;
  stock_percentage: number;
  retail_value: number;
  retail_value_percentage: number;
  sales_revenue: number;
  sales_percentage: number;
}

export interface InventoryValuationResponse {
  total_catalog_stock: number;
  total_retail_inventory_value: number;
  valuation_type: string;
  disclaimer: string;
  by_scm_priority: ValuationPriorityItem[];
  by_abc_tier: ValuationAbcItem[];
}

export interface SkuInventoryDetailResponse {
  product_id: number;
  product_name: string;
  sport_category: string;
  brand: string;
  price: number;
  discount_pct: number;
  rating: number;
  current_stock: number;
  reorder_level: number;
  stock_gap: number;
  required_replenishment_units: number;
  is_low_stock: boolean;
  stockout_vulnerability_index: number;
  days_of_inventory_supply: number | null;
  doi_status: string;
  replenishment_priority: string;
  demand_tier: string;
  abc_classification: string;
  total_units_sold: number;
  total_gross_revenue: number;
  units_per_day: number;
  retail_inventory_value: number;
  status_reason: string;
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

export interface ShippingMethodItem {
  shipping_method: string;
  shipment_count: number;
  average_shipping_cost: number;
  average_delay: number;
  on_time_count: number;
  delayed_count: number;
}

export interface DelayDistributionItem {
  delay_days: number;
  count: number;
  percentage: number;
}

export interface ShippingDelayStatsResponse {
  delay_distribution: DelayDistributionItem[];
  average_delay: number;
  median_delay: number;
  max_delay: number;
  min_delay: number;
  risk_distribution: Record<string, number>;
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

export interface InventoryRiskItem {
  product_id: number;
  product_name: string;
  sport_category: string;
  brand: string;
  price: number;
  current_stock: number;
  reorder_level: number;
  is_low_stock: boolean;
  stock_gap: number;
  required_replenishment_units: number;
  stockout_vulnerability_index: number;
  days_of_inventory_supply: number | null;
  doi_status: string;
  replenishment_priority: string;
  demand_tier: string;
  abc_classification: string;
  total_units_sold: number;
  units_per_day: number;
}

export interface InventoryRiskListResponse {
  total_count: number;
  returned_count: number;
  offset: number;
  limit: number | null;
  items: InventoryRiskItem[];
}

// ─── Customer Segments ───────────────────────────────────
export interface CustomerSegmentItem {
  customer_segment: string;
  customer_count: number;
  order_count: number;
  gross_sales: number;
  average_order_amount: number;
}

// ─── Customer Intelligence ────────────────────────────────
export interface CustomerCityItem {
  city: string;
  customer_count: number;
  orders: number;
  gross_sales: number;
  average_order_value: number;
}

export interface CustomerProfileItem {
  customer_profile: string;
  customer_count: number;
  percentage: number;
  gross_sales: number;
  average_order_amount: number;
}

export interface CustomerOverviewResponse {
  total_customers: number;
  total_spend: number;
  average_spend: number;
  max_spend: number;
  average_basket_quantity: number;
  top_city: string;
  top_city_customer_count: number;
  top_city_revenue: number;
  dominant_profile: string;
  dominant_profile_percentage: number;
}

export interface CustomerValueTierItem {
  tier_id: string;
  tier_label: string;
  min_spend: number;
  max_spend: number;
  threshold_description: string;
  customer_count: number;
  customer_percentage: number;
  total_revenue: number;
  revenue_percentage: number;
  average_spend: number;
}

export interface CustomerValueTiersResponse {
  total_customers: number;
  total_revenue: number;
  tiers: CustomerValueTierItem[];
}

export interface CustomerRecencyCohortItem {
  cohort_id: string;
  cohort_label: string;
  days_range: string;
  min_days: number;
  max_days: number;
  customer_count: number;
  customer_percentage: number;
  total_revenue: number;
  average_spend: number;
}

export interface CustomerRecencyResponse {
  reference_date: string;
  total_customers: number;
  cohorts: CustomerRecencyCohortItem[];
}

export interface CustomerSportAffinityItem {
  sport_category: string;
  customer_count: number;
  total_units: number;
  total_revenue: number;
  average_order_value: number;
  customer_share_pct: number;
}

export interface CustomerListItem {
  customer_id: number;
  customer_name: string;
  city: string;
  customer_segment: string;
  customer_profile: string;
  registration_date: string;
  order_id: number;
  order_date: string;
  order_amount: number;
  quantity: number;
  payment_method: string;
  order_status: string;
  days_since_order: number;
  value_tier: string;
  recency_cohort: string;
  product_id: number;
  product_name: string;
  sport_category: string;
  brand: string;
}

export interface CustomerListResponse {
  total_count: number;
  returned_count: number;
  page: number;
  page_size: number;
  total_pages: number;
  items: CustomerListItem[];
}

export interface CustomerDetailProduct {
  product_id: number;
  product_name: string;
  sport_category: string;
  brand: string;
  catalog_price: number;
  discount_pct: number;
  rating: number;
}

export interface CustomerDetailShipping {
  shipping_method: string;
  shipping_cost: number;
  delivery_location: string;
  expected_delivery_date: string;
  actual_delivery_date: string;
  delivery_delay_days: number;
  delay_prediction: string;
}

export interface CustomerDetailResponse {
  customer_id: number;
  customer_name: string;
  city: string;
  customer_segment: string;
  customer_profile: string;
  registration_date: string;
  order_id: number;
  order_date: string;
  order_amount: number;
  quantity: number;
  payment_method: string;
  order_status: string;
  days_since_order: number;
  value_tier: string;
  recency_cohort: string;
  product: CustomerDetailProduct;
  shipping?: CustomerDetailShipping | null;
}

// ─── Health ──────────────────────────────────────────────
export interface HealthResponse {
  status: string;
  app_name: string;
  version: string;
}

// ─── Intelligence Overview & Predictions ────────────────
export interface IntelligenceOverview {
  status: string;
  generated_at: string;
  demand_intelligence: Record<string, unknown>;
  inventory_intelligence: Record<string, unknown>;
  machine_learning_governance: Record<string, unknown>;
}

export interface ComponentStatus {
  status: string;
  component_type: string;
  description: string;
  is_experimental: boolean;
  governance_warning?: string | null;
  details: Record<string, unknown>;
}

export interface IntelligenceStatusResponse {
  system_status: string;
  generated_at: string;
  deterministic_engines: Record<string, ComponentStatus>;
  experimental_models: Record<string, ComponentStatus>;
}

export interface ShippingDelayPredictionRequest {
  shipping_method: string;
  delivery_location: string;
  sport_category: string;
  brand: string;
  customer_profile: string;
  customer_segment: string;
  shipping_cost: number;
  order_amount: number;
  quantity: number;
  unit_price: number;
  discount_pct?: number;
  planned_lead_time_days: number;
  order_month: number;
  order_day_of_week: number;
  decision_threshold?: number;
}

export interface ShippingDelayPredictionResponse {
  status: string;
  source: string;
  is_experimental: boolean;
  warning: string;
  model_name: string;
  model_version: string;
  is_delayed: boolean;
  delay_probability: number;
  on_time_probability: number;
  risk_level: string;
  operational_recommendation: string;
  decision_threshold: number;
  features_used: Record<string, unknown>;
  generated_at: string;
}
