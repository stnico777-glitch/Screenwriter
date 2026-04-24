import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwtVerifier';

export interface AuthRequest extends Request {
  userId?: string;
  username?: string;
  projectId?: number;
}

const ALLOW_DEV_GUEST_ACCESS =
  process.env.COLLAB_ALLOW_DEV_ANON === 'true' ||
  (process.env.COLLAB_ALLOW_DEV_ANON !== 'false' && process.env.NODE_ENV !== 'production');

export const authenticateToken = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    if (ALLOW_DEV_GUEST_ACCESS) {
      req.userId = 'dev-anon';
      req.username = 'dev-anon';
      return next();
    }
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const identity = await verifyAccessToken(token);
    req.userId = identity.userId;
    req.username = identity.username;
    next();
  } catch {
    if (ALLOW_DEV_GUEST_ACCESS) {
      req.userId = 'dev-anon';
      req.username = 'dev-anon';
      return next();
    }
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

