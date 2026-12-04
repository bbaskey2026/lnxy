import pg from 'pg'
import { env } from '../../config/env.config.js'

const { Pool } = pg

let pool = null

export function getPostgresPool() {
  if (pool) return pool

  const config = env.DATABASE_URL
    ? { connectionString: env.DATABASE_URL }
    : {
        host: env.PGHOST,
        port: env.PGPORT,
        database: env.PGDATABASE,
        user: env.PGUSER,
        password: env.PGPASSWORD,
      }

  pool = new Pool({
    ...config,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  })

  return pool
}

export async function connectPostgres(logger) {
  const currentPool = getPostgresPool()
  try {
    const client = await currentPool.connect()
    client.release()
    if (logger) {
      logger.info('Connected to PostgreSQL database for Application Data')
    }
    return currentPool
  } catch (error) {
    if (logger) {
      logger.error({ err: error }, 'Failed to connect to PostgreSQL')
    }
    throw error
  }
}

export async function disconnectPostgres() {
  if (pool) {
    await pool.end()
    pool = null
  }
}
