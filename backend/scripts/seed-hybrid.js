import crypto from 'node:crypto'
import pino from 'pino'
import { env } from '../src/config/env.config.js'
import { PasswordHasher } from '../src/infrastructure/security/PasswordHasher.js'
import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { MongoUserRepository } from '../src/repositories/mongodb/MongoUserRepository.js'
import { connectPostgres, disconnectPostgres } from '../src/database/postgres/connection.js'
import { initializePostgresSchema } from '../src/database/postgres/initSchema.js'
import {
  PostgresExamRepository,
  PostgresCourseRepository,
  PostgresQuestionRepository,
  PostgresMockTestRepository,
} from '../src/repositories/postgres/index.js'
import { createMockTestFixtures } from './mockTestFixtures.js'

const logger = pino({ level: 'info' })
const hasher = new PasswordHasher()

async function seed() {
  logger.info('Starting Hybrid Database Seeding...')

  // 1. Seed MongoDB (User Authentication)
  logger.info({ uri: env.MONGODB_URI }, 'Connecting to MongoDB for Auth seed...')
  await connectMongo(logger)
  const userRepo = new MongoUserRepository()

  const defaultUsers = [
    { name: 'Aarav Sharma', email: 'aarav@example.com', password: 'student123', role: 'student' },
    { name: 'Rohit Sharma', email: 'instructor@exampro.com', password: 'instructor123', role: 'instructor' },
    { name: 'Neha Admin', email: 'admin@exampro.com', password: 'admin123', role: 'admin' },
  ]

  const seededUsers = []
  for (const u of defaultUsers) {
    let existing = await userRepo.findByEmail(u.email)
    if (!existing) {
      existing = await userRepo.create({
        id: crypto.randomUUID(),
        name: u.name,
        email: u.email,
        passwordHash: await hasher.hash(u.password),
        role: u.role,
        status: 'active',
      })
      logger.info({ email: u.email, role: u.role }, 'Created user in MongoDB')
    } else {
      logger.info({ email: u.email }, 'User already exists in MongoDB')
    }
    seededUsers.push(existing)
  }

  // 2. Seed PostgreSQL (Application Data: Exams, Courses, Tests, Questions)
  logger.info('Connecting to PostgreSQL for Application Data seed...')
  const pool = await connectPostgres(logger)
  await initializePostgresSchema(pool, logger)

  const examRepo = new PostgresExamRepository(pool)
  const courseRepo = new PostgresCourseRepository(pool)
  const questionRepo = new PostgresQuestionRepository(pool)
  const mockTestRepo = new PostgresMockTestRepository(pool)

  const sampleExams = [
    {
      id: crypto.randomUUID(),
      name: 'SSC CGL',
      slug: 'ssc-cgl',
      category: 'SSC Examinations',
      description: 'Graduate-level positions across central government departments.',
      eligibility: 'Bachelor degree from a recognized university.',
      pattern: 'Tier I and Tier II objective examinations.',
      totalMarks: 200,
      durationMinutes: 60,
      negativeMarking: 0.5,
      subjects: ['Quantitative Aptitude', 'Reasoning', 'English', 'General Studies'],
      isActive: true,
    },
    {
      id: crypto.randomUUID(),
      name: 'OSSSC RI',
      slug: 'osssc-ri',
      category: 'Odisha Government',
      description: 'Revenue Inspector recruitment examination.',
      eligibility: '12th pass and Odisha residence requirements.',
      pattern: 'Preliminary and written stages.',
      totalMarks: 100,
      durationMinutes: 120,
      negativeMarking: 0.25,
      subjects: ['Arithmetic', 'Mental Ability', 'Odisha GK', 'General Knowledge'],
      isActive: true,
    },
  ]

  const existingExams = await examRepo.findAll()
  const activeExams = []
  if (existingExams.length === 0) {
    for (const ex of sampleExams) {
      const created = await examRepo.create(ex)
      activeExams.push(created)
      logger.info({ name: created.name }, 'Created exam in PostgreSQL')
    }
  } else {
    activeExams.push(...existingExams)
  }

  const { questions, mockTests } = createMockTestFixtures(activeExams)

  const existingQuestions = await questionRepo.findAll()
  if (existingQuestions.length === 0) {
    for (const q of questions) {
      await questionRepo.create(q)
    }
    logger.info({ count: questions.length }, 'Seeded questions in PostgreSQL')
  }

  const existingTests = await mockTestRepo.findAll()
  if (existingTests.length === 0) {
    for (const mt of mockTests) {
      await mockTestRepo.create(mt)
    }
    logger.info({ count: mockTests.length }, 'Seeded mock tests in PostgreSQL')
  }

  const existingCourses = await courseRepo.findAll()
  if (existingCourses.length === 0) {
    await courseRepo.create({
      id: crypto.randomUUID(),
      instructorId: seededUsers[1]?.id || crypto.randomUUID(),
      title: 'SSC CGL Complete Foundation',
      description: 'A complete preparation course covering Quantitative Aptitude, Reasoning, English, and General Studies.',
      category: 'SSC',
      rating: 4.8,
      studentCount: 18420,
      lectureCount: 86,
      duration: '64h',
      isPublished: true,
    })
    logger.info('Seeded courses in PostgreSQL')
  }

  await disconnectMongo()
  await disconnectPostgres()
  logger.info('Hybrid Database seeding completed successfully!')
}

seed().catch((err) => {
  logger.error({ err }, 'Hybrid seeding failed')
  process.exit(1)
})
