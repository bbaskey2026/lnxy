import crypto from 'node:crypto'
import { ApiError } from '../utils/ApiError.js'

export function createCourseEnrollmentService(courseRepository, database = null, enrollmentRepository = null) {
  return {
    listForUser: async (userId) => {
      if (enrollmentRepository) {
        return enrollmentRepository.findAll({ userId })
      }
      const enrollments = await database.read('course-enrollments')
      return enrollments.filter((enrollment) => enrollment.userId === userId)
    },

    enroll: async (userId, courseId) => {
      const course = await courseRepository.findById(courseId)
      if (!course || course.isPublished === false) {
        throw new ApiError('Course not found', 404, 'NOT_FOUND')
      }

      if (enrollmentRepository) {
        const existing = (await enrollmentRepository.findAll({ userId, courseId }))[0]
        if (existing) return existing

        return enrollmentRepository.create({
          id: crypto.randomUUID(),
          userId,
          courseId,
          progress: 0,
          enrolledAt: new Date().toISOString(),
        })
      }

      const enrollments = await database.read('course-enrollments')
      const existing = enrollments.find((enrollment) => enrollment.userId === userId && enrollment.courseId === courseId)
      if (existing) return existing

      const enrollment = {
        id: crypto.randomUUID(),
        userId,
        courseId,
        progress: 0,
        enrolledAt: new Date().toISOString(),
      }
      enrollments.push(enrollment)
      await database.write('course-enrollments', enrollments)
      return enrollment
    },
  }
}
