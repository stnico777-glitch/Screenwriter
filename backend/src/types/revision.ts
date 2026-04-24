import { Element } from './element';

export type RevisionType = 'ADDED' | 'MODIFIED' | 'DELETED';
export type RevisionStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface ElementRevision {
  id: number;
  project_id: number;
  element_id?: number;
  scene_id: number;
  revision_type: RevisionType;
  old_content?: Partial<Element>;
  new_content?: Partial<Element>;
  revision_number: number;
  status: RevisionStatus;
  created_by?: string;
  created_at: Date;
  notes?: string;
  accepted_at?: Date;
  rejected_at?: Date;
}

export interface ProjectRevisionSettings {
  id: number;
  project_id: number;
  revision_mode_enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface RevisionSession {
  id: number;
  project_id: number;
  session_name?: string;
  description?: string;
  revision_number: number;
  created_by?: string;
  created_at: Date;
}

export interface CreateRevisionRequest {
  element_id?: number;
  scene_id: number;
  revision_type: RevisionType;
  old_content?: Partial<Element>;
  new_content?: Partial<Element>;
  notes?: string;
}

export interface UpdateRevisionStatusRequest {
  status: RevisionStatus;
  notes?: string;
}

export interface RevisionComparison {
  element_id?: number;
  revision_type: RevisionType;
  old_content?: Partial<Element>;
  new_content?: Partial<Element>;
  revision_number: number;
  status: RevisionStatus;
  created_at: Date;
  notes?: string;
}

