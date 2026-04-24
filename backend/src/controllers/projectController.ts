import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateProjectRequest, UpdateProjectRequest } from '../types/project';
import { handleControllerError } from '../utils/errorHandler';
import { buildUpdateQuery } from '../utils/queryBuilder';

export const getProjects = async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM projects WHERE user_id = $1 ORDER BY updated_at DESC',
      [req.userId]
    );
    res.json(result.rows);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to fetch projects');
  }
};

export const getProject = async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT * FROM projects WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to fetch project');
  }
};

export const createProject = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description }: CreateProjectRequest = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const result = await pool.query(
      'INSERT INTO projects (user_id, title, description) VALUES ($1, $2, $3) RETURNING *',
      [req.userId, title, description || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to create project');
  }
};

export const updateProject = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description }: UpdateProjectRequest = req.body;

    const { query, params } = buildUpdateQuery({
      table: 'projects',
      updates: { title, description },
      where: {
        clause: 'WHERE id = $1 AND user_id = $2',
        params: [req.params.id, req.userId]
      },
      returning: '*'
    });

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'No fields to update') {
      return res.status(400).json({ error: error.message });
    }
    return handleControllerError(error, res, 'Failed to update project');
  }
};

export const deleteProject = async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id',
      [req.params.id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    return handleControllerError(error, res, 'Failed to delete project');
  }
};

