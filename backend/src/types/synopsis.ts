export interface Synopsis {
  id: number;
  project_id: number;
  logline?: string;
  full_synopsis?: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreateSynopsisRequest {
  logline?: string;
  full_synopsis?: string;
}

export interface UpdateSynopsisRequest {
  logline?: string;
  full_synopsis?: string;
}

