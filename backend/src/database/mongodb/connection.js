import mongoose from 'mongoose'
import dns from 'node:dns'
import { env } from '../../config/env.config.js'

let isConnected = false

// Ensure reliable DNS resolution for MongoDB Atlas SRV records on Windows networks
try {
  dns.setServers(['8.8.8.8', '1.1.1.1', '8.8.4.4'])
} catch {
  // Ignore if custom DNS cannot be set
}

/**
 * Builds and normalizes a production-ready MongoDB connection string.
 * - Replaces placeholders <db_username> and <db_password> with properly encoded credentials.
 * - Ensures a database name is specified (default: 'exampro_auth').
 * - Appends production parameters: retryWrites=true, w=majority, appName=Cluster0.
 */
export function buildProductionMongoUri(rawUri, config = {}) {
  if (!rawUri) return ''

  let uri = rawUri.trim()

  const username = config.username || env.MONGO_USER || ''
  const password = config.password || env.MONGO_PASSWORD || ''
  const database = config.database || 'exampro_auth'

  if (username && uri.includes('<db_username>')) {
    uri = uri.replace('<db_username>', encodeURIComponent(username))
  }
  if (password && uri.includes('<db_password>')) {
    uri = uri.replace('<db_password>', encodeURIComponent(password))
  }

  try {
    const parsed = new URL(uri)
    if (!parsed.pathname || parsed.pathname === '/') {
      parsed.pathname = `/${database}`
    }

    if (!parsed.searchParams.has('retryWrites')) {
      parsed.searchParams.set('retryWrites', 'true')
    }
    if (!parsed.searchParams.has('w')) {
      parsed.searchParams.set('w', 'majority')
    }
    if (!parsed.searchParams.has('appName')) {
      parsed.searchParams.set('appName', 'Cluster0')
    }

    return parsed.toString()
  } catch {
    if (!uri.includes('?') && !uri.endsWith('/')) {
      uri += `/${database}?retryWrites=true&w=majority&appName=Cluster0`
    }
    return uri
  }
}

/**
 * Redacts passwords from MongoDB URIs for safe logging.
 */
export function sanitizeMongoUri(uri) {
  if (!uri) return ''
  return uri.replace(/(mongodb(?:\+srv)?:\/\/[^:]+:)([^@]+)(@)/i, '$1*****$3')
}

export async function connectMongo(logger) {
  if (isConnected && mongoose.connection.readyState === 1) {
    return mongoose.connection
  }

  const productionUri = buildProductionMongoUri(env.MONGODB_URI)
  const safeUri = sanitizeMongoUri(productionUri)

  const connectionOptions = {
    maxPoolSize: 50,
    minPoolSize: 5,
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    family: 4,
    autoIndex: env.NODE_ENV !== 'production',
  }

  try {
    mongoose.set('strictQuery', true)

    mongoose.connection.on('error', (err) => {
      logger?.error({ err }, 'MongoDB connection error')
    })
    mongoose.connection.on('disconnected', () => {
      logger?.warn('MongoDB connection lost/disconnected')
      isConnected = false
    })
    mongoose.connection.on('reconnected', () => {
      logger?.info('MongoDB reconnected successfully')
      isConnected = true
    })

    await mongoose.connect(productionUri, connectionOptions)
    isConnected = true

    if (logger) {
      logger.info({ uri: safeUri }, 'Connected to MongoDB for User Auth')
    }

    return mongoose.connection
  } catch (error) {
    if (logger) {
      logger.error({ err: error, uri: safeUri }, 'Failed to connect to MongoDB')
    }
    throw error
  }
}

export async function disconnectMongo() {
  if (isConnected || mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
    isConnected = false
  }
}

export { mongoose }
