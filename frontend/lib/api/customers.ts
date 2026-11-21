import apiClient from './client';
import type {
  CustomerOverviewResponse,
  CustomerValueTiersResponse,
  CustomerRecencyResponse,
  CustomerSportAffinityItem,
  CustomerSegmentItem,
  CustomerCityItem,
  CustomerProfileItem,
  CustomerListResponse,
  CustomerDetailResponse,
} from '@/types/api';

const API_V1 = '/api/v1';

export interface CustomerListQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  city?: string;
  segment?: string;
  profile?: string;
  value_tier?: string;
  category?: string;
  sort_by?: 'spend' | 'quantity' | 'order_date' | 'recency' | 'customer_id';
  sort_dir?: 'asc' | 'desc';
}

export async function fetchCustomerOverview(): Promise<CustomerOverviewResponse> {
  const { data } = await apiClient.get<CustomerOverviewResponse>(`${API_V1}/analytics/customers/overview`);
  return data;
}

export async function fetchCustomerValueTiers(): Promise<CustomerValueTiersResponse> {
  const { data } = await apiClient.get<CustomerValueTiersResponse>(`${API_V1}/analytics/customers/value-tiers`);
  return data;
}

export async function fetchCustomerRecency(): Promise<CustomerRecencyResponse> {
  const { data } = await apiClient.get<CustomerRecencyResponse>(`${API_V1}/analytics/customers/recency`);
  return data;
}

export async function fetchCustomerSportAffinities(): Promise<CustomerSportAffinityItem[]> {
  const { data } = await apiClient.get<CustomerSportAffinityItem[]>(`${API_V1}/analytics/customers/sport-affinities`);
  return data;
}

export async function fetchCustomerSegments(): Promise<CustomerSegmentItem[]> {
  const { data } = await apiClient.get<CustomerSegmentItem[]>(`${API_V1}/analytics/customers/segments`);
  return data;
}

export async function fetchCustomerCities(): Promise<CustomerCityItem[]> {
  const { data } = await apiClient.get<CustomerCityItem[]>(`${API_V1}/analytics/customers/cities`);
  return data;
}

export async function fetchCustomerProfiles(): Promise<CustomerProfileItem[]> {
  const { data } = await apiClient.get<CustomerProfileItem[]>(`${API_V1}/analytics/customers/profiles`);
  return data;
}

export async function fetchCustomerList(params: CustomerListQueryParams = {}): Promise<CustomerListResponse> {
  const searchParams = new URLSearchParams();

  if (params.page !== undefined) searchParams.set('page', String(params.page));
  if (params.page_size !== undefined) searchParams.set('page_size', String(params.page_size));
  if (params.search) searchParams.set('search', params.search.trim());
  if (params.city) searchParams.set('city', params.city);
  if (params.segment) searchParams.set('segment', params.segment);
  if (params.profile) searchParams.set('profile', params.profile);
  if (params.value_tier) searchParams.set('value_tier', params.value_tier);
  if (params.category) searchParams.set('category', params.category);
  if (params.sort_by) searchParams.set('sort_by', params.sort_by);
  if (params.sort_dir) searchParams.set('sort_dir', params.sort_dir);

  const queryStr = searchParams.toString();
  const url = `${API_V1}/analytics/customers/list${queryStr ? `?${queryStr}` : ''}`;
  const { data } = await apiClient.get<CustomerListResponse>(url);
  return data;
}

export async function fetchCustomerDetail(customerId: number): Promise<CustomerDetailResponse> {
  const { data } = await apiClient.get<CustomerDetailResponse>(`${API_V1}/analytics/customers/${customerId}`);
  return data;
}
