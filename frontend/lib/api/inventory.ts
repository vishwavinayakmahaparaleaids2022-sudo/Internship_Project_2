import apiClient from './client';
import type { InventoryRiskSummary } from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchInventoryRiskOverview(): Promise<InventoryRiskSummary> {
  const { data } = await apiClient.get<InventoryRiskSummary>(`${API_V1}/inventory/risk/overview`);
  return data;
}
