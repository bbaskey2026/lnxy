import crypto from 'node:crypto'
import { ConflictError } from '../../../core/errors/ConflictError.js'
import { AuthenticationError } from '../../../core/errors/AuthenticationError.js'
import { Roles } from '../../../core/constants/roles.js'
import { env } from '../../../config/env.config.js'

export function createAuthService({ userRepository, passwordHasher, tokenService, jsonDatabase }) {
  const sanitizeUser = (user) => {
    const { passwordHash, refreshTokens, ...safeUser } = user
    return safeUser
  }

  const encodeRefreshToken = (record, userId) => (
    `${record.id}.${userId}.${Buffer.from(record.tokenHash).toString('base64url')}`
  )

  const createSession = async (user) => {
    const accessToken = tokenService.signAccessToken(user)
    const refreshRecord = tokenService.createRefreshTokenRecord(user.id)
    const refreshTokens = await jsonDatabase.read('refresh-tokens')
    refreshTokens.push(refreshRecord)
    await jsonDatabase.write('refresh-tokens', refreshTokens)

    return {
      accessToken,
      refreshToken: encodeRefreshToken(refreshRecord, user.id),
      user: sanitizeUser(user),
      refreshExpiresAt: refreshRecord.expiresAt,
    }
  }

  const register = async (dto) => {
    const existing = await userRepository.findByEmail(dto.email)
    if (existing) throw new ConflictError('An account already exists for this email')

    const user = {
      id: crypto.randomUUID(),
      name: dto.name,
      email: dto.email,
      passwordHash: await passwordHasher.hash(dto.password),
      role: Roles.STUDENT,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    await userRepository.create(user)
    return createSession(user)
  }

  const login = async (dto) => {
    const user = await userRepository.findByEmail(dto.email)
    if (!user || user.status !== 'active') throw new AuthenticationError('Invalid email or password')

    const passwordMatches = await passwordHasher.verify(user.passwordHash, dto.password)
    if (!passwordMatches) throw new AuthenticationError('Invalid email or password')
    return createSession(user)
  }

  const refresh = async (refreshToken) => {
    const parts = refreshToken?.split('.')
    if (!parts || parts.length !== 3) throw new AuthenticationError('Refresh session is invalid')
    const [recordId, userId] = parts
    const records = await jsonDatabase.read('refresh-tokens')
    const record = records.find((item) => item.id === recordId && item.userId === userId)
    if (!record || record.revoked || new Date(record.expiresAt).getTime() <= Date.now()) {
      throw new AuthenticationError('Refresh session has expired')
    }

    const user = await userRepository.findById(userId)
    if (!user || user.status !== 'active') throw new AuthenticationError('Account is unavailable')
    return createSession(user)
  }

  const logout = async (refreshToken) => {
    const recordId = refreshToken?.split('.')[0]
    if (!recordId) return
    const records = await jsonDatabase.read('refresh-tokens')
    const record = records.find((item) => item.id === recordId)
    if (record) record.revoked = true
    await jsonDatabase.write('refresh-tokens', records)
  }

  const cookieOptions = () => {
    return {
      httpOnly: true,
      secure: env.cookieSecure,
      sameSite: env.cookieSecure ? 'none' : 'lax',
      path: '/api/auth',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    }
  }

  return { sanitizeUser, encodeRefreshToken, createSession, register, login, refresh, logout, cookieOptions }
}
