import api from './api';
import { mockProductionTags } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('productionTags');

export type ProductionTagType = 'PROP' | 'WARDROBE' | 'VEHICLE' | 'SET' | 'SPECIAL_EFFECT' | 'STUNT' | 'ANIMAL' | 'OTHER';

export interface ProductionTag {
  id: number;
  project_id: number;
  element_id?: number;
  scene_id?: number;
  tag_type: ProductionTagType;
  description: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  element_content?: string;
  scene_heading?: string;
}

export interface CreateProductionTagData {
  element_id?: number;
  scene_id?: number;
  tag_type: ProductionTagType;
  description: string;
  notes?: string;
}

export const getProductionTags = async (projectId: number): Promise<ProductionTag[]> => {
  if (USE_MOCK_API) {
    return mockProductionTags.getAll(projectId);
  }
  const response = await api.get<ProductionTag[]>(`/projects/${projectId}/production-tags`);
  return response.data;
};

export const getProductionTagsByType = async (projectId: number, tagType: ProductionTagType): Promise<ProductionTag[]> => {
  if (USE_MOCK_API) {
    return mockProductionTags.getByType(projectId, tagType);
  }
  const response = await api.get<ProductionTag[]>(`/projects/${projectId}/production-tags/type/${tagType}`);
  return response.data;
};

export const createProductionTag = async (projectId: number, data: CreateProductionTagData): Promise<ProductionTag> => {
  if (USE_MOCK_API) {
    return mockProductionTags.create(projectId, data);
  }
  const response = await api.post<ProductionTag>(`/projects/${projectId}/production-tags`, data);
  return response.data;
};

export const updateProductionTag = async (projectId: number, id: number, data: Partial<CreateProductionTagData>): Promise<ProductionTag> => {
  if (USE_MOCK_API) {
    return mockProductionTags.update(projectId, id, data);
  }
  const response = await api.put<ProductionTag>(`/projects/${projectId}/production-tags/${id}`, data);
  return response.data;
};

export const deleteProductionTag = async (projectId: number, id: number): Promise<void> => {
  if (USE_MOCK_API) {
    return mockProductionTags.delete(projectId, id);
  }
  await api.delete(`/projects/${projectId}/production-tags/${id}`);
};

