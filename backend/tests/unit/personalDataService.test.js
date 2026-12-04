import test from 'node:test'
import assert from 'node:assert/strict'
import { createLectureProgressService } from '../../src/services/LectureProgressService.js'
import { createPracticeResponseService } from '../../src/services/PracticeResponseService.js'
import { createAnalyticsService } from '../../src/services/AnalyticsService.js'
import { createResultService } from '../../src/services/ResultService.js'

test('lecture progress is isolated per user and preserves fields omitted from an update', async () => {
  const records = []
  const repository = {
    findAll: async (filters) => records.filter((record) => Object.entries(filters).every(([key, value]) => record[key] === value)),
    create: async (record) => {
      records.push(record)
      return record
    },
    update: async (id, changes) => {
      const record = records.find((item) => item.id === id)
      Object.assign(record, changes)
      return record
    },
  }
  const service = createLectureProgressService(repository, {
    findById: async (id) => id === 'lecture-1' ? { id } : null,
  })

  await service.updateForUser('user-1', 'lecture-1', { progressSeconds: 120, completed: true })
  const updated = await service.updateForUser('user-1', 'lecture-1', { progressSeconds: 180 })

  assert.equal(updated.progressSeconds, 180)
  assert.equal(updated.completed, true)
  assert.equal((await service.listForUser('user-1')).length, 1)
  assert.deepEqual(await service.listForUser('user-2'), [])
})

test('practice response correctness is calculated from the stored question', async () => {
  const responses = []
  const service = createPracticeResponseService(
    {
      findAll: async (filters) => responses.filter((response) => response.userId === filters.userId),
      create: async (response) => {
        responses.push(response)
        return response
      },
    },
    {
      findById: async (id) => id === 'question-1'
        ? { id, options: ['A', 'B'], correctOptionIndex: 1 }
        : null,
    },
  )

  const response = await service.submitForUser('user-1', {
    questionId: 'question-1',
    selectedOptionIndex: 1,
  })

  assert.equal(response.isCorrect, true)
  assert.equal(response.userId, 'user-1')
  assert.equal((await service.listForUser('user-2')).length, 0)
  await assert.rejects(
    service.submitForUser('user-1', { questionId: 'question-1', selectedOptionIndex: 2 }),
    /Selected answer is not valid/,
  )
})

test('analytics calculates numeric accuracy correctly from PostgreSQL numeric strings', async () => {
  const service = createAnalyticsService(
    { findAll: async () => [{ status: 'submitted', userId: 'user-1' }] },
    { findAll: async () => [{ accuracy: '66.7' }, { accuracy: '83.3' }] },
  )

  const analytics = await service.getForUser('user-1')

  assert.equal(analytics.averageAccuracy, 75)
  assert.equal(analytics.mockTestsTaken, 1)
})

test('result lookup is scoped to the requesting user', async () => {
  const results = [
    { id: 'result-1', attemptId: 'attempt-1', userId: 'user-1' },
    { id: 'result-2', attemptId: 'attempt-1', userId: 'user-2' },
  ]
  const service = createResultService({
    findAll: async (filters) => results.filter((result) => Object.entries(filters).every(([key, value]) => result[key] === value)),
  })

  assert.equal((await service.getByAttempt('user-1', 'attempt-1')).id, 'result-1')
  await assert.rejects(service.getByAttempt('user-3', 'attempt-1'), /Result not found/)
})
