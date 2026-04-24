import api from './api';
import { mockSynopsis } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('synopsis');

export interface Synopsis {
  id: number;
  project_id: number;
  logline?: string;
  full_synopsis?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSynopsisData {
  logline?: string;
  full_synopsis?: string;
}

export const getSynopsis = async (projectId: number): Promise<Synopsis | null> => {
  if (USE_MOCK_API) {
    return mockSynopsis.get(projectId);
  }
  const response = await api.get<Synopsis | null>(`/projects/${projectId}/synopsis`);
  return response.data;
};

export const createOrUpdateSynopsis = async (projectId: number, data: CreateSynopsisData): Promise<Synopsis> => {
  if (USE_MOCK_API) {
    return mockSynopsis.createOrUpdate(projectId, data);
  }
  const response = await api.post<Synopsis>(`/projects/${projectId}/synopsis`, data);
  return response.data;
};

