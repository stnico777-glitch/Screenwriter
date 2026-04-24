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
  created_at: Date;
  updated_at: Date;
}

export interface CreateSceneRequest {
  intro_type?: SceneIntroType;
  location_id?: number;
  time_type?: SceneTimeType;
  heading_text?: string;
  order_index?: number;
}

export interface UpdateSceneRequest {
  intro_type?: SceneIntroType;
  location_id?: number;
  time_type?: SceneTimeType;
  heading_text?: string;
  order_index?: number;
}

