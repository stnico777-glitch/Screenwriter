const parsePositiveInt = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const toBoolean = (value: string | undefined): boolean => value === 'true';

export interface AppEnv {
  port: number;
  nodeEnv: string;
  dbUrl: string;
  corsOrigin: string;
  requireSupabaseAuth: boolean;
  supabaseUrl?: string;
  allowLegacyAuth: boolean;
  allowLegacyJwt: boolean;
  jwtSecret?: string;
  rateLimitWindowMs: number;
  rateLimitMax: number;
}

export const loadEnv = (): AppEnv => {
  const env: AppEnv = {
    port: parsePositiveInt(process.env.PORT, 5000),
    nodeEnv: process.env.NODE_ENV || 'development',
    dbUrl: process.env.DB_URL || '',
    corsOrigin: process.env.CORS_ORIGIN || '*',
    requireSupabaseAuth: toBoolean(process.env.REQUIRE_SUPABASE_AUTH) || Boolean(process.env.SUPABASE_URL),
    supabaseUrl: process.env.SUPABASE_URL,
    allowLegacyAuth: toBoolean(process.env.ALLOW_LEGACY_AUTH),
    allowLegacyJwt: toBoolean(process.env.ALLOW_LEGACY_JWT),
    jwtSecret: process.env.JWT_SECRET,
    rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
    rateLimitMax: parsePositiveInt(process.env.RATE_LIMIT_MAX, 300),
  };

  if (!env.dbUrl) {
    throw new Error('DB_URL is required');
  }

  if (env.requireSupabaseAuth && !env.supabaseUrl) {
    throw new Error('SUPABASE_URL is required when REQUIRE_SUPABASE_AUTH=true');
  }

  if ((env.allowLegacyAuth || env.allowLegacyJwt) && !env.jwtSecret) {
    throw new Error('JWT_SECRET is required when legacy auth/jwt is enabled');
  }

  return env;
};
