import { Response } from 'express';
import { pool } from '../config/database';
import { AuthRequest } from '../middleware/authMiddleware';
import { CreateElementRequest, UpdateElementRequest, Element, ReplaceSceneElementsRequest } from '../types/element';
import { autoExtractCharacters, updateCharacterLineCount } from '../utils/breakdownExtractor';
import { 
  isRevisionModeEnabled, 
  trackElementAdded, 
  trackElementModified, 
  trackElementDeleted 
} from '../utils/revisionTracker';
import { handleControllerError } from '../utils/errorHandler';
import { buildUpdateQuery } from '../utils/queryBuilder';

const SCENE_CHECKSUM_HEADER = 'x-scene-elements-checksum';

const normalizeIfMatch = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (trimmed === '*') return '*';
  let normalized = trimmed;
  if (normalized.startsWith('W/')) normalized = normalized.slice(2);
  normalized = normalized.replace(/^"(.+)"$/, '$1');
  return normalized || undefined;
};

const computeSceneChecksum = (
  rows: Array<{ order_index: number; type: string; content: string | null | undefined }>
): string => {
  const normalized = [...rows]
    .sort((a, b) => a.order_index - b.order_index)
    .map((row) => [row.order_index, row.type, (row.content ?? '').trim()]);
  return Buffer.from(JSON.stringify(normalized), 'utf8').toString('base64');
};

export const getElements = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { sceneId } = req.params;

    const sceneCheck = await pool.query(
      'SELECT id FROM scenes WHERE id = $1 AND project_id = $2',
      [sceneId, projectId]
    );

    if (sceneCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' });
    }

    const result = await pool.query(
      'SELECT * FROM elements WHERE scene_id = $1 ORDER BY order_index ASC',
      [sceneId]
    );

    res.setHeader(SCENE_CHECKSUM_HEADER, computeSceneChecksum(result.rows));
    res.json(result.rows);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to fetch elements');
  }
};

export const getElement = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { sceneId, id } = req.params;

    const result = await pool.query(
      'SELECT e.* FROM elements e JOIN scenes s ON e.scene_id = s.id WHERE e.id = $1 AND e.scene_id = $2 AND s.project_id = $3',
      [id, sceneId, projectId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Element not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to fetch element');
  }
};

export const createElement = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { sceneId } = req.params;
    const { type, content, character_id, parenthetical, extension, transition, order_index }: CreateElementRequest = req.body;

    if (!type || !content) {
      return res.status(400).json({ error: 'Type and content are required' });
    }

    const sceneCheck = await pool.query(
      'SELECT id FROM scenes WHERE id = $1 AND project_id = $2',
      [sceneId, projectId]
    );

    if (sceneCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' });
    }

    let finalOrderIndex = order_index;
    if (finalOrderIndex === undefined) {
      const maxOrderResult = await pool.query(
        'SELECT COALESCE(MAX(order_index), -1) + 1 as next_index FROM elements WHERE scene_id = $1',
        [sceneId]
      );
      finalOrderIndex = maxOrderResult.rows[0].next_index;
    } else {
      await pool.query(
        'UPDATE elements SET order_index = order_index + 1 WHERE scene_id = $1 AND order_index >= $2',
        [sceneId, finalOrderIndex]
      );
    }

    let finalCharacterId = character_id;
    
    if (type === 'CHARACTER' && !finalCharacterId) {
      await autoExtractCharacters(Number(projectId), content, type);
      const characterResult = await pool.query(
        'SELECT id FROM characters WHERE project_id = $1 AND UPPER(name) = $2',
        [projectId, content.trim().toUpperCase()]
      );
      if (characterResult.rows.length > 0) {
        finalCharacterId = characterResult.rows[0].id;
      }
    }

    const result = await pool.query(
      'INSERT INTO elements (scene_id, order_index, type, content, character_id, parenthetical, extension, transition) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
      [sceneId, finalOrderIndex, type, content, finalCharacterId || null, parenthetical || null, extension || null, transition || null]
    );

    if (type === 'DIALOGUE' && finalCharacterId) {
      await updateCharacterLineCount(finalCharacterId);
    }

    const newElement: Element = result.rows[0];

    // Track revision if revision mode is enabled
    const revisionEnabled = await isRevisionModeEnabled(Number(projectId));
    if (revisionEnabled) {
      await trackElementAdded(
        Number(projectId),
        Number(sceneId),
        newElement,
        req.userId
      );
    }

    res.status(201).json(newElement);
  } catch (error) {
    return handleControllerError(error, res, 'Failed to create element');
  }
};

export const updateElement = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { sceneId, id } = req.params;
    const { type, content, character_id, parenthetical, extension, transition, order_index }: UpdateElementRequest = req.body;

    const updates: Record<string, unknown> = {};

    // Get old element for revision tracking and order_index handling
    const oldElementResult = await pool.query(
      'SELECT * FROM elements WHERE id = $1 AND scene_id = $2',
      [id, sceneId]
    );

    if (oldElementResult.rows.length === 0) {
      return res.status(404).json({ error: 'Element not found' });
    }

    const oldElement: Element = oldElementResult.rows[0];

    // Handle order_index changes separately (complex logic)
    if (order_index !== undefined && order_index !== oldElement.order_index) {
      const oldIndex = oldElement.order_index;
      const newIndex = order_index;

      if (newIndex > oldIndex) {
        await pool.query(
          'UPDATE elements SET order_index = order_index - 1 WHERE scene_id = $1 AND order_index > $2 AND order_index <= $3',
          [sceneId, oldIndex, newIndex]
        );
      } else {
        await pool.query(
          'UPDATE elements SET order_index = order_index + 1 WHERE scene_id = $1 AND order_index >= $2 AND order_index < $3',
          [sceneId, newIndex, oldIndex]
        );
      }
      updates.order_index = newIndex;
    }

    // Add other fields to updates
    if (type !== undefined) updates.type = type;
    if (content !== undefined) updates.content = content;
    if (character_id !== undefined) updates.character_id = character_id;
    if (parenthetical !== undefined) updates.parenthetical = parenthetical;
    if (extension !== undefined) updates.extension = extension;
    if (transition !== undefined) updates.transition = transition;

    // Use query builder for the update
    const { query, params } = buildUpdateQuery({
      table: 'elements',
      updates,
      where: {
        clause: 'WHERE id = $1 AND scene_id = $2',
        params: [String(id), String(sceneId)]
      },
      returning: '*'
    });

    const result = await pool.query(query, params);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Element not found' });
    }

    const updatedElement: Element = result.rows[0];

    // Track revision if revision mode is enabled
    const revisionEnabled = await isRevisionModeEnabled(Number(projectId));
    if (revisionEnabled) {
      await trackElementModified(
        Number(projectId),
        Number(sceneId),
        oldElement,
        updatedElement,
        req.userId
      );
    }
    
    if (updatedElement.type === 'CHARACTER' && updatedElement.content && !updatedElement.character_id) {
      await autoExtractCharacters(Number(projectId), updatedElement.content, updatedElement.type);
    }

    if (updatedElement.type === 'DIALOGUE' && updatedElement.character_id) {
      await updateCharacterLineCount(updatedElement.character_id);
    }

    res.json(updatedElement);
  } catch (error) {
    if (error instanceof Error && error.message === 'No fields to update') {
      return res.status(400).json({ error: error.message });
    }
    return handleControllerError(error, res, 'Failed to update element');
  }
};

export const replaceSceneElements = async (req: AuthRequest, res: Response) => {
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    const projectId = Number(req.params.projectId);
    const sceneId = Number(req.params.sceneId);
    const { elements: items } = req.body as ReplaceSceneElementsRequest;
    const expectedChecksum =
      normalizeIfMatch(req.header('if-match')) ||
      normalizeIfMatch(req.header('x-scene-elements-if-match'));

    if (!Array.isArray(items)) {
      return res.status(400).json({ error: 'elements array is required' });
    }
    const sceneCheck = await pool.query(
      'SELECT id FROM scenes WHERE id = $1 AND project_id = $2',
      [sceneId, projectId]
    );
    if (sceneCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Scene not found' });
    }

    const currentRowsResult = await client.query(
      'SELECT order_index, type, content FROM elements WHERE scene_id = $1 ORDER BY order_index ASC',
      [sceneId]
    );
    const currentChecksum = computeSceneChecksum(currentRowsResult.rows);

    if (expectedChecksum && expectedChecksum !== '*' && expectedChecksum !== currentChecksum) {
      res.setHeader(SCENE_CHECKSUM_HEADER, currentChecksum);
      return res.status(409).json({
        error: 'Scene elements changed on server. Refresh required before retry.',
        code: 'SCENE_ELEMENTS_CONFLICT',
        currentChecksum,
      });
    }

    const normalized = items
      .map((el, index) => ({
        ...el,
        content: (el.content ?? '').trim(),
        order_index: Number.isFinite(el.order_index) ? Number(el.order_index) : index,
        __originalIndex: index,
      }))
      .sort((a, b) =>
        a.order_index === b.order_index
          ? a.__originalIndex - b.__originalIndex
          : a.order_index - b.order_index
      )
      .map((el, index) => ({ ...el, order_index: index }));

    await client.query('BEGIN');
    transactionStarted = true;
    await client.query('DELETE FROM elements WHERE scene_id = $1', [sceneId]);

    const withCharIds: (typeof normalized[0] & { character_id?: number })[] = normalized.map((el) => ({ ...el }));
    for (let i = 0; i < withCharIds.length; i++) {
      const el = withCharIds[i];
      const content = (el.content ?? '').trim();
      if (el.type === 'CHARACTER' && content) {
        await autoExtractCharacters(projectId, content, el.type);
        const charRow = await client.query(
          'SELECT id FROM characters WHERE project_id = $1 AND UPPER(name) = $2',
          [projectId, content.toUpperCase()]
        );
        el.character_id = charRow.rows[0]?.id;
      }
    }

    const inserted: Element[] = [];
    for (let i = 0; i < withCharIds.length; i++) {
      const el = withCharIds[i];
      const content = (el.content ?? '').trim();
      const result = await client.query(
        `INSERT INTO elements (scene_id, order_index, type, content, character_id, parenthetical, extension, transition)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [
          sceneId,
          el.order_index,
          el.type,
          content,
          el.character_id ?? null,
          el.parenthetical ?? null,
          el.extension ?? null,
          el.transition ?? null,
        ]
      );
      const row = result.rows[0];
      inserted.push(row);
      if (row.type === 'DIALOGUE' && row.character_id) {
        await updateCharacterLineCount(row.character_id);
      }
    }

    await client.query('COMMIT');
    transactionStarted = false;
    inserted.sort((a, b) => a.order_index - b.order_index);
    const checksum = computeSceneChecksum(inserted);
    res.setHeader(SCENE_CHECKSUM_HEADER, checksum);
    res.json(inserted);
  } catch (error) {
    if (transactionStarted) {
      await client.query('ROLLBACK');
    }
    return handleControllerError(error, res, 'Failed to replace scene elements');
  } finally {
    client.release();
  }
};

export const deleteElement = async (req: AuthRequest, res: Response) => {
  try {
    const projectId = req.projectId || req.params.projectId;
    const { sceneId, id } = req.params;

    const elementResult = await pool.query(
      'SELECT * FROM elements WHERE id = $1 AND scene_id = $2',
      [id, sceneId]
    );

    if (elementResult.rows.length === 0) {
      return res.status(404).json({ error: 'Element not found' });
    }

    const elementToDelete: Element = elementResult.rows[0];
    const orderIndex = elementToDelete.order_index;

    // Track revision if revision mode is enabled (before deletion)
    const revisionEnabled = await isRevisionModeEnabled(Number(projectId));
    if (revisionEnabled) {
      await trackElementDeleted(
        Number(projectId),
        Number(sceneId),
        elementToDelete,
        req.userId
      );
    }

    await pool.query('DELETE FROM elements WHERE id = $1 AND scene_id = $2', [String(id), String(sceneId)]);

    await pool.query(
      'UPDATE elements SET order_index = order_index - 1 WHERE scene_id = $1 AND order_index > $2',
      [sceneId, orderIndex]
    );

    res.json({ message: 'Element deleted successfully' });
  } catch (error) {
    return handleControllerError(error, res, 'Failed to delete element');
  }
};

