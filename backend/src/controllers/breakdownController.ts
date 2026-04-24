import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';

export const getCharacterBreakdown = async (req: AuthRequest, res: Response) => {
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
      `SELECT 
        c.id,
        c.name,
        c.description,
        c.first_appearance_scene_id,
        c.line_count,
        COUNT(e.id) as dialogue_count
       FROM characters c
       LEFT JOIN elements e ON e.character_id = c.id AND e.type = 'DIALOGUE'
       WHERE c.project_id = $1
       GROUP BY c.id, c.name, c.description, c.first_appearance_scene_id, c.line_count
       ORDER BY c.name`,
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch character breakdown' });
  }
};

export const getLocationBreakdown = async (req: AuthRequest, res: Response) => {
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
      `SELECT 
        l.id,
        l.name,
        l.description,
        l.scene_count,
        COUNT(s.id) as actual_scene_count
       FROM locations l
       LEFT JOIN scenes s ON s.location_id = l.id
       WHERE l.project_id = $1
       GROUP BY l.id, l.name, l.description, l.scene_count
       ORDER BY l.name`,
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch location breakdown' });
  }
};

export const getOtherBreakdown = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.projectId;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const introTypes = await pool.query(
      `SELECT intro_type, COUNT(*) as count
       FROM scenes
       WHERE project_id = $1 AND intro_type IS NOT NULL
       GROUP BY intro_type
       ORDER BY intro_type`,
      [projectId]
    );

    const timeTypes = await pool.query(
      `SELECT time_type, COUNT(*) as count
       FROM scenes
       WHERE project_id = $1 AND time_type IS NOT NULL
       GROUP BY time_type
       ORDER BY time_type`,
      [projectId]
    );

    const transitions = await pool.query(
      `SELECT transition, COUNT(*) as count
       FROM elements
       WHERE transition IS NOT NULL
       AND scene_id IN (SELECT id FROM scenes WHERE project_id = $1)
       GROUP BY transition
       ORDER BY transition`,
      [projectId]
    );

    const extensions = await pool.query(
      `SELECT extension, COUNT(*) as count
       FROM elements
       WHERE extension IS NOT NULL
       AND scene_id IN (SELECT id FROM scenes WHERE project_id = $1)
       GROUP BY extension
       ORDER BY extension`,
      [projectId]
    );

    res.json({
      intro_types: introTypes.rows,
      time_types: timeTypes.rows,
      transitions: transitions.rows,
      extensions: extensions.rows,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch other breakdown' });
  }
};

