import api from './api';
import { mockStoryboards } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('storyboard');

export interface Storyboard {
  id: number;
  project_id: number;
  scene_id?: number;
  description: string;
  image_url?: string;
  scene_heading?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateStoryboardData {
  scene_id?: number;
  description: string;
  image_url?: string;
}

export const getStoryboards = async (projectId: number): Promise<Storyboard[]> => {
  if (USE_MOCK_API) {
    return mockStoryboards.getAll(projectId);
  }
  const response = await api.get<Storyboard[]>(`/projects/${projectId}/storyboards`);
  return response.data;
};

export const getStoryboard = async (projectId: number, id: number): Promise<Storyboard> => {
  if (USE_MOCK_API) {
    return mockStoryboards.get(projectId, id);
  }
  const response = await api.get<Storyboard>(`/projects/${projectId}/storyboards/${id}`);
  return response.data;
};

export const createStoryboard = async (projectId: number, data: CreateStoryboardData): Promise<Storyboard> => {
  if (USE_MOCK_API) {
    return mockStoryboards.create(projectId, data);
  }
  const response = await api.post<Storyboard>(`/projects/${projectId}/storyboards`, data);
  return response.data;
};

export const updateStoryboard = async (projectId: number, id: number, data: Partial<CreateStoryboardData>): Promise<Storyboard> => {
  if (USE_MOCK_API) {
    return mockStoryboards.update(projectId, id, data);
  }
  const response = await api.put<Storyboard>(`/projects/${projectId}/storyboards/${id}`, data);
  return response.data;
};

export const deleteStoryboard = async (projectId: number, id: number): Promise<void> => {
  if (USE_MOCK_API) {
    return mockStoryboards.delete(projectId, id);
  }
  await api.delete(`/projects/${projectId}/storyboards/${id}`);
};

export const generateImage = async (projectId: number, description: string): Promise<{ image_url: string }> => {
  if (USE_MOCK_API) {
    return mockStoryboards.generateImage(description);
  }
  const response = await api.post<{ image_url: string }>(`/projects/${projectId}/storyboards/generate-image`, { description });
  return response.data;
};

