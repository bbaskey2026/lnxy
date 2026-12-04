import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { MongoUserRepository } from '../src/repositories/mongodb/MongoUserRepository.js'
import { MongoRefreshTokenRepository } from '../src/repositories/mongodb/MongoRefreshTokenRepository.js'
import { createAuthService } from '../src/services/AuthService.js'

async function testDirect() {
  await connectMongo()
  const userRepo = new MongoUserRepository()
  const tokenRepo = new MongoRefreshTokenRepository()
  const authService = createAuthService(userRepo, null, tokenRepo)

  try {
    const session = await authService.login({ email: 'aarav@example.com', password: 'student123' })
    console.log('DIRECT LOGIN SUCCESSFUL!')
    console.log('USER:', session.user)
    console.log('ACCESS TOKEN:', session.accessToken?.slice(0, 30) + '...')
  } catch (err) {
    console.error('DIRECT LOGIN FAILED:', err)
  }

  await disconnectMongo()
}

testDirect().catch(console.error)
