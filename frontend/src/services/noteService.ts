import api from './api';
import { mockNotes } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('notes');

export interface Note {
  id: number;
  project_id: number;
  element_id?: number;
  scene_id?: number;
  content: string;
  is_highlight: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateNoteData {
  element_id?: number;
  scene_id?: number;
  content: string;
  is_highlight?: boolean;
}

export const getNotes = async (projectId: number): Promise<Note[]> => {
  if (USE_MOCK_API) {
    return mockNotes.getAll(projectId);
  }
  const response = await api.get<Note[]>(`/projects/${projectId}/notes`);
  return response.data;
};

export const createNote = async (projectId: number, data: CreateNoteData): Promise<Note> => {
  if (USE_MOCK_API) {
    return mockNotes.create(projectId, data);
  }
  const response = await api.post<Note>(`/projects/${projectId}/notes`, data);
  return response.data;
};

export const updateNote = async (projectId: number, id: number, data: Partial<CreateNoteData>): Promise<Note> => {
  if (USE_MOCK_API) {
    return mockNotes.update(projectId, id, data);
  }
  const response = await api.put<Note>(`/projects/${projectId}/notes/${id}`, data);
  return response.data;
};

export const deleteNote = async (projectId: number, id: number): Promise<void> => {
  if (USE_MOCK_API) {
    return mockNotes.delete(projectId, id);
  }
  await api.delete(`/projects/${projectId}/notes/${id}`);
};

