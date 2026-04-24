import { Response, NextFunction } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from './authMiddleware';

const ALLOW_DEV_GUEST_ACCESS =
  process.env.COLLAB_ALLOW_DEV_ANON === 'true' ||
  (process.env.COLLAB_ALLOW_DEV_ANON !== 'false' && process.env.NODE_ENV !== 'production');

export const verifyProjectAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const projectId = req.params.projectId || req.body.projectId;
  
  if (!projectId) {
    return res.status(400).json({ error: 'Project ID required' });
  }

  try {
    if (ALLOW_DEV_GUEST_ACCESS && req.userId === 'dev-anon') {
      const projectExists = await pool.query('SELECT id FROM projects WHERE id = $1', [projectId]);
      if (projectExists.rows.length === 0) {
        return res.status(404).json({ error: 'Project not found' });
      }
      req.projectId = parseInt(projectId, 10);
      return next();
    }

    const result = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    req.projectId = parseInt(projectId);
    next();
  } catch (error) {
    console.error('Project access verification error:', error);
    return res.status(500).json({ error: 'Failed to verify project access' });
  }
};


