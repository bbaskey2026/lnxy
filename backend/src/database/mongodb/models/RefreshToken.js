import mongoose from 'mongoose'

const RefreshTokenSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revoked: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret._id
        delete ret.__v
        return ret
      },
    },
  },
)

// Auto expire MongoDB documents after expiresAt has passed
RefreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const RefreshTokenMongoModel =
  mongoose.models.RefreshToken || mongoose.model('RefreshToken', RefreshTokenSchema)
