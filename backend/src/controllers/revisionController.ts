import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import {
  isRevisionModeEnabled,
  setRevisionMode,
  getProjectRevisions,
  getElementRevisions,
  getSceneRevisions
} from '../utils/revisionTracker';

/**
 * Get revision settings for a project
 */
export const getRevisionSettings = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const enabled = await isRevisionModeEnabled(parseInt(projectId));

    res.json({
      project_id: parseInt(projectId),
      revision_mode_enabled: enabled
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch revision settings' });
  }
};

/**
 * Update revision settings for a project
 */
export const updateRevisionSettings = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { revision_mode_enabled } = req.body;

    if (typeof revision_mode_enabled !== 'boolean') {
      return res.status(400).json({ error: 'revision_mode_enabled must be a boolean' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await setRevisionMode(parseInt(projectId), revision_mode_enabled);

    res.json({
      project_id: parseInt(projectId),
      revision_mode_enabled
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update revision settings' });
  }
};

/**
 * Get all revisions for a project
 */
export const getRevisions = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { status } = req.query;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const revisions = await getProjectRevisions(
      parseInt(projectId),
      status as string | undefined
    );

    res.json(revisions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch revisions' });
  }
};

/**
 * Get revisions for a specific element
 */
export const getElementRevisionsEndpoint = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, elementId } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const revisions = await getElementRevisions(parseInt(elementId));

    res.json(revisions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch element revisions' });
  }
};

/**
 * Get revisions for a specific scene
 */
export const getSceneRevisionsEndpoint = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, sceneId } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const revisions = await getSceneRevisions(parseInt(sceneId));

    res.json(revisions);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch scene revisions' });
  }
};

/**
 * Update revision status (accept/reject)
 */
export const updateRevisionStatus = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, revisionId } = req.params;
    const { status, notes } = req.body;

    if (!status || !['ACCEPTED', 'REJECTED', 'PENDING'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status. Must be ACCEPTED, REJECTED, or PENDING' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const updateFields: string[] = ['status = $1'];
    const values: any[] = [status];

    if (status === 'ACCEPTED') {
      updateFields.push('accepted_at = CURRENT_TIMESTAMP');
      updateFields.push('rejected_at = NULL');
    } else if (status === 'REJECTED') {
      updateFields.push('rejected_at = CURRENT_TIMESTAMP');
      updateFields.push('accepted_at = NULL');
    } else {
      updateFields.push('accepted_at = NULL');
      updateFields.push('rejected_at = NULL');
    }

    if (notes !== undefined) {
      updateFields.push(`notes = $${values.length + 1}`);
      values.push(notes);
    }

    values.push(revisionId, projectId);

    const result = await pool.query(
      `UPDATE element_revisions 
       SET ${updateFields.join(', ')} 
       WHERE id = $${values.length - 1} AND project_id = $${values.length}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Revision not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update revision status' });
  }
};

/**
 * Get revision comparison (compare two revision numbers)
 */
export const getRevisionComparison = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId } = req.params;
    const { fromRevision, toRevision } = req.query;

    if (!fromRevision || !toRevision) {
      return res.status(400).json({ error: 'fromRevision and toRevision are required' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const fromRev = parseInt(fromRevision as string);
    const toRev = parseInt(toRevision as string);

    const result = await pool.query(
      `SELECT * FROM element_revisions 
       WHERE project_id = $1 
       AND revision_number BETWEEN $2 AND $3
       ORDER BY revision_number ASC, created_at ASC`,
      [projectId, Math.min(fromRev, toRev), Math.max(fromRev, toRev)]
    );

    res.json({
      from_revision: fromRev,
      to_revision: toRev,
      revisions: result.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch revision comparison' });
  }
};

