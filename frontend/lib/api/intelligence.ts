import apiClient from './client';
import type {
  IntelligenceOverview,
  IntelligenceStatusResponse,
  ShippingDelayPredictionRequest,
  ShippingDelayPredictionResponse,
  DemandTierPredictionRequest,
  DemandTierPredictionResponse,
} from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchIntelligenceOverview(): Promise<IntelligenceOverview> {
  const { data } = await apiClient.get<IntelligenceOverview>(`${API_V1}/intelligence/overview`);
  return data;
}

export async function fetchIntelligenceStatus(): Promise<IntelligenceStatusResponse> {
  const { data } = await apiClient.get<IntelligenceStatusResponse>(`${API_V1}/intelligence/status`);
  return data;
}

export async function predictShippingDelay(
  payload: ShippingDelayPredictionRequest
): Promise<ShippingDelayPredictionResponse> {
  const { data } = await apiClient.post<ShippingDelayPredictionResponse>(
    `${API_V1}/intelligence/predict/shipping-delay`,
    payload
  );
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
