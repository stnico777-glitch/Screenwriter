import { getSupabaseClient } from '../lib/supabase';
import { mockScenes as mockScenesApi } from './mockApi';
import { isGuest } from './authService';
import { shouldUseMockService, shouldUseSupabaseService } from './dataMode';

// Guest users always use mock API (local storage only)
const shouldUseMock = () => shouldUseMockService('scenes', isGuest());
const shouldUseSupabase = () => shouldUseSupabaseService('scenes');

export type SceneIntroType = 'INT' | 'EXT' | 'INT_EXT';
export type SceneTimeType = 'DAY' | 'NIGHT' | 'DAWN' | 'DUSK' | 'CONTINUOUS' | 'LATER';

export interface Scene {
  id: number;
  project_id: number;
  order_index: number;
  intro_type?: SceneIntroType;
  location_id?: number;
  time_type?: SceneTimeType;
  heading_text?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateSceneData {
  intro_type?: SceneIntroType;
  location_id?: number;
  time_type?: SceneTimeType;
  heading_text?: string;
  order_index?: number;
}

export const getScenes = async (projectId: number): Promise<Scene[]> => {
  if (shouldUseMock()) {
    return mockScenesApi.getAll(projectId);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for scenes is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('scenes')
    .select('*')
    .eq('project_id', projectId)
    .order('order_index', { ascending: true });

  if (error) throw error;
  return data || [];
};

export const getScene = async (projectId: number, sceneId: number): Promise<Scene> => {
  if (shouldUseMock()) {
    return mockScenesApi.get(projectId, sceneId);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for scenes is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('scenes')
    .select('*')
    .eq('id', sceneId)
    .eq('project_id', projectId)
    .single();

  if (error) throw error;
  if (!data) throw new Error('Scene not found');
  return data;
};

export const createScene = async (projectId: number, data: CreateSceneData): Promise<Scene> => {
  if (shouldUseMock()) {
    return mockScenesApi.create(projectId, data);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for scenes is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  // Get max order_index if not provided
  let orderIndex = data.order_index;
  if (orderIndex === undefined) {
    const { data: maxOrder } = await supabase
      .from('scenes')
      .select('order_index')
      .eq('project_id', projectId)
      .order('order_index', { ascending: false })
      .limit(1)
      .single();

    orderIndex = maxOrder ? maxOrder.order_index + 1 : 0;
  }

  const { data: newScene, error } = await supabase
    .from('scenes')
    .insert({
      ...data,
      project_id: projectId,
      order_index: orderIndex
    })
    .select()
    .single();

  if (error) throw error;
  return newScene;
};

export const updateScene = async (projectId: number, sceneId: number, data: Partial<CreateSceneData>): Promise<Scene> => {
  if (shouldUseMock()) {
    return mockScenesApi.update(projectId, sceneId, data);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for scenes is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data: updated, error } = await supabase
    .from('scenes')
    .update({
      ...data,
      updated_at: new Date().toISOString()
    })
    .eq('id', sceneId)
    .eq('project_id', projectId)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

export const deleteScene = async (projectId: number, sceneId: number): Promise<void> => {
  if (shouldUseMock()) {
    return mockScenesApi.delete(projectId, sceneId);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for scenes is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from('scenes')
    .delete()
    .eq('id', sceneId)
    .eq('project_id', projectId);

  if (error) throw error;
};

