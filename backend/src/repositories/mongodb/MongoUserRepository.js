import crypto from 'node:crypto'
import { UserMongoModel } from '../../database/mongodb/models/User.js'

export class MongoUserRepository {
  async findById(id) {
    const doc = await UserMongoModel.findOne({ id }).lean()
    if (!doc) return null
    return this._normalize(doc)
  }

  async findByEmail(email) {
    if (!email) return null
    const doc = await UserMongoModel.findOne({ email: email.toLowerCase() }).lean()
    if (!doc) return null
    return this._normalize(doc)
  }

  async findAll(filters = {}) {
    const query = {}
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        query[key] = value
      }
    }
    const docs = await UserMongoModel.find(query).lean()
    return docs.map((doc) => this._normalize(doc))
  }

  async create(record) {
    const id = record.id || crypto.randomUUID()
    const doc = await UserMongoModel.create({
      ...record,
      id,
    })
    return this._normalize(doc.toObject())
  }

  async update(id, changes) {
    const doc = await UserMongoModel.findOneAndUpdate(
      { id },
      { $set: changes },
      { new: true, lean: true },
    )
    if (!doc) return null
    return this._normalize(doc)
  }

  async delete(id) {
    const res = await UserMongoModel.deleteOne({ id })
    return res.deletedCount > 0
  }

  _normalize(doc) {
    if (!doc) return null
    const { _id, __v, ...rest } = doc
    const targetExams = Array.isArray(rest.targetExams)
      ? rest.targetExams
      : (rest.targetExam ? [rest.targetExam] : [])
    const primaryTargetExam = rest.primaryTargetExam ?? rest.targetExam ?? targetExams[0] ?? null
    return {
      ...rest,
      targetExams,
      primaryTargetExam,
      createdAt: rest.createdAt instanceof Date ? rest.createdAt.toISOString() : rest.createdAt,
      updatedAt: rest.updatedAt instanceof Date ? rest.updatedAt.toISOString() : rest.updatedAt,
    }
  }
}
