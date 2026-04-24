export interface Note {
  id: number;
  project_id: number;
  element_id?: number;
  scene_id?: number;
  content: string;
  is_highlight: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateNoteRequest {
  element_id?: number;
  scene_id?: number;
  content: string;
  is_highlight?: boolean;
}

export interface UpdateNoteRequest {
  content?: string;
  is_highlight?: boolean;
}

