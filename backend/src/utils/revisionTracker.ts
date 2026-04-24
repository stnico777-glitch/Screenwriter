import { pool } from '../config/database';
import { Element } from '../types/element';
import { ElementRevision, RevisionType, RevisionStatus } from '../types/revision';

/**
 * Check if revision tracking is enabled for a project
 */
export const isRevisionModeEnabled = async (projectId: number): Promise<boolean> => {
  const result = await pool.query(
    'SELECT revision_mode_enabled FROM project_revision_settings WHERE project_id = $1',
    [projectId]
  );

  if (result.rows.length === 0) {
    // If no settings exist, create default (disabled)
    await pool.query(
      'INSERT INTO project_revision_settings (project_id, revision_mode_enabled) VALUES ($1, FALSE)',
      [projectId]
    );
    return false;
  }

  return result.rows[0].revision_mode_enabled;
};

/**
 * Enable or disable revision tracking for a project
 */
export const setRevisionMode = async (
  projectId: number,
  enabled: boolean
): Promise<void> => {
  await pool.query(
    `INSERT INTO project_revision_settings (project_id, revision_mode_enabled)
     VALUES ($1, $2)
     ON CONFLICT (project_id) 
     DO UPDATE SET revision_mode_enabled = $2, updated_at = CURRENT_TIMESTAMP`,
    [projectId, enabled]
  );
};

/**
 * Get the next revision number for a project
 */
const getNextRevisionNumber = async (projectId: number): Promise<number> => {
  const result = await pool.query(
    'SELECT get_next_revision_number($1) as next_revision',
    [projectId]
  );
  return parseInt(result.rows[0].next_revision);
};

/**
 * Track an element addition
 */
export const trackElementAdded = async (
  projectId: number,
  sceneId: number,
  element: Element,
  userId?: string,
  notes?: string
): Promise<ElementRevision> => {
  const revisionNumber = await getNextRevisionNumber(projectId);

  const result = await pool.query(
    `INSERT INTO element_revisions 
     (project_id, element_id, scene_id, revision_type, new_content, revision_number, created_by, notes, status)
     VALUES ($1, $2, $3, 'ADDED', $4, $5, $6, $7, 'PENDING')
     RETURNING *`,
    [
      projectId,
      element.id,
      sceneId,
      JSON.stringify(element),
      revisionNumber,
      userId || null,
      notes || null
    ]
  );

  return mapRowToRevision(result.rows[0]);
};

/**
 * Track an element modification
 */
export const trackElementModified = async (
  projectId: number,
  sceneId: number,
  oldElement: Element,
  newElement: Element,
  userId?: string,
  notes?: string
): Promise<ElementRevision> => {
  const revisionNumber = await getNextRevisionNumber(projectId);

  const result = await pool.query(
    `INSERT INTO element_revisions 
     (project_id, element_id, scene_id, revision_type, old_content, new_content, revision_number, created_by, notes, status)
     VALUES ($1, $2, $3, 'MODIFIED', $4, $5, $6, $7, $8, 'PENDING')
     RETURNING *`,
    [
      projectId,
      newElement.id,
      sceneId,
      JSON.stringify(oldElement),
      JSON.stringify(newElement),
      revisionNumber,
      userId || null,
      notes || null
    ]
  );

  return mapRowToRevision(result.rows[0]);
};

/**
 * Track an element deletion
 */
export const trackElementDeleted = async (
  projectId: number,
  sceneId: number,
  element: Element,
  userId?: string,
  notes?: string
): Promise<ElementRevision> => {
  const revisionNumber = await getNextRevisionNumber(projectId);

  const result = await pool.query(
    `INSERT INTO element_revisions 
     (project_id, element_id, scene_id, revision_type, old_content, revision_number, created_by, notes, status)
     VALUES ($1, $2, $3, 'DELETED', $4, $5, $6, $7, 'PENDING')
     RETURNING *`,
    [
      projectId,
      element.id,
      sceneId,
      JSON.stringify(element),
      revisionNumber,
      userId || null,
      notes || null
    ]
  );

  return mapRowToRevision(result.rows[0]);
};

/**
 * Database row structure for element_revisions table
 */
interface DatabaseRevisionRow {
  id: number;
  project_id: number;
  element_id: number | null;
  scene_id: number;
  revision_type: string;
  old_content: unknown;
  new_content: unknown;
  revision_number: number;
  status: string;
  created_by: string | null;
  created_at: Date;
  notes: string | null;
  accepted_at: Date | null;
  rejected_at: Date | null;
}

/**
 * Map database row to ElementRevision object
 */
const mapRowToRevision = (row: DatabaseRevisionRow): ElementRevision => {
  // Handle JSONB fields - they might already be objects or strings
  const parseJsonb = (value: unknown): Partial<Element> | undefined => {
    if (!value) return undefined;
    if (typeof value === 'object') return value as Partial<Element>;
    if (typeof value === 'string') {
      try {
        return JSON.parse(value) as Partial<Element>;
      } catch {
        return undefined;
      }
    }
    return undefined;
  };

  return {
    id: row.id,
    project_id: row.project_id,
    element_id: row.element_id ?? undefined,
    scene_id: row.scene_id,
    revision_type: row.revision_type as RevisionType,
    old_content: parseJsonb(row.old_content),
    new_content: parseJsonb(row.new_content),
    revision_number: row.revision_number,
    status: row.status as RevisionStatus,
    created_by: row.created_by ?? undefined,
    created_at: row.created_at,
    notes: row.notes ?? undefined,
    accepted_at: row.accepted_at ?? undefined,
    rejected_at: row.rejected_at ?? undefined
  };
};

/**
 * Get all revisions for a project
 */
export const getProjectRevisions = async (
  projectId: number,
  status?: string
): Promise<ElementRevision[]> => {
  let query = `
    SELECT * FROM element_revisions 
    WHERE project_id = $1
  `;
  const params: unknown[] = [projectId];

  if (status) {
    query += ' AND status = $2';
    params.push(status);
  }

  query += ' ORDER BY revision_number DESC, created_at DESC';

  const result = await pool.query(query, params);
  return result.rows.map(mapRowToRevision);
};

/**
 * Get revisions for a specific element
 */
export const getElementRevisions = async (
  elementId: number
): Promise<ElementRevision[]> => {
  const result = await pool.query(
    'SELECT * FROM element_revisions WHERE element_id = $1 ORDER BY revision_number DESC',
    [elementId]
  );
  return result.rows.map(mapRowToRevision);
};

/**
 * Get revisions for a specific scene
 */
export const getSceneRevisions = async (
  sceneId: number
): Promise<ElementRevision[]> => {
  const result = await pool.query(
    'SELECT * FROM element_revisions WHERE scene_id = $1 ORDER BY revision_number DESC',
    [sceneId]
  );
  return result.rows.map(mapRowToRevision);
};

