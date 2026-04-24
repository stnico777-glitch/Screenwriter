import jwt, { JwtPayload } from 'jsonwebtoken';
import { createRemoteJWKSet, jwtVerify, JWTPayload } from 'jose';

export interface VerifiedIdentity {
  userId: string;
  username?: string;
}

let cachedJwksUrl: string | null = null;
let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

const normalizeSupabaseUrl = (url: string): string => url.replace(/\/+$/, '');

const getSupabaseIssuer = (supabaseUrl: string): string => `${normalizeSupabaseUrl(supabaseUrl)}/auth/v1`;

const getSupabaseJwks = (supabaseUrl: string) => {
  const normalized = normalizeSupabaseUrl(supabaseUrl);
  const jwksUrl = `${normalized}/auth/v1/.well-known/jwks.json`;

  if (!cachedJwks || cachedJwksUrl !== jwksUrl) {
    cachedJwksUrl = jwksUrl;
    cachedJwks = createRemoteJWKSet(new URL(jwksUrl));
  }

  return cachedJwks;
};

const parseJwtPayload = (token: string): JWTPayload | null => {
  const segments = token.split('.');
  if (segments.length < 2) return null;

  try {
    const payload = Buffer.from(segments[1], 'base64url').toString('utf8');
    return JSON.parse(payload) as JWTPayload;
  } catch {
    return null;
  }
};

const mapSupabasePayload = (payload: JWTPayload): VerifiedIdentity => {
  const userId = payload.sub;
  if (!userId) {
    throw new Error('Supabase token missing subject');
  }

  const metadata = (payload.user_metadata ?? {}) as Record<string, unknown>;
  const username =
    typeof metadata.username === 'string'
      ? metadata.username
      : typeof payload.email === 'string'
        ? payload.email
        : undefined;

  return { userId, username };
};

const verifyLegacyToken = (token: string): VerifiedIdentity => {
  const jwtSecret = process.env.JWT_SECRET;
  const allowLegacyJwt = process.env.ALLOW_LEGACY_JWT === 'true';

  if (!allowLegacyJwt) {
    throw new Error('Legacy JWT verification is disabled');
  }

  if (!jwtSecret) {
    throw new Error('JWT_SECRET is required when ALLOW_LEGACY_JWT=true');
  }

  const decoded = jwt.verify(token, jwtSecret) as JwtPayload & {
    userId?: string | number;
    username?: string;
  };

  if (!decoded.userId) {
    throw new Error('Legacy token missing userId');
  }

  return {
    userId: String(decoded.userId),
    username: decoded.username,
  };
};

export const verifyAccessToken = async (token: string): Promise<VerifiedIdentity> => {
  const supabaseUrl = process.env.SUPABASE_URL;
  const payload = parseJwtPayload(token);
  const tokenIssuer = typeof payload?.iss === 'string' ? payload.iss : undefined;

  if (supabaseUrl) {
    const expectedIssuer = getSupabaseIssuer(supabaseUrl);
    if (tokenIssuer === expectedIssuer) {
      const audience = process.env.SUPABASE_JWT_AUDIENCE;
      const jwks = getSupabaseJwks(supabaseUrl);
      const verification = await jwtVerify(token, jwks, {
        issuer: expectedIssuer,
        ...(audience ? { audience } : {}),
      });

      return mapSupabasePayload(verification.payload);
    }
  }

  return verifyLegacyToken(token);
};
