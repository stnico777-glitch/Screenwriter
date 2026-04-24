import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateBeatBoardRequest, CreateBeatColumnRequest, CreateBeatRequest, UpdateBeatRequest, UpdateBeatColumnRequest } from '../types/beatBoard';

// Beat Board CRUD
export const getBeatBoard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;

    const board = await pool.query(
      'SELECT * FROM beat_boards WHERE project_id = $1 ORDER BY created_at ASC LIMIT 1',
      [projectId]
    );

    if (board.rows.length === 0) {
      return res.status(404).json({ error: 'Beat board not found' });
    }

    const columns = await pool.query(
      'SELECT * FROM beat_columns WHERE beat_board_id = $1 ORDER BY order_index ASC',
      [board.rows[0].id]
    );

    const beats = await pool.query(
      `SELECT b.*, s.heading_text as scene_heading
       FROM beats b
       LEFT JOIN scenes s ON b.linked_scene_id = s.id
       WHERE b.beat_board_id = $1
       ORDER BY b.column_id, b.order_index ASC`,
      [board.rows[0].id]
    );

    res.json({
      board: board.rows[0],
      columns: columns.rows,
      beats: beats.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch beat board' });
  }
};

export const createBeatBoard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { name }: CreateBeatBoardRequest = req.body;

    const existing = await pool.query(
      'SELECT * FROM beat_boards WHERE project_id = $1 ORDER BY created_at ASC LIMIT 1',
      [projectId]
    );

    if (existing.rows.length > 0) {
      return res.status(200).json(existing.rows[0]);
    }

    const result = await pool.query(
      'INSERT INTO beat_boards (project_id, name) VALUES ($1, $2) RETURNING *',
      [projectId, name || 'Main Board']
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create beat board' });
  }
};

// Beat Column CRUD
export const createBeatColumn = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { name, color, order_index }: CreateBeatColumnRequest = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Column name is required' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const board = await pool.query(
      'SELECT id FROM beat_boards WHERE project_id = $1 ORDER BY created_at ASC LIMIT 1',
      [projectId]
    );

    if (board.rows.length === 0) {
      return res.status(404).json({ error: 'Beat board not found' });
    }

    const maxOrder = await pool.query(
      'SELECT COALESCE(MAX(order_index), -1) + 1 as next_order FROM beat_columns WHERE beat_board_id = $1',
      [board.rows[0].id]
    );

    const result = await pool.query(
      'INSERT INTO beat_columns (beat_board_id, name, color, order_index) VALUES ($1, $2, $3, $4) RETURNING *',
      [board.rows[0].id, name, color || '#007bff', order_index !== undefined ? order_index : maxOrder.rows[0].next_order]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create beat column' });
  }
};

export const updateBeatColumn = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, id } = req.params;
    const { name, color, order_index }: UpdateBeatColumnRequest = req.body;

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

    if (name !== undefined) {
      updates.push(`name = $${paramCount++}`);
      values.push(name);
    }

    if (color !== undefined) {
      updates.push(`color = $${paramCount++}`);
      values.push(color);
    }

    if (order_index !== undefined) {
      updates.push(`order_index = $${paramCount++}`);
      values.push(order_index);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE beat_columns bc
       SET ${updates.join(', ')}
       WHERE bc.id = $${paramCount}
         AND EXISTS (
           SELECT 1
           FROM beat_boards bb
           WHERE bb.id = bc.beat_board_id
             AND bb.project_id = $${paramCount + 1}
         )
       RETURNING *`,
      [...values, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Beat column not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update beat column' });
  }
};

export const deleteBeatColumn = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, id } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const deleteResult = await pool.query(
      `DELETE FROM beat_columns bc
       WHERE bc.id = $1
         AND EXISTS (
           SELECT 1
           FROM beat_boards bb
           WHERE bb.id = bc.beat_board_id
             AND bb.project_id = $2
         )
       RETURNING bc.id`,
      [id, projectId]
    );

    if (deleteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Beat column not found' });
    }

    res.json({ message: 'Beat column deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete beat column' });
  }
};

// Beat CRUD
export const createBeat = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.params.projectId;
    const { column_id, title, description, color, order_index, linked_scene_id }: CreateBeatRequest = req.body;

    if (!title || !column_id) {
      return res.status(400).json({ error: 'Title and column_id are required' });
    }

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const maxOrder = await pool.query(
      'SELECT COALESCE(MAX(order_index), -1) + 1 as next_order FROM beats WHERE column_id = $1',
      [column_id]
    );

    const board = await pool.query(
      'SELECT id FROM beat_boards WHERE project_id = $1 ORDER BY created_at ASC LIMIT 1',
      [projectId]
    );

    if (board.rows.length === 0) {
      return res.status(404).json({ error: 'Beat board not found' });
    }

    const result = await pool.query(
      'INSERT INTO beats (beat_board_id, column_id, title, description, color, order_index, linked_scene_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [board.rows[0].id, column_id, title, description || null, color || '#ffffff', order_index !== undefined ? order_index : maxOrder.rows[0].next_order, linked_scene_id || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create beat' });
  }
};

export const updateBeat = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, id } = req.params;
    const { column_id, title, description, color, order_index, linked_scene_id }: UpdateBeatRequest = req.body;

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

    if (column_id !== undefined) {
      updates.push(`column_id = $${paramCount++}`);
      values.push(column_id);
    }

    if (title !== undefined) {
      updates.push(`title = $${paramCount++}`);
      values.push(title);
    }

    if (description !== undefined) {
      updates.push(`description = $${paramCount++}`);
      values.push(description);
    }

    if (color !== undefined) {
      updates.push(`color = $${paramCount++}`);
      values.push(color);
    }

    if (order_index !== undefined) {
      updates.push(`order_index = $${paramCount++}`);
      values.push(order_index);
    }

    if (linked_scene_id !== undefined) {
      updates.push(`linked_scene_id = $${paramCount++}`);
      values.push(linked_scene_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    values.push(id);

    const result = await pool.query(
      `UPDATE beats b
       SET ${updates.join(', ')}
       WHERE b.id = $${paramCount}
         AND EXISTS (
           SELECT 1
           FROM beat_boards bb
           WHERE bb.id = b.beat_board_id
             AND bb.project_id = $${paramCount + 1}
         )
       RETURNING *`,
      [...values, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update beat' });
  }
};

export const deleteBeat = async (req: AuthRequest, res: Response) => {
  try {
    const { projectId, id } = req.params;

    const projectCheck = await pool.query(
      'SELECT id FROM projects WHERE id = $1 AND user_id = $2',
      [projectId, req.userId]
    );

    if (projectCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const deleteResult = await pool.query(
      `DELETE FROM beats b
       WHERE b.id = $1
         AND EXISTS (
           SELECT 1
           FROM beat_boards bb
           WHERE bb.id = b.beat_board_id
             AND bb.project_id = $2
         )
       RETURNING b.id`,
      [id, projectId]
    );

    if (deleteResult.rows.length === 0) {
      return res.status(404).json({ error: 'Beat not found' });
    }

    res.json({ message: 'Beat deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete beat' });
  }
};

