import { connectPostgres, disconnectPostgres } from '../src/database/postgres/connection.js'
import { initializePostgresSchema } from '../src/database/postgres/initSchema.js'
import { PostgresCourseRepository, PostgresCourseEnrollmentRepository } from '../src/repositories/postgres/index.js'
import { demoCourses } from './seed-courses.js'
import crypto from 'node:crypto'

const pool = await connectPostgres(console)
await initializePostgresSchema(pool, console)

const courseRepo = new PostgresCourseRepository(pool)
const enrollmentRepo = new PostgresCourseEnrollmentRepository(pool)

// Seed courses
console.log('\n--- Seeding courses ---')
for (const c of demoCourses) {
  try {
    const existing = await courseRepo.findById(c.id)
    if (!existing) {
      await courseRepo.create(c)
      console.log('  INSERTED:', c.id)
    } else {
      console.log('  SKIP (exists):', c.id)
    }
  } catch (e) {
    console.error('  ERROR inserting', c.id, ':', e.message)
  }
}

// Seed 3 enrollments for demo
const demoEnrollments = [
  { id: crypto.randomUUID(), userId: '8e743dff-1b0b-4128-94c8-5d573ed43d94', courseId: 'c01-ssc-cgl-foundation', progress: 68, enrolledAt: new Date().toISOString() },
  { id: crypto.randomUUID(), userId: '8e743dff-1b0b-4128-94c8-5d573ed43d94', courseId: 'c03-banking-ibps-po', progress: 42, enrolledAt: new Date().toISOString() },
  { id: crypto.randomUUID(), userId: '3e1455ca-3401-4345-b9ea-d847c15e0bae', courseId: 'c05-railways-rrb-ntpc', progress: 85, enrolledAt: new Date().toISOString() },
]

console.log('\n--- Seeding enrollments ---')
for (const e of demoEnrollments) {
  try {
    await enrollmentRepo.create(e)
    console.log('  INSERTED enrollment for user:', e.userId, 'course:', e.courseId)
  } catch (err) {
    console.error('  ERROR inserting enrollment:', err.message)
  }
}

const count = await courseRepo.findAll()
console.log('\n✅ Total courses in PostgreSQL:', count.length)

await disconnectPostgres()
process.exit(0)
