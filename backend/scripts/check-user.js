import argon2 from 'argon2'
import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { MongoUserRepository } from '../src/repositories/mongodb/MongoUserRepository.js'

async function check() {
  await connectMongo()
  const repo = new MongoUserRepository()
  const user = await repo.findByEmail('aarav@example.com')
  console.log('USER:', user)
  const isMatch = await argon2.verify(user.passwordHash, 'student123')
  console.log('IS MATCH FOR student123:', isMatch)
  await disconnectMongo()
}

check().catch(console.error)
