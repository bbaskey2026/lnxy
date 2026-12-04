import { ApiError } from '../utils/ApiError.js'
import { AttemptModel } from '../models/AttemptModel.js'
import { ResultModel } from '../models/ResultModel.js'

export function createAttemptService(attemptRepository, mockTestRepository, questionRepository, resultRepository) {
  const getOwnedAttempt = async (userId, attemptId) => {
    const attempt = await attemptRepository.findById(attemptId)
    if (!attempt || attempt.userId !== userId) throw new ApiError('Attempt not found', 404, 'NOT_FOUND')
    return attempt
  }

  return {
    start: async (userId, mockTestId) => {
      const test = await mockTestRepository.findById(mockTestId)
      if (!test) throw new ApiError('Mock test not found', 404, 'NOT_FOUND')
      if (!test.isActive) throw new ApiError('Mock test is not active', 409, 'CONFLICT')
      const activeAttempts = await attemptRepository.findAll({ userId, mockTestId, status: 'in_progress' })
      if (activeAttempts.length) return activeAttempts[0]
      return attemptRepository.create(AttemptModel.create({
        mockTestId,
        userId,
        durationSeconds: test.durationSeconds,
      }))
    },

    getActive: async (userId, mockTestId) => {
      const attempts = await attemptRepository.findAll({ userId, mockTestId, status: 'in_progress' })
      return attempts[0] ?? null
    },

    getById: (userId, attemptId) => getOwnedAttempt(userId, attemptId),

    saveAnswer: async (userId, attemptId, dto) => {
      const attempt = await getOwnedAttempt(userId, attemptId)
      if (attempt.status !== 'in_progress') throw new ApiError('Attempt is already submitted', 409, 'CONFLICT')
      const answers = attempt.answers ?? {}
      const reviewIds = attempt.reviewIds ?? []
      if (Object.hasOwn(dto, 'selectedOptionIndex')) {
        if (dto.selectedOptionIndex === null) delete answers[dto.questionId]
        else answers[dto.questionId] = dto.selectedOptionIndex
      }
      if (dto.markedForReview === true && !reviewIds.includes(dto.questionId)) reviewIds.push(dto.questionId)
      if (dto.markedForReview === false) {
        const index = reviewIds.indexOf(dto.questionId)
        if (index !== -1) reviewIds.splice(index, 1)
      }
      return attemptRepository.update(attemptId, {
        answers,
        reviewIds,
        ...(dto.timerSeconds === undefined ? {} : { timerSeconds: dto.timerSeconds }),
      })
    },

    saveTimer: async (userId, attemptId, timerSeconds) => {
      const attempt = await getOwnedAttempt(userId, attemptId)
      if (attempt.status !== 'in_progress') throw new ApiError('Attempt is already submitted', 409, 'CONFLICT')
      return attemptRepository.update(attemptId, { timerSeconds })
    },

    submit: async (userId, attemptId) => {
      const attempt = await getOwnedAttempt(userId, attemptId)
      if (attempt.status === 'submitted') {
        const result = resultRepository
          ? (await resultRepository.findAll({ attemptId, userId }))[0] ?? null
          : null
        if (result) return { attempt, result }
      }
      const test = await mockTestRepository.findById(attempt.mockTestId)
      if (!test) throw new ApiError('Mock test not found', 404, 'NOT_FOUND')
      const questions = await questionRepository.findAll()
      const testQuestions = questions.filter((question) => test.questionIds.includes(question.id))

      let correctCount = 0
      let incorrectCount = 0
      let unattemptedCount = 0
      testQuestions.forEach((question) => {
        const selected = attempt.answers[question.id]
        if (selected === undefined) unattemptedCount++
        else if (selected === question.correctOptionIndex) correctCount++
        else incorrectCount++
      })
      const obtainedMarks = correctCount * test.positiveMarks - incorrectCount * test.negativeMarks
      const totalMarks = testQuestions.length * test.positiveMarks
      const answeredCount = correctCount + incorrectCount
      const accuracy = answeredCount ? Number(((correctCount / answeredCount) * 100).toFixed(1)) : 0
      const timeConsumedSeconds = Math.max(0, test.durationSeconds - (attempt.timerSeconds ?? test.durationSeconds))

      const submitted = await attemptRepository.update(attemptId, {
        status: 'submitted',
        submittedAt: new Date().toISOString(),
      })
      const result = ResultModel.create({
        attemptId,
        userId,
        mockTestId: test.id,
        totalMarks,
        obtainedMarks: Number(obtainedMarks.toFixed(2)),
        correctCount,
        incorrectCount,
        unattemptedCount,
        accuracy,
        timeConsumedSeconds,
      })
      const savedResult = resultRepository ? await resultRepository.create(result) : result
      return {
        attempt: submitted,
        result: savedResult,
      }
    },
  }
}
