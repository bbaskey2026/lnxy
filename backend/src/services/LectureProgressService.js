import crypto from 'node:crypto'
import { ApiError } from '../utils/ApiError.js'

export function createLectureProgressService(progressRepository, lectureRepository) {
  return {
    listForUser: (userId) => progressRepository.findAll({ userId }),
    updateForUser: async (userId, lectureId, changes) => {
      const lecture = await lectureRepository.findById(lectureId)
      if (!lecture) throw new ApiError('Lecture not found', 404, 'NOT_FOUND')

      const existing = (await progressRepository.findAll({ userId, lectureId }))[0]
      const progress = {
        progressSeconds: changes.progressSeconds ?? existing?.progressSeconds ?? 0,
        completed: changes.completed ?? existing?.completed ?? false,
      }

      if (typeof progressRepository.upsertForUser === 'function') {
        return progressRepository.upsertForUser(userId, lectureId, progress)
      }
      if (existing) return progressRepository.update(existing.id, progress)
      return progressRepository.create({
        id: crypto.randomUUID(),
        userId,
        lectureId,
        ...progress,
      })
    },
  }
}
