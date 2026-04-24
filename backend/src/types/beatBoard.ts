export interface BeatBoard {
  id: number;
  project_id: number;
  name: string;
  created_at: Date;
  updated_at: Date;
}

export interface BeatColumn {
  id: number;
  beat_board_id: number;
  name: string;
  order_index: number;
  color: string;
  created_at: Date;
  updated_at: Date;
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
  created_at: Date;
  updated_at: Date;
}

export interface CreateBeatBoardRequest {
  name?: string;
}

export interface CreateBeatColumnRequest {
  name: string;
  color?: string;
  order_index?: number;
}

export interface CreateBeatRequest {
  column_id: number;
  title: string;
  description?: string;
  color?: string;
  order_index?: number;
  linked_scene_id?: number;
}

export interface UpdateBeatRequest {
  column_id?: number;
  title?: string;
  description?: string;
  color?: string;
  order_index?: number;
  linked_scene_id?: number;
}

export interface UpdateBeatColumnRequest {
  name?: string;
  color?: string;
  order_index?: number;
}

