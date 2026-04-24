interface UpdateOptions {
  table: string;
  updates: Record<string, unknown>;
  where: { clause: string; params: unknown[] };
  returning?: string;
}

export const buildUpdateQuery = (options: UpdateOptions) => {
  const { table, updates, where, returning } = options;
  const updateParts: string[] = [];
  const values: unknown[] = [];
  let paramCount = 1;

  Object.entries(updates).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      updateParts.push(`${key} = $${paramCount++}`);
      values.push(value);
    }
  });

  if (updateParts.length === 0) {
    throw new Error('No fields to update');
  }

  updateParts.push('updated_at = CURRENT_TIMESTAMP');
  
  // Build where clause with proper parameter numbering
  // Replace $1, $2, etc. in where clause with new parameter numbers
  let whereClause = where.clause;
  where.params.forEach((_, index) => {
    const oldParam = `$${index + 1}`;
    const newParam = `$${paramCount++}`;
    whereClause = whereClause.replace(new RegExp(`\\${oldParam}\\b`, 'g'), newParam);
  });

  let query = `UPDATE ${table} SET ${updateParts.join(', ')} ${whereClause}`;
  
  if (returning) {
    query += ` RETURNING ${returning}`;
  }

  return {
    query,
    params: [...values, ...where.params]
  };
};

