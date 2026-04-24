import { getSupabaseClient } from '../lib/supabase';
import { mockProjects } from './mockApi';
import { isGuest } from './authService';
import { shouldUseMockService, shouldUseSupabaseService } from './dataMode';

// Guest users always use mock API (local storage only)
const shouldUseMock = () => shouldUseMockService('projects', isGuest());
const shouldUseSupabase = () => shouldUseSupabaseService('projects');

export interface Project {
  id: number;
  user_id: string | number;  // UUID for Supabase, number for mock
  title: string;
  description?: string;
  version: number;
  created_at: string;
  updated_at: string;
}

export interface CreateProjectData {
  title: string;
  description?: string;
}

export const getProjects = async (): Promise<Project[]> => {
  if (shouldUseMock()) {
    return mockProjects.getAll();
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for projects is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  // Supabase: Get projects for current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
};

export const getProject = async (id: number): Promise<Project> => {
  if (shouldUseMock()) {
    return mockProjects.get(id);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for projects is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .single();

  if (error) throw error;
  if (!data) throw new Error('Project not found');
  return data;
};

export const createProject = async (data: CreateProjectData): Promise<Project> => {
  if (shouldUseMock()) {
    return mockProjects.create(data);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for projects is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: newProject, error } = await supabase
    .from('projects')
    .insert({
      ...data,
      user_id: user.id
    })
    .select()
    .single();

  if (error) throw error;
  return newProject;
};

export const updateProject = async (id: number, data: Partial<CreateProjectData>): Promise<Project> => {
  if (shouldUseMock()) {
    return mockProjects.update(id, data);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for projects is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { data: updated, error } = await supabase
    .from('projects')
    .update({
      ...data,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return updated;
};

export const deleteProject = async (id: number): Promise<void> => {
  if (shouldUseMock()) {
    return mockProjects.delete(id);
  }
  if (!shouldUseSupabase()) {
    throw new Error('API mode for projects is not implemented yet.');
  }
  const supabase = getSupabaseClient();

  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id);

  if (error) throw error;
};

