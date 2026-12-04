import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)) })

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_URL: z.string().url().default('http://localhost:4000'),
  FRONTEND_URL: z.string().url().default('http://localhost:3000'),
  PERSISTENCE: z
    .enum(['json', 'postgres', 'mongodb', 'hybrid'])
    .default(process.env.NODE_ENV === 'test' ? 'json' : 'hybrid'),
  JSON_DATA_DIRECTORY: z.string().default('./src/database/json/data'),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/exampro_auth'),
  PGHOST: z.string().default('localhost'),
  PGPORT: z.coerce.number().int().default(5432),
  PGDATABASE: z.string().default('exampro'),
  PGUSER: z.string().default('postgres'),
  PGPASSWORD: z.string().default('postgres'),
  DATABASE_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().min(32).default('development-access-secret-change-me-123456789'),
  JWT_REFRESH_SECRET: z.string().min(32).default('development-refresh-secret-change-me-123456789'),
  JWT_ACCESS_TTL: z.string().default('15m'),
  JWT_REFRESH_TTL: z.string().default('7d'),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
})

const parsed = envSchema.safeParse(process.env)
if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`)
}

export const env = Object.freeze({
  ...parsed.data,
  cookieSecure: parsed.data.COOKIE_SECURE === 'true',
})
