import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/mockflow'),
  USE_MEMORY_STORE: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true' || process.env.NODE_ENV === 'test'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().default(120),
  MOCK_RATE_LIMIT_MAX: z.coerce.number().default(300),
  PUBLIC_BASE_URL: z.string().default('http://localhost:4000'),
  /**
   * Optional key protecting /api/mocks management routes.
   * Empty = open (local demos). Set in production / shared hosts.
   */
  MANAGEMENT_API_KEY: z.string().optional().default(''),
  /** Persist in-memory mocks to disk so restarts keep slugs (dev default on) */
  MEMORY_PERSIST: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v == null ? true : v === 'true')),
});

export const env = envSchema.parse(process.env);
