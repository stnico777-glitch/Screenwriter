import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateSynopsisRequest } from '../types/synopsis';

export const getSynopsis = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.projectId;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await pool.query(
      'SELECT * FROM synopses WHERE project_id = $1',
      [projectId]
    );

    if (result.rows.length === 0) {
      return res.json(null);
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch synopsis' });
  }
};

export const createOrUpdateSynopsis = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.projectId;
    const { logline, full_synopsis }: CreateSynopsisRequest = req.body;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const existing = await pool.query(
      'SELECT id FROM synopses WHERE project_id = $1',
      [projectId]
    );

    let result;
    if (existing.rows.length > 0) {
      result = await pool.query(
        'UPDATE synopses SET logline = $1, full_synopsis = $2, updated_at = CURRENT_TIMESTAMP WHERE project_id = $3 RETURNING *',
        [logline || null, full_synopsis || null, projectId]
      );
    } else {
      result = await pool.query(
        'INSERT INTO synopses (project_id, logline, full_synopsis) VALUES ($1, $2, $3) RETURNING *',
        [projectId, logline || null, full_synopsis || null]
      );
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save synopsis' });
  }
};

