import api from './api';
import { mockBreakdowns } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('breakdowns');

export interface CharacterBreakdown {
  id: number;
  name: string;
  description?: string;
  first_appearance_scene_id?: number;
  line_count: number;
  dialogue_count: number;
}

export interface LocationBreakdown {
  id: number;
  name: string;
  description?: string;
  scene_count: number;
  actual_scene_count: number;
}

export interface OtherBreakdown {
  intro_types: Array<{ intro_type: string; count: number }>;
  time_types: Array<{ time_type: string; count: number }>;
  transitions: Array<{ transition: string; count: number }>;
  extensions: Array<{ extension: string; count: number }>;
}

export const getCharacterBreakdown = async (projectId: number): Promise<CharacterBreakdown[]> => {
  if (USE_MOCK_API) {
    return mockBreakdowns.getCharacters(projectId);
  }
  const response = await api.get<CharacterBreakdown[]>(`/projects/${projectId}/breakdowns/characters`);
  return response.data;
};

export const getLocationBreakdown = async (projectId: number): Promise<LocationBreakdown[]> => {
  if (USE_MOCK_API) {
    return mockBreakdowns.getLocations(projectId);
  }
  const response = await api.get<LocationBreakdown[]>(`/projects/${projectId}/breakdowns/locations`);
  return response.data;
};

export const getOtherBreakdown = async (projectId: number): Promise<OtherBreakdown> => {
  if (USE_MOCK_API) {
    return mockBreakdowns.getOther(projectId);
  }
  const response = await api.get<OtherBreakdown>(`/projects/${projectId}/breakdowns/other`);
  return response.data;
};

export interface CreateCharacterData {
  name: string;
  description?: string;
}export const createCharacter = async (projectId: number, data: CreateCharacterData): Promise<CharacterBreakdown> => {
  if (USE_MOCK_API) {
    return mockBreakdowns.createCharacter(projectId, data);
  }
  const response = await api.post<CharacterBreakdown>(`/projects/${projectId}/breakdowns/characters`, data);
  return response.data;
};