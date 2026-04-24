import api from './api';
import { mockIndexCards } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('indexCards');

export interface IndexCard {
  id: number;
  project_id: number;
  order_index: number;
  title: string;
  content?: string;
  linked_scene_id?: number;
  created_at: string;
  updated_at: string;
}

export interface CreateIndexCardData {
  title: string;
  content?: string;
  linked_scene_id?: number;
  order_index?: number;
}

export const getIndexCards = async (projectId: number): Promise<IndexCard[]> => {
  if (USE_MOCK_API) {
    return mockIndexCards.getAll(projectId);
  }
  const response = await api.get<IndexCard[]>(`/projects/${projectId}/index-cards`);
  return response.data;
};

export const createIndexCard = async (projectId: number, data: CreateIndexCardData): Promise<IndexCard> => {
  if (USE_MOCK_API) {
    return mockIndexCards.create(projectId, data);
  }
  const response = await api.post<IndexCard>(`/projects/${projectId}/index-cards`, data);
  return response.data;
};

export const updateIndexCard = async (projectId: number, id: number, data: Partial<CreateIndexCardData>): Promise<IndexCard> => {
  if (USE_MOCK_API) {
    return mockIndexCards.update(projectId, id, data);
  }
  const response = await api.put<IndexCard>(`/projects/${projectId}/index-cards/${id}`, data);
  return response.data;
};

export const deleteIndexCard = async (projectId: number, id: number): Promise<void> => {
  if (USE_MOCK_API) {
    return mockIndexCards.delete(projectId, id);
  }
  await api.delete(`/projects/${projectId}/index-cards/${id}`);
};

