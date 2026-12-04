import crypto from 'node:crypto'
import pino from 'pino'
import { PasswordHasher } from '../src/infrastructure/security/PasswordHasher.js'
import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { MongoUserRepository } from '../src/repositories/mongodb/MongoUserRepository.js'

const logger = pino({ level: 'info' })
const hasher = new PasswordHasher()

async function seedMongoUsers() {
  logger.info('Connecting to MongoDB Atlas to seed initial users...')
  await connectMongo(logger)
  const userRepo = new MongoUserRepository()

  const defaultUsers = [
    { name: 'Aarav Sharma', email: 'aarav@example.com', password: 'student123', role: 'student' },
    { name: 'Rohit Sharma', email: 'instructor@exampro.com', password: 'instructor123', role: 'instructor' },
    { name: 'Neha Admin', email: 'admin@exampro.com', password: 'admin123', role: 'admin' },
  ]

  for (const u of defaultUsers) {
    const existing = await userRepo.findByEmail(u.email)
    if (!existing) {
      await userRepo.create({
        id: crypto.randomUUID(),
        name: u.name,
        email: u.email,
        passwordHash: await hasher.hash(u.password),
        role: u.role,
        status: 'active',
      })
      logger.info({ email: u.email, role: u.role }, 'Created user in MongoDB Atlas')
    } else {
      logger.info({ email: u.email }, 'User already exists in MongoDB Atlas')
    }
  }

  const allUsers = await userRepo.findAll()
  logger.info({ totalUsers: allUsers.length }, 'MongoDB Atlas seeding complete')
  await disconnectMongo()
}

seedMongoUsers().catch((err) => {
  logger.error({ err }, 'Seeding failed')
  process.exit(1)
})
