import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateNoteRequest, UpdateNoteRequest } from '../types/note';
import { buildUpdateQuery } from '../utils/queryBuilder';

export const getNotes = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;

    const result = await pool.query(
      'SELECT * FROM notes WHERE project_id = $1 ORDER BY created_at DESC',
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
};

export const createNote = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { element_id, scene_id, content, is_highlight }: CreateNoteRequest = req.body;

    if (!content) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const result = await pool.query(
      'INSERT INTO notes (project_id, element_id, scene_id, content, is_highlight) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [projectId, element_id || null, scene_id || null, content, is_highlight || false]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create note' });
  }
};

export const updateNote = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;
    const { content, is_highlight }: UpdateNoteRequest = req.body;
    const updates: Record<string, unknown> = {
      content,
      is_highlight
    };

    const { query, params } = buildUpdateQuery({
      table: 'notes',
      updates,
      where: {
        clause: 'WHERE id = $1 AND project_id = $2',
        params: [id, projectId]
      },
      returning: '*'
    });

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'No fields to update') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update note' });
  }
};

export const deleteNote = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM notes WHERE id = $1 AND project_id = $2 RETURNING id',
      [id, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Note not found' });
    }

    res.json({ message: 'Note deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete note' });
  }
};

