import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateProductionTagRequest, UpdateProductionTagRequest } from '../types/productionTag';
import { buildUpdateQuery } from '../utils/queryBuilder';

export const getProductionTags = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;

    const result = await pool.query(
      `SELECT pt.*, 
              e.content as element_content,
              s.heading_text as scene_heading
       FROM production_tags pt
       LEFT JOIN elements e ON pt.element_id = e.id
       LEFT JOIN scenes s ON pt.scene_id = s.id
       WHERE pt.project_id = $1
       ORDER BY pt.tag_type, pt.description`,
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch production tags' });
  }
};

export const getProductionTagsByType = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { tagType } = req.params;

    const result = await pool.query(
      'SELECT * FROM production_tags WHERE project_id = $1 AND tag_type = $2 ORDER BY description',
      [projectId, tagType]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch production tags' });
  }
};

export const createProductionTag = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { element_id, scene_id, tag_type, description, notes }: CreateProductionTagRequest = req.body;

    if (!tag_type || !description) {
      return res.status(400).json({ error: 'Tag type and description are required' });
    }

    const result = await pool.query(
      'INSERT INTO production_tags (project_id, element_id, scene_id, tag_type, description, notes) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [projectId, element_id || null, scene_id || null, tag_type, description, notes || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create production tag' });
  }
};

export const updateProductionTag = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;
    const { tag_type, description, notes }: UpdateProductionTagRequest = req.body;
    const updates: Record<string, unknown> = {
      tag_type,
      description,
      notes
    };

    const { query, params } = buildUpdateQuery({
      table: 'production_tags',
      updates,
      where: {
        clause: 'WHERE id = $1 AND project_id = $2',
        params: [id, projectId]
      },
      returning: '*'
    });

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Production tag not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'No fields to update') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update production tag' });
  }
};

export const deleteProductionTag = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM production_tags WHERE id = $1 AND project_id = $2 RETURNING id',
      [id, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Production tag not found' });
    }

    res.json({ message: 'Production tag deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete production tag' });
  }
};

