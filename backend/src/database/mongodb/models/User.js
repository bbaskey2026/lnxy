import mongoose from 'mongoose'

const UserSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['student', 'admin', 'super_admin', 'content_manager', 'instructor'],
      default: 'student',
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'suspended', 'inactive'],
      default: 'active',
      index: true,
    },
    targetExam: {
      type: String,
      default: null,
    },
    targetExams: {
      type: [String],
      default: [],
    },
    primaryTargetExam: {
      type: String,
      default: null,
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

export const UserMongoModel = mongoose.models.User || mongoose.model('User', UserSchema)
