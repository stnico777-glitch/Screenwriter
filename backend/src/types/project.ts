export interface Project {
  id: number;
  user_id: string;
  title: string;
  description?: string;
  version: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateProjectRequest {
  title: string;
  description?: string;
}

export interface UpdateProjectRequest {
  title?: string;
  description?: string;
}

