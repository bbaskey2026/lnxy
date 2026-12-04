import test from 'node:test'
import assert from 'node:assert/strict'
import { createAttemptService } from '../../src/services/AttemptService.js'

const mockTest = {
  id: 'demo-mock-test',
  durationSeconds: 600,
  positiveMarks: 2,
  negativeMarks: 0.5,
  isActive: true,
  questionIds: ['question-1', 'question-2', 'question-3'],
}

function createRepositories() {
  const attempts = [{
    id: 'attempt-1',
    mockTestId: mockTest.id,
    userId: 'user-1',
    status: 'in_progress',
    answers: { 'question-1': 1, 'question-2': 0 },
    reviewIds: ['question-2'],
    timerSeconds: 300,
  }]
  const results = []
  const attemptRepository = {
    findAll: async (filters) => attempts.filter((attempt) => Object.entries(filters).every(([key, value]) => attempt[key] === value)),
    findById: async (id) => attempts.find((attempt) => attempt.id === id) ?? null,
    create: async (attempt) => {
      attempts.push(attempt)
      return attempt
    },
    update: async (id, changes) => {
      const attempt = attempts.find((item) => item.id === id)
      Object.assign(attempt, changes)
      return attempt
    },
  }
  const resultRepository = {
    findAll: async (filters) => results.filter((result) => Object.entries(filters).every(([key, value]) => result[key] === value)),
    create: async (result) => {
      results.push(result)
      return result
    },
  }
  const service = createAttemptService(
    attemptRepository,
    { findById: async (id) => id === mockTest.id ? mockTest : null },
    {
      findAll: async () => [
        { id: 'question-1', correctOptionIndex: 1 },
        { id: 'question-2', correctOptionIndex: 1 },
        { id: 'question-3', correctOptionIndex: 0 },
      ],
    },
    resultRepository,
  )

  return { service, attempts, results }
}

test('attempt answers and review state are saved and can be cleared', async () => {
  const { service, attempts } = createRepositories()

  await service.saveAnswer('user-1', 'attempt-1', {
    questionId: 'question-1',
    selectedOptionIndex: null,
    markedForReview: true,
    timerSeconds: 250,
  })

  assert.deepEqual(attempts[0].answers, { 'question-2': 0 })
  assert.deepEqual(attempts[0].reviewIds, ['question-2', 'question-1'])
  assert.equal(attempts[0].timerSeconds, 250)
})

test('attempt submission persists and returns a user-owned result idempotently', async () => {
  const { service, attempts, results } = createRepositories()

  const first = await service.submit('user-1', 'attempt-1')
  const second = await service.submit('user-1', 'attempt-1')

  assert.equal(first.result.correctCount, 1)
  assert.equal(first.result.incorrectCount, 1)
  assert.equal(first.result.unattemptedCount, 1)
  assert.equal(first.result.timeConsumedSeconds, 300)
  assert.equal(results.length, 1)
  assert.equal(second.result.id, first.result.id)
  assert.equal(attempts[0].status, 'submitted')
})
