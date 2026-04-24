import { Element } from '../services/elementService';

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
  created_by?: number;
  created_at: string;
  notes?: string;
  accepted_at?: string;
  rejected_at?: string;
}

export interface ProjectRevisionSettings {
  project_id: number;
  revision_mode_enabled: boolean;
}

export interface RevisionComparison {
  from_revision: number;
  to_revision: number;
  revisions: ElementRevision[];
}

export interface UpdateRevisionStatusData {
  status: RevisionStatus;
  notes?: string;
}

