import crypto from 'node:crypto'
import { RefreshTokenMongoModel } from '../../database/mongodb/models/RefreshToken.js'

export class MongoRefreshTokenRepository {
  async create(record) {
    const id = record.id || crypto.randomUUID()
    const doc = await RefreshTokenMongoModel.create({
      ...record,
      id,
    })
    return this._normalize(doc.toObject())
  }

  async findByTokenHash(tokenHash) {
    const doc = await RefreshTokenMongoModel.findOne({ tokenHash }).lean()
    return this._normalize(doc)
  }

  async revoke(tokenHash) {
    await RefreshTokenMongoModel.updateOne({ tokenHash }, { $set: { revoked: true } })
  }

  async revokeAllForUser(userId) {
    await RefreshTokenMongoModel.updateMany({ userId }, { $set: { revoked: true } })
  }

  _normalize(doc) {
    if (!doc) return null
    const { _id, __v, ...rest } = doc
    return {
      ...rest,
      expiresAt: rest.expiresAt instanceof Date ? rest.expiresAt.toISOString() : rest.expiresAt,
      createdAt: rest.createdAt instanceof Date ? rest.createdAt.toISOString() : rest.createdAt,
    }
  }
}
