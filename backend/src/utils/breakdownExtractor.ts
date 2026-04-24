import { pool } from '../config/database';

export const extractCharactersFromElements = async (projectId: number) => {
  const result = await pool.query(
    `SELECT DISTINCT e.character_id, c.name, c.id
     FROM elements e
     JOIN characters c ON e.character_id = c.id
     WHERE c.project_id = $1 AND e.type = 'DIALOGUE'
     ORDER BY c.name`,
    [projectId]
  );

  return result.rows;
};

export const extractLocationsFromScenes = async (projectId: number) => {
  const result = await pool.query(
    `SELECT DISTINCT s.location_id, l.name, l.id, COUNT(s.id) as scene_count
     FROM scenes s
     JOIN locations l ON s.location_id = l.id
     WHERE l.project_id = $1
     GROUP BY l.id, l.name
     ORDER BY l.name`,
    [projectId]
  );

  return result.rows;
};

export const autoExtractCharacters = async (projectId: number, elementContent: string, elementType: string) => {
  if (elementType !== 'CHARACTER') {
    return;
  }

  const characterName = elementContent.trim().toUpperCase();
  
  if (!characterName) {
    return;
  }

  const existing = await pool.query(
    'SELECT id FROM characters WHERE project_id = $1 AND UPPER(name) = $2',
    [projectId, characterName]
  );

  if (existing.rows.length === 0) {
    await pool.query(
      'INSERT INTO characters (project_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [projectId, elementContent.trim()]
    );
  }
};

export const autoExtractLocations = async (projectId: number, sceneHeading: string) => {
  if (!sceneHeading) {
    return;
  }

  const headingUpper = sceneHeading.toUpperCase();
  const intMatch = headingUpper.match(/^(INT\.|EXT\.|INT\.\/EXT\.)\s+(.+?)(\s+-\s+|$)/);
  
  if (intMatch && intMatch[2]) {
    const locationName = intMatch[2].trim();
    
    if (locationName) {
      const existing = await pool.query(
        'SELECT id FROM locations WHERE project_id = $1 AND UPPER(name) = $2',
        [projectId, locationName.toUpperCase()]
      );

      if (existing.rows.length === 0) {
        const locationResult = await pool.query(
          'INSERT INTO locations (project_id, name) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING id',
          [projectId, locationName]
        );

        if (locationResult.rows.length > 0) {
          return locationResult.rows[0].id;
        }
      } else {
        return existing.rows[0].id;
      }
    }
  }

  return null;
};

export const updateCharacterLineCount = async (characterId: number) => {
  await pool.query(
    `UPDATE characters 
     SET line_count = (
       SELECT COUNT(*) 
       FROM elements 
       WHERE character_id = $1 AND type = 'DIALOGUE'
     )
     WHERE id = $1`,
    [characterId]
  );
};

export const updateLocationSceneCount = async (locationId: number) => {
  await pool.query(
    `UPDATE locations 
     SET scene_count = (
       SELECT COUNT(*) 
       FROM scenes 
       WHERE location_id = $1
     )
     WHERE id = $1`,
    [locationId]
  );
};

