import apiClient from './client';
import type {
  InventoryOverview,
  InventoryRiskSummary,
  CategoryInventoryItem,
  BrandInventoryItem,
  InventoryValuationResponse,
  SkuInventoryDetailResponse,
  InventoryRiskListResponse,
} from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchInventoryOverview(): Promise<InventoryOverview> {
  const { data } = await apiClient.get<InventoryOverview>(`${API_V1}/analytics/inventory/overview`);
  return data;
}

export async function fetchInventoryRiskOverview(): Promise<InventoryRiskSummary> {
  const { data } = await apiClient.get<InventoryRiskSummary>(`${API_V1}/inventory/risk/overview`);
  return data;
}

export async function fetchCategoryInventory(): Promise<CategoryInventoryItem[]> {
  const { data } = await apiClient.get<CategoryInventoryItem[]>(`${API_V1}/analytics/inventory/category`);
  return data;
}

export async function fetchBrandInventory(): Promise<BrandInventoryItem[]> {
  const { data } = await apiClient.get<BrandInventoryItem[]>(`${API_V1}/analytics/inventory/brands`);
  return data;
}

export async function fetchInventoryValuation(): Promise<InventoryValuationResponse> {
  const { data } = await apiClient.get<InventoryValuationResponse>(`${API_V1}/analytics/inventory/valuation`);
  return data;
}

export async function fetchSkuInventoryDetail(productId: number): Promise<SkuInventoryDetailResponse> {
  const { data } = await apiClient.get<SkuInventoryDetailResponse>(
    `${API_V1}/analytics/inventory/sku/${productId}`
  );
  return data;
}

export async function fetchReplenishmentQueue(params?: {
  limit?: number;
  offset?: number;
  category?: string;
  brand?: string;
}): Promise<InventoryRiskListResponse> {
  const query = new URLSearchParams();
  if (params?.limit !== undefined) query.append('limit', String(params.limit));
  if (params?.offset !== undefined) query.append('offset', String(params.offset));
  if (params?.category) query.append('category', params.category);
  if (params?.brand) query.append('brand', params.brand);

  const queryString = query.toString();
  const url = `${API_V1}/inventory/replenishment${queryString ? `?${queryString}` : ''}`;
  const { data } = await apiClient.get<InventoryRiskListResponse>(url);
  return data;
}

