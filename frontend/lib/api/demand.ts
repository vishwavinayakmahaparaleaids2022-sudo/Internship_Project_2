import apiClient from './client';
import type {
  ABCAnalysisResponse,
  BrandDemandItem,
  DemandTierPredictionRequest,
  DemandTierPredictionResponse,
  InventoryRiskSummary,
  MLDemandModelEvaluation,
  ProductDemandListResponse,
  ProductDemandQueryParams,
  ZeroDemandResponse,
} from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchDemandBrands(): Promise<BrandDemandItem[]> {
  const { data } = await apiClient.get<BrandDemandItem[]>(`${API_V1}/demand/brands`);
  return data;
}

export async function fetchDemandProducts(
  params?: ProductDemandQueryParams
): Promise<ProductDemandListResponse> {
  const query = new URLSearchParams();
  if (params?.limit !== undefined) query.append('limit', String(params.limit));
  if (params?.offset !== undefined) query.append('offset', String(params.offset));
  if (params?.page !== undefined) query.append('page', String(params.page));
  if (params?.pageSize !== undefined) query.append('page_size', String(params.pageSize));
  if (params?.search) query.append('search', params.search);
  if (params?.category) query.append('category', params.category);
  if (params?.brand) query.append('brand', params.brand);
  if (params?.demandTier) query.append('demand_tier', params.demandTier);
  if (params?.abcClass) query.append('abc_class', params.abcClass);
  if (params?.priority) query.append('priority', params.priority);
  if (params?.isLowStock !== undefined) query.append('is_low_stock', String(params.isLowStock));
  if (params?.reorderRequired !== undefined) query.append('reorder_required', String(params.reorderRequired));
  if (params?.sortBy) query.append('sort_by', params.sortBy);
  if (params?.sortDir) query.append('sort_dir', params.sortDir);

  const queryString = query.toString();
  const url = `${API_V1}/demand/products${queryString ? `?${queryString}` : ''}`;
  const { data } = await apiClient.get<ProductDemandListResponse>(url);
  return data;
}

export async function fetchABCAnalysis(): Promise<ABCAnalysisResponse> {
  const { data } = await apiClient.get<ABCAnalysisResponse>(`${API_V1}/demand/abc-analysis`);
  return data;
}

export async function fetchZeroDemandAnalysis(): Promise<ZeroDemandResponse> {
  const { data } = await apiClient.get<ZeroDemandResponse>(`${API_V1}/demand/zero-demand`);
  return data;
}

export async function fetchInventoryRiskOverview(): Promise<InventoryRiskSummary> {
  const { data } = await apiClient.get<InventoryRiskSummary>(`${API_V1}/inventory/risk/overview`);
  return data;
}

export async function fetchMLDemandEvaluation(): Promise<MLDemandModelEvaluation> {
  const { data } = await apiClient.get<MLDemandModelEvaluation>(`${API_V1}/ml/demand-model/evaluation`);
  return data;
}

export async function predictDemandTier(
  payload: DemandTierPredictionRequest
): Promise<DemandTierPredictionResponse> {
  const { data } = await apiClient.post<DemandTierPredictionResponse>(
    `${API_V1}/intelligence/predict/demand-tier`,
    payload
  );
  return data;
}
