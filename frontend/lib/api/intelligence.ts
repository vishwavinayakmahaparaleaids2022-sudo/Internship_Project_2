import apiClient from './client';
import type { IntelligenceOverview } from '@/types/api';

const API_V1 = '/api/v1';

export async function fetchIntelligenceOverview(): Promise<IntelligenceOverview> {
  const { data } = await apiClient.get<IntelligenceOverview>(`${API_V1}/intelligence/overview`);
  return data;
}
