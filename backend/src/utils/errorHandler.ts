import { Response } from 'express';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const handleControllerError = (
  error: unknown,
  res: Response,
  defaultMessage: string
) => {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ error: error.message });
  }

  if (error && typeof error === 'object' && 'code' in error) {
    const pgError = error as { code: string; message?: string };
    if (pgError.code === '23505') {
      return res.status(400).json({ error: 'Conflict: duplicate entry' });
    }
    if (pgError.code === '23503') {
      return res.status(400).json({ error: 'Foreign key constraint violation' });
    }
  }

  console.error('Controller error:', error);
  return res.status(500).json({ error: defaultMessage });
};


