import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateSceneRequest, UpdateSceneRequest } from '../types/scene';
import { autoExtractLocations, updateLocationSceneCount } from '../utils/breakdownExtractor';
import { handleControllerError } from '../utils/errorHandler';

export const getScenes = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;

    const result = await pool.query(
      'SELECT * FROM scenes WHERE project_id = $1 ORDER BY order_index ASC',
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to fetch scenes');
  }
};

export const getScene = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM scenes WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to fetch scene');
  }
};

export const createScene = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { intro_type, location_id, time_type, heading_text, order_index }: CreateSceneRequest = req.body;

    let finalOrderIndex = order_index;
    if (finalOrderIndex === undefined) {
      const maxOrderResult = await pool.query(
        'SELECT COALESCE(MAX(order_index), -1) + 1 as next_index FROM scenes WHERE project_id = $1',
        [projectId]
      );
      finalOrderIndex = maxOrderResult.rows[0].next_index;
    } else {
      await pool.query(
        'UPDATE scenes SET order_index = order_index + 1 WHERE project_id = $1 AND order_index >= $2',
        [projectId, finalOrderIndex]
      );
    }

    let finalLocationId = location_id;
    
    if (!finalLocationId && heading_text) {
      const extractedLocationId = await autoExtractLocations(Number(projectId), heading_text);
      if (extractedLocationId) {
        finalLocationId = extractedLocationId;
      }
    }

    const result = await pool.query(
      'INSERT INTO scenes (project_id, order_index, intro_type, location_id, time_type, heading_text) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [projectId, finalOrderIndex, intro_type || null, finalLocationId || null, time_type || null, heading_text || null]
    );

    if (finalLocationId) {
      await updateLocationSceneCount(finalLocationId);
    }

    res.status(201).json(result.rows[0]);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to create scene');
  }
};

export const updateScene = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;
    const { intro_type, location_id, time_type, heading_text, order_index }: UpdateSceneRequest = req.body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (intro_type !== undefined) {
      updates.push(`intro_type = $${paramCount++}`);
      values.push(intro_type);
    }

    if (location_id !== undefined) {
      updates.push(`location_id = $${paramCount++}`);
      values.push(location_id);
    }

    if (time_type !== undefined) {
      updates.push(`time_type = $${paramCount++}`);
      values.push(time_type);
    }

    if (heading_text !== undefined) {
      updates.push(`heading_text = $${paramCount++}`);
      values.push(heading_text);
      
      if (!location_id) {
        const extractedLocationId = await autoExtractLocations(Number(projectId), heading_text);
        if (extractedLocationId) {
          updates.push(`location_id = $${paramCount++}`);
          values.push(extractedLocationId);
        }
      }
    }

    if (order_index !== undefined) {
      const currentScene = await pool.query(
        'SELECT order_index FROM scenes WHERE id = $1 AND project_id = $2',
        [id, projectId]
      );

      if (currentScene.rows.length === 0) {
        return res.status(404).json({ error: 'Scene not found' });
      }

      const oldIndex = currentScene.rows[0].order_index;
      const newIndex = order_index;

      if (oldIndex !== newIndex) {
        if (newIndex > oldIndex) {
          await pool.query(
            'UPDATE scenes SET order_index = order_index - 1 WHERE project_id = $1 AND order_index > $2 AND order_index <= $3',
            [projectId, oldIndex, newIndex]
          );
        } else {
          await pool.query(
            'UPDATE scenes SET order_index = order_index + 1 WHERE project_id = $1 AND order_index >= $2 AND order_index < $3',
            [projectId, newIndex, oldIndex]
          );
        }
      }

      updates.push(`order_index = $${paramCount++}`);
      values.push(newIndex);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id, projectId);

    const result = await pool.query(
      `UPDATE scenes SET ${updates.join(', ')} WHERE id = $${paramCount++} AND project_id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' });
    }

    const updatedScene = result.rows[0];
    if (updatedScene.location_id) {
      await updateLocationSceneCount(updatedScene.location_id);
    }

    res.json(updatedScene);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to update scene');
  }
};

export const deleteScene = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;

    const sceneResult = await pool.query(
      'SELECT order_index FROM scenes WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (sceneResult.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' });
    }

    const orderIndex = sceneResult.rows[0].order_index;

    await pool.query('DELETE FROM scenes WHERE id = $1 AND project_id = $2', [id, projectId]);

    await pool.query(
      'UPDATE scenes SET order_index = order_index - 1 WHERE project_id = $1 AND order_index > $2',
      [projectId, orderIndex]
    );

    res.json({ message: 'Scene deleted successfully' });
  } catch (error) {
    return handleControllerError(error, res, 'Failed to delete scene');
  }
};

