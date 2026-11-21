import apiClient from './client';
import type { BrandDemandItem, ProductDemandListResponse } from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchDemandBrands(): Promise<BrandDemandItem[]> {
  const { data } = await apiClient.get<BrandDemandItem[]>(`${API_V1}/demand/brands`);
  return data;
}

export interface FetchDemandProductsParams {
  limit?: number;
  offset?: number;
  category?: string;
  brand?: string;
  abc_class?: string;
  demand_tier?: string;
}

export async function fetchDemandProducts(
  params?: FetchDemandProductsParams
): Promise<ProductDemandListResponse> {
  const query = new URLSearchParams();
  if (params?.limit) query.append('limit', String(params.limit));
  if (params?.offset !== undefined) query.append('offset', String(params.offset));
  if (params?.category) query.append('category', params.category);
  if (params?.brand) query.append('brand', params.brand);
  if (params?.abc_class) query.append('abc_class', params.abc_class);
  if (params?.demand_tier) query.append('demand_tier', params.demand_tier);

  const queryString = query.toString();
  const url = `${API_V1}/demand/products${queryString ? `?${queryString}` : ''}`;
  const { data } = await apiClient.get<ProductDemandListResponse>(url);
  return data;
}
