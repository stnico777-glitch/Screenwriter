import api from './api';
import { mockBeatBoard } from './mockApi';
import { shouldUseMockService } from './dataMode';

const USE_MOCK_API = shouldUseMockService('beatBoard');

export interface BeatBoard {
  id: number;
  project_id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface BeatColumn {
  id: number;
  beat_board_id: number;
  name: string;
  order_index: number;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface Beat {
  id: number;
  beat_board_id: number;
  column_id: number;
  title: string;
  description?: string;
  color: string;
  order_index: number;
  linked_scene_id?: number;
  scene_heading?: string;
  created_at: string;
  updated_at: string;
}

export interface BeatBoardData {
  board: BeatBoard;
  columns: BeatColumn[];
  beats: Beat[];
}

export interface CreateBeatColumnData {
  name: string;
  color?: string;
  order_index?: number;
}

export interface CreateBeatData {
  column_id: number;
  title: string;
  description?: string;
  color?: string;
  order_index?: number;
  linked_scene_id?: number;
}

export const getBeatBoard = async (projectId: number): Promise<BeatBoardData> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.get(projectId);
  }
  const response = await api.get<BeatBoardData>(`/projects/${projectId}/beat-board`);
  return response.data;
};

export const createBeatColumn = async (projectId: number, data: CreateBeatColumnData): Promise<BeatColumn> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.createColumn(projectId, data);
  }
  const response = await api.post<BeatColumn>(`/projects/${projectId}/beat-board/columns`, data);
  return response.data;
};

export const updateBeatColumn = async (projectId: number, id: number, data: Partial<CreateBeatColumnData>): Promise<BeatColumn> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.updateColumn(projectId, id, data);
  }
  const response = await api.put<BeatColumn>(`/projects/${projectId}/beat-board/columns/${id}`, data);
  return response.data;
};

export const deleteBeatColumn = async (projectId: number, id: number): Promise<void> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.deleteColumn(projectId, id);
  }
  await api.delete(`/projects/${projectId}/beat-board/columns/${id}`);
};

export const createBeat = async (projectId: number, data: CreateBeatData): Promise<Beat> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.createBeat(projectId, data);
  }
  const response = await api.post<Beat>(`/projects/${projectId}/beat-board/beats`, data);
  return response.data;
};

export const updateBeat = async (projectId: number, id: number, data: Partial<CreateBeatData>): Promise<Beat> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.updateBeat(projectId, id, data);
  }
  const response = await api.put<Beat>(`/projects/${projectId}/beat-board/beats/${id}`, data);
  return response.data;
};

export const deleteBeat = async (projectId: number, id: number): Promise<void> => {
  if (USE_MOCK_API) {
    return mockBeatBoard.deleteBeat(projectId, id);
  }
  await api.delete(`/projects/${projectId}/beat-board/beats/${id}`);
};

