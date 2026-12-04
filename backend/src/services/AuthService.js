import argon2 from 'argon2'
import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { env } from '../config/env.config.js'
import { ApiError } from '../utils/ApiError.js'
import { UserModel } from '../models/UserModel.js'

export function createAuthService(userRepository, database = null, refreshTokenRepository = null) {
  const createSession = async (user) => {
    const accessToken = jwt.sign(
      { sub: user.id, role: user.role, email: user.email },
      env.JWT_ACCESS_SECRET,
      { expiresIn: env.JWT_ACCESS_TTL, issuer: 'exampro-api' },
    )
    const refreshToken = crypto.randomBytes(48).toString('hex')
    const record = {
      id: crypto.randomUUID(),
      userId: user.id,
      tokenHash: crypto.createHash('sha256').update(refreshToken).digest('hex'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      revoked: false,
      createdAt: new Date().toISOString(),
    }

    if (refreshTokenRepository) {
      await refreshTokenRepository.create(record)
    } else if (database) {
      const records = await database.read('refresh-tokens')
      records.push(record)
      await database.write('refresh-tokens', records)
    }

    return { accessToken, refreshToken, user: UserModel.normalize(user) }
  }

  const register = async (dto) => {
    if (await userRepository.findByEmail(dto.email)) {
      throw new ApiError('An account already exists for this email', 409, 'CONFLICT')
    }
    const passwordHash = await argon2.hash(dto.password, { type: argon2.argon2id })
    const user = UserModel.create(dto, passwordHash)
    await userRepository.create(user)
    return createSession(user)
  }

  const login = async (dto) => {
    const user = await userRepository.findByEmail(dto.email)
    if (!user || user.status !== 'active') {
      throw new ApiError('Invalid email or password', 401, 'AUTHENTICATION_ERROR')
    }
    const isPasswordValid = await argon2.verify(user.passwordHash, dto.password)
    if (!isPasswordValid) {
      throw new ApiError('Invalid email or password', 401, 'AUTHENTICATION_ERROR')
    }
    return createSession(user)
  }

  const refresh = async (refreshToken) => {
    if (!refreshToken) throw new ApiError('Refresh session is invalid', 401, 'AUTHENTICATION_ERROR')
    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex')

    let record
    if (refreshTokenRepository) {
      record = await refreshTokenRepository.findByTokenHash(hash)
      if (!record || record.revoked || new Date(record.expiresAt).getTime() <= Date.now()) {
        throw new ApiError('Refresh session has expired', 401, 'AUTHENTICATION_ERROR')
      }
      const user = await userRepository.findById(record.userId)
      if (!user || user.status !== 'active') throw new ApiError('Account is unavailable', 401, 'AUTHENTICATION_ERROR')
      await refreshTokenRepository.revoke(hash)
      return createSession(user)
    } else if (database) {
      const records = await database.read('refresh-tokens')
      record = records.find((item) => item.tokenHash === hash)
      if (!record || record.revoked || new Date(record.expiresAt).getTime() <= Date.now()) {
        throw new ApiError('Refresh session has expired', 401, 'AUTHENTICATION_ERROR')
      }
      const user = await userRepository.findById(record.userId)
      if (!user || user.status !== 'active') throw new ApiError('Account is unavailable', 401, 'AUTHENTICATION_ERROR')
      record.revoked = true
      await database.write('refresh-tokens', records)
      return createSession(user)
    }

    throw new ApiError('Refresh session handler unavailable', 500, 'INTERNAL_ERROR')
  }

  const logout = async (refreshToken) => {
    if (!refreshToken) return
    const hash = crypto.createHash('sha256').update(refreshToken).digest('hex')
    if (refreshTokenRepository) {
      await refreshTokenRepository.revoke(hash)
    } else if (database) {
      const records = await database.read('refresh-tokens')
      const record = records.find((item) => item.tokenHash === hash)
      if (record) record.revoked = true
      await database.write('refresh-tokens', records)
    }
  }

  return { register, login, createSession, refresh, logout }
}
