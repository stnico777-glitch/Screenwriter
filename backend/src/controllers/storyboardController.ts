import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import OpenAI from 'openai';
import { buildUpdateQuery } from '../utils/queryBuilder';

export const getStoryboards = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;

    const result = await pool.query(
      `SELECT sb.*, s.heading_text as scene_heading
       FROM storyboards sb
       LEFT JOIN scenes s ON sb.scene_id = s.id
       WHERE sb.project_id = $1
       ORDER BY sb.scene_id, sb.created_at ASC`,
      [projectId]
    );

    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch storyboards' });
  }
};

export const getStoryboard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;

    const result = await pool.query(
      'SELECT * FROM storyboards WHERE id = $1 AND project_id = $2',
      [id, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Storyboard not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch storyboard' });
  }
};

export const createStoryboard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { scene_id, description, image_url } = req.body;

    if (!description) {
      return res.status(400).json({ error: 'Description is required' });
    }

    const result = await pool.query(
      'INSERT INTO storyboards (project_id, scene_id, description, image_url) VALUES ($1, $2, $3, $4) RETURNING *',
      [projectId, scene_id || null, description, image_url || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create storyboard' });
  }
};

export const updateStoryboard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;
    const { description, image_url } = req.body;
    const updates: Record<string, unknown> = {
      description,
      image_url
    };

    const { query, params } = buildUpdateQuery({
      table: 'storyboards',
      updates,
      where: {
        clause: 'WHERE id = $1 AND project_id = $2',
        params: [id, projectId]
      },
      returning: '*'
    });

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Storyboard not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    if (error instanceof Error && error.message === 'No fields to update') {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Failed to update storyboard' });
  }
};

export const deleteStoryboard = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { id } = req.params;

    const result = await pool.query(
      'DELETE FROM storyboards WHERE id = $1 AND project_id = $2 RETURNING id',
      [id, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Storyboard not found' });
    }

    res.json({ message: 'Storyboard deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete storyboard' });
  }
};

export const generateImage = async (req: AuthRequest, res: Response) => {
  try {
    const { description } = req.body;

    if (!description) {
      return res.status(400).json({ error: 'Description is required' });
    }

    // Check if OpenAI API key is configured
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ 
        error: 'Image generation not configured. Please set OPENAI_API_KEY environment variable.',
        image_url: `https://via.placeholder.com/512x512?text=${encodeURIComponent(description.substring(0, 20))}`
      });
    }

    try {
      // Initialize OpenAI client
      const openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });

      // Generate image using DALL-E
      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt: description,
        n: 1,
        size: '1024x1024',
        quality: 'standard',
      });

      const imageUrl = response.data?.[0]?.url;

      if (!imageUrl) {
        throw new Error('No image URL returned from OpenAI');
      }

      res.json({ 
        image_url: imageUrl
      });
    } catch (openaiError: any) {
      // Handle OpenAI-specific errors
      if (openaiError.status === 401) {
        return res.status(503).json({ 
          error: 'Invalid OpenAI API key. Please check your configuration.',
          image_url: `https://via.placeholder.com/512x512?text=${encodeURIComponent(description.substring(0, 20))}`
        });
      }
      
      if (openaiError.status === 429) {
        return res.status(503).json({ 
          error: 'OpenAI API rate limit exceeded. Please try again later.',
          image_url: `https://via.placeholder.com/512x512?text=${encodeURIComponent(description.substring(0, 20))}`
        });
      }

      // For other OpenAI errors, return placeholder but log the error
      console.error('OpenAI API error:', openaiError.message);
      res.json({ 
        image_url: `https://via.placeholder.com/512x512?text=${encodeURIComponent(description.substring(0, 20))}`,
        error: 'Failed to generate image. Using placeholder.',
        message: openaiError.message || 'Unknown error occurred'
      });
    }
  } catch (error: any) {
    console.error('Image generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate image',
      image_url: `https://via.placeholder.com/512x512?text=Error`
    });
  }
};

