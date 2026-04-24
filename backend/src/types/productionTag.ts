export type ProductionTagType = 'PROP' | 'WARDROBE' | 'VEHICLE' | 'SET' | 'SPECIAL_EFFECT' | 'STUNT' | 'ANIMAL' | 'OTHER';

export interface ProductionTag {
  id: number;
  project_id: number;
  element_id?: number;
  scene_id?: number;
  tag_type: ProductionTagType;
  description: string;
  notes?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProductionTagRequest {
  element_id?: number;
  scene_id?: number;
  tag_type: ProductionTagType;
  description: string;
  notes?: string;
}

export interface UpdateProductionTagRequest {
  tag_type?: ProductionTagType;
  description?: string;
  notes?: string;
}

