import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateIndexCardRequest, UpdateIndexCardRequest } from '../types/indexCard';

export const getIndexCards = async (req: AuthRequest, res: Response) => {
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
      'SELECT * FROM index_cards WHERE project_id = $1 ORDER BY order_index ASC',
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch index cards' });
  }
};

export const createIndexCard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.projectId;
    const { title, content, linked_scene_id, order_index }: CreateIndexCardRequest = req.body;

    if (!title) {
      return res.status(400).json({ error: 'Title is required' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    let finalOrderIndex = order_index;
    if (finalOrderIndex === undefined) {
      const maxOrderResult = await pool.query(
        'SELECT COALESCE(MAX(order_index), -1) + 1 as next_index FROM index_cards WHERE project_id = $1',
        [projectId]
      );
      finalOrderIndex = maxOrderResult.rows[0].next_index;
    } else {
      await pool.query(
        'UPDATE index_cards SET order_index = order_index + 1 WHERE project_id = $1 AND order_index >= $2',
        [projectId, finalOrderIndex]
      );
    }

    const result = await pool.query(
      'INSERT INTO index_cards (project_id, order_index, title, content, linked_scene_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [projectId, finalOrderIndex, title, content || null, linked_scene_id || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Index card order index conflict' });
    }
    res.status(500).json({ error: 'Failed to create index card' });
  }
};

export const updateIndexCard = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, id } = req.params;
    const { title, content, linked_scene_id, order_index }: UpdateIndexCardRequest = req.body;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramCount = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramCount++}`);
      values.push(title);
    }

    if (content !== undefined) {
      updates.push(`content = $${paramCount++}`);
      values.push(content);
    }

    if (linked_scene_id !== undefined) {
      updates.push(`linked_scene_id = $${paramCount++}`);
      values.push(linked_scene_id);
    }

    if (order_index !== undefined) {
      const currentCard = await pool.query(
        'SELECT order_index FROM index_cards WHERE id = $1 AND project_id = $2',
        [id, projectId]
      );

      if (currentCard.rows.length === 0) {
        return res.status(404).json({ error: 'Index card not found' });
      }

      const oldIndex = currentCard.rows[0].order_index;
      const newIndex = order_index;

      if (oldIndex !== newIndex) {
        if (newIndex > oldIndex) {
          await pool.query(
            'UPDATE index_cards SET order_index = order_index - 1 WHERE project_id = $1 AND order_index > $2 AND order_index <= $3',
            [projectId, oldIndex, newIndex]
          );
        } else {
          await pool.query(
            'UPDATE index_cards SET order_index = order_index + 1 WHERE project_id = $1 AND order_index >= $2 AND order_index < $3',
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
      `UPDATE index_cards SET ${updates.join(', ')} WHERE id = $${paramCount++} AND project_id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Index card not found' });
    }

    res.json(result.rows[0]);
  } catch (error: any) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Index card order index conflict' });
    }
    res.status(500).json({ error: 'Failed to update index card' });
  }
};

export const deleteIndexCard = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, id } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const cardResult = await pool.query(
      'SELECT order_index FROM index_cards WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (cardResult.rows.length === 0) {
      return res.status(404).json({ error: 'Index card not found' });
    }

    const orderIndex = cardResult.rows[0].order_index;

    await pool.query('DELETE FROM index_cards WHERE id = $1 AND project_id = $2', [id, projectId]);

    await pool.query(
      'UPDATE index_cards SET order_index = order_index - 1 WHERE project_id = $1 AND order_index > $2',
      [projectId, orderIndex]
    );

    res.json({ message: 'Index card deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete index card' });
  }
};

