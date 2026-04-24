import { Pool } from 'pg';
import dotenv from 'dotenv';
import { loadEnv } from './env';

dotenv.config();
const env = loadEnv();

export const pool = new Pool({
  connectionString: env.dbUrl,
  max: Number.parseInt(process.env.DB_POOL_MAX || '20', 10),
  idleTimeoutMillis: Number.parseInt(process.env.DB_POOL_IDLE_TIMEOUT_MS || '30000', 10),
  connectionTimeoutMillis: Number.parseInt(process.env.DB_POOL_CONNECT_TIMEOUT_MS || '5000', 10),
  ssl: env.nodeEnv === 'production' ? { rejectUnauthorized: false } : false,
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

