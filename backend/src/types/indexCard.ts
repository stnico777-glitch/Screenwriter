export interface IndexCard {
  id: number;
  project_id: number;
  order_index: number;
  title: string;
  content?: string;
  linked_scene_id?: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateIndexCardRequest {
  title: string;
  content?: string;
  linked_scene_id?: number;
  order_index?: number;
}

export interface UpdateIndexCardRequest {
  title?: string;
  content?: string;
  linked_scene_id?: number;
  order_index?: number;
}

