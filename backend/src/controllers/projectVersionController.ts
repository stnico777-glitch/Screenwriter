import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';

export const getProjectVersions = async (req: AuthRequest, res: Response) => {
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
      'SELECT * FROM project_versions WHERE project_id = $1 ORDER BY version_number DESC',
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch project versions' });
  }
};

export const createProjectVersion = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.projectId;
    const { content, export_format, page_count } = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get next version number
    const versionResult = await pool.query(
      'SELECT COALESCE(MAX(version_number), 0) + 1 as next_version FROM project_versions WHERE project_id = $1',
      [projectId]
    );

    const versionNumber = versionResult.rows[0].next_version;

    const result = await pool.query(
      'INSERT INTO project_versions (project_id, version_number, content, export_format, page_count) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [projectId, versionNumber, JSON.stringify(content), export_format || null, page_count || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Version number conflict' });
    }
    res.status(500).json({ error: 'Failed to create project version' });
  }
};

export const getProjectVersion = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, versionNumber } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const result = await pool.query(
      'SELECT * FROM project_versions WHERE project_id = $1 AND version_number = $2',
      [projectId, versionNumber]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Version not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch project version' });
  }
};

