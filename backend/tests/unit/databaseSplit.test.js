import test from 'node:test'
import assert from 'node:assert/strict'
import { MongoUserRepository } from '../../src/repositories/mongodb/MongoUserRepository.js'
import { MongoRefreshTokenRepository } from '../../src/repositories/mongodb/MongoRefreshTokenRepository.js'
import {
  buildProductionMongoUri,
  sanitizeMongoUri,
} from '../../src/database/mongodb/connection.js'
import {
  PostgresRepository,
  PostgresExamRepository,
  PostgresQuestionRepository,
  PostgresMockTestRepository,
  PostgresBookmarkRepository,
  PostgresNoteRepository,
} from '../../src/repositories/postgres/index.js'
import { createAuthService } from '../../src/services/AuthService.js'
import { createBookmarkService } from '../../src/services/BookmarkService.js'
import { BookmarkController } from '../../src/controllers/BookmarkController.js'

test('buildProductionMongoUri embeds credentials and production options', () => {
  const raw = 'mongodb+srv://<db_username>:<db_password>@cluster0.kfxe31d.mongodb.net/'
  const formatted = buildProductionMongoUri(raw, {
    username: 'example_db_user',
    password: 'example-db-password',
    database: 'exampro_auth',
  })

  assert.match(formatted, /example_db_user:example-db-password@cluster0\.kfxe31d\.mongodb\.net\/exampro_auth/)
  assert.match(formatted, /retryWrites=true/)
  assert.match(formatted, /w=majority/)
  assert.match(formatted, /appName=Cluster0/)
})

test('sanitizeMongoUri redacts password from log output', () => {
  const uri = 'mongodb+srv://example_db_user:example-db-password@cluster0.kfxe31d.mongodb.net/exampro_auth'
  const sanitized = sanitizeMongoUri(uri)
  assert.equal(sanitized, 'mongodb+srv://example_db_user:*****@cluster0.kfxe31d.mongodb.net/exampro_auth')
  assert.ok(!sanitized.includes('example-db-password'))
})

test('MongoUserRepository and MongoRefreshTokenRepository are defined and implement required auth methods', () => {
  const userRepo = new MongoUserRepository()
  assert.equal(typeof userRepo.findById, 'function')
  assert.equal(typeof userRepo.findByEmail, 'function')
  assert.equal(typeof userRepo.findAll, 'function')
  assert.equal(typeof userRepo.create, 'function')
  assert.equal(typeof userRepo.update, 'function')
  assert.equal(typeof userRepo.delete, 'function')

  const tokenRepo = new MongoRefreshTokenRepository()
  assert.equal(typeof tokenRepo.create, 'function')
  assert.equal(typeof tokenRepo.findByTokenHash, 'function')
  assert.equal(typeof tokenRepo.revoke, 'function')
})

test('PostgresRepository correctly formats columns to snake_case and rows to camelCase', () => {
  const dummyPool = { query: async () => ({ rows: [] }) }
  const repo = new PostgresRepository(dummyPool, 'exams')

  const row = repo._toRow({
    id: 'exam-1',
    totalMarks: 200,
    durationMinutes: 60,
    syllabus: ['Math', 'English'],
  })

  assert.equal(row.id, 'exam-1')
  assert.equal(row.total_marks, 200)
  assert.equal(row.duration_minutes, 60)
  assert.equal(row.syllabus, JSON.stringify(['Math', 'English']))

  const obj = repo._fromRow({
    id: 'exam-1',
    total_marks: 200,
    duration_minutes: 60,
    syllabus: JSON.stringify(['Math', 'English']),
  })

  assert.equal(obj.id, 'exam-1')
  assert.equal(obj.totalMarks, 200)
  assert.equal(obj.durationMinutes, 60)
  assert.deepEqual(obj.syllabus, ['Math', 'English'])
})

test('PostgresQuestionRepository maps correct option indices to the schema column', () => {
  const repository = new PostgresQuestionRepository({ query: async () => ({ rows: [] }) })

  const row = repository._toRow({ id: 'question-1', correctOptionIndex: 2 })
  const question = repository._fromRow({ id: 'question-1', correct_option_id: '2' })

  assert.equal(row.correct_option_id, '2')
  assert.equal('correct_option_index' in row, false)
  assert.equal(question.correctOptionIndex, 2)
})

test('PostgresMockTestRepository maps question IDs to and from the schema JSON column', () => {
  const repository = new PostgresMockTestRepository({ query: async () => ({ rows: [] }) })

  const row = repository._toRow({ id: 'test-1', questionIds: ['question-1'] })
  const testRecord = repository._fromRow({ id: 'test-1', questions: ['question-1'] })

  assert.deepEqual(JSON.parse(row.questions), ['question-1'])
  assert.equal('question_ids' in row, false)
  assert.deepEqual(testRecord.questionIds, ['question-1'])
})

test('Postgres user-owned repositories expose user-filtered lookups', async () => {
  const repositoryStub = { query: async () => ({ rows: [] }) }
  const bookmarkRepository = new PostgresBookmarkRepository(repositoryStub)
  const noteRepository = new PostgresNoteRepository(repositoryStub)
  bookmarkRepository.findAll = async (filters) => filters
  noteRepository.findAll = async (filters) => filters

  assert.deepEqual(await bookmarkRepository.findByUser('user-1'), { userId: 'user-1' })
  assert.deepEqual(await noteRepository.findByUser('user-1'), { userId: 'user-1' })
})

test('BookmarkService lists only the requested user bookmarks', async () => {
  const userId = 'user-1'
  const expected = [{ id: 'bookmark-1', userId, entityType: 'question', entityId: 'question-1' }]
  const service = createBookmarkService({
    findByUser: async (requestedUserId) => requestedUserId === userId ? expected : [],
  })

  assert.deepEqual(await service.listForUser(userId), expected)
  assert.deepEqual(await service.listForUser('another-user'), [])
})

test('BookmarkController returns the authenticated user bookmarks', async () => {
  const expected = [{ id: 'bookmark-1', entityType: 'question', entityId: 'question-1' }]
  const controller = new BookmarkController({
    listForUser: async (userId) => userId === 'user-1' ? expected : [],
  })
  let responseBody

  await controller.list({ user: { id: 'user-1' } }, {
    json: (body) => {
      responseBody = body
    },
  })

  assert.deepEqual(responseBody, { success: true, data: expected })
})

test('AuthService uses dedicated RefreshTokenRepository if injected', async () => {
  let createdTokenRecord = null
  const mockTokenRepo = {
    create: async (rec) => {
      createdTokenRecord = rec
      return rec
    },
    findByTokenHash: async (hash) => null,
    revoke: async (hash) => {},
  }

  const mockUser = {
    id: 'user-123',
    name: 'Test',
    email: 'test@example.com',
    role: 'student',
    status: 'active',
  }

  const mockUserRepo = {
    findByEmail: async () => mockUser,
    findById: async () => mockUser,
  }

  const authService = createAuthService(mockUserRepo, null, mockTokenRepo)
  const session = await authService.createSession(mockUser)

  assert.ok(session.accessToken)
  assert.ok(session.refreshToken)
  assert.equal(session.user.id, 'user-123')
  assert.ok(createdTokenRecord)
  assert.equal(createdTokenRecord.userId, 'user-123')
})
