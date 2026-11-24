import apiClient from './client';
import type {
  OverviewKPIs,
  MonthlySalesItem,
  CategorySalesItem,
  TopProductItem,
  PaymentMethodSalesItem,
  InventoryOverview,
  ShippingOverview,
  ShippingMethodItem,
  ShippingDelayStatsResponse,
  ReturnsAnalytics,
  CustomerSegmentItem,
  HealthResponse,
} from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchHealth(): Promise<HealthResponse> {
  const { data } = await apiClient.get<HealthResponse>(`${API_V1}/health`);
  return data;
}

export async function fetchOverviewKPIs(): Promise<OverviewKPIs> {
  const { data } = await apiClient.get<OverviewKPIs>(`${API_V1}/analytics/overview`);
  return data;
}

export async function fetchMonthlySales(): Promise<MonthlySalesItem[]> {
  const { data } = await apiClient.get<MonthlySalesItem[]>(`${API_V1}/analytics/sales/monthly`);
  return data;
}

export async function fetchCategorySales(): Promise<CategorySalesItem[]> {
  const { data } = await apiClient.get<CategorySalesItem[]>(`${API_V1}/analytics/sales/category`);
  return data;
}

export async function fetchTopProducts(
  limit = 10,
  sortBy: 'revenue' | 'quantity' | 'orders' = 'revenue'
): Promise<TopProductItem[]> {
  const { data } = await apiClient.get<TopProductItem[]>(
    `${API_V1}/analytics/sales/top-products?limit=${limit}&sort_by=${sortBy}`
  );
  return data;
}

export async function fetchPaymentMethods(): Promise<PaymentMethodSalesItem[]> {
  const { data } = await apiClient.get<PaymentMethodSalesItem[]>(`${API_V1}/analytics/sales/payment-methods`);
  return data;
}

export async function fetchInventoryOverview(): Promise<InventoryOverview> {
  const { data } = await apiClient.get<InventoryOverview>(`${API_V1}/analytics/inventory/overview`);
  return data;
}

export async function fetchShippingOverview(): Promise<ShippingOverview> {
  const { data } = await apiClient.get<ShippingOverview>(`${API_V1}/analytics/shipping/overview`);
  return data;
}

export async function fetchShippingMethods(): Promise<ShippingMethodItem[]> {
  const { data } = await apiClient.get<ShippingMethodItem[]>(`${API_V1}/analytics/shipping/methods`);
  return data;
}

export async function fetchShippingDelays(): Promise<ShippingDelayStatsResponse> {
  const { data } = await apiClient.get<ShippingDelayStatsResponse>(`${API_V1}/analytics/shipping/delays`);
  return data;
}

export async function fetchReturnsAnalytics(): Promise<ReturnsAnalytics> {
  const { data } = await apiClient.get<ReturnsAnalytics>(`${API_V1}/analytics/returns`);
  return data;
}

export async function fetchCustomerSegments(): Promise<CustomerSegmentItem[]> {
  const { data } = await apiClient.get<CustomerSegmentItem[]>(`${API_V1}/analytics/customers/segments`);
  return data;
}
