import argon2 from 'argon2'
import pino from 'pino'
import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { UserMongoModel } from '../src/database/mongodb/models/User.js'

const logger = pino({ level: 'info' })

async function reset() {
  await connectMongo(logger)
  const studentHash = await argon2.hash('student123')
  const adminHash = await argon2.hash('admin123')
  const instructorHash = await argon2.hash('instructor123')

  await UserMongoModel.updateOne({ email: 'aarav@example.com' }, { $set: { passwordHash: studentHash } })
  await UserMongoModel.updateOne({ email: 'admin@exampro.com' }, { $set: { passwordHash: adminHash } })
  await UserMongoModel.updateOne({ email: 'instructor@exampro.com' }, { $set: { passwordHash: instructorHash } })

  logger.info('Successfully updated user passwords in MongoDB Atlas!')
  await disconnectMongo()
}

reset().catch(console.error)
