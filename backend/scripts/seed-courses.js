import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pino from 'pino'
import { env } from '../src/config/env.config.js'
import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { MongoUserRepository } from '../src/repositories/mongodb/MongoUserRepository.js'
import { connectPostgres, disconnectPostgres } from '../src/database/postgres/connection.js'
import { PostgresCourseRepository, PostgresCourseEnrollmentRepository } from '../src/repositories/postgres/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const jsonDir = path.resolve(__dirname, '../src/database/json/data')
const logger = pino({ level: 'info' })

export const demoCourses = [
  {
    id: 'c01-ssc-cgl-foundation',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Rohit Sharma',
    instructor: 'Rohit Sharma',
    title: 'SSC CGL Complete Foundation 2026',
    description: 'Comprehensive preparation covering Quantitative Aptitude, Reasoning, English, and General Studies with Tier I & II mock tests.',
    category: 'SSC',
    rating: 4.8,
    studentCount: 18420,
    lectureCount: 86,
    lectures: 86,
    duration: '64h',
    isPublished: true,
    modules: [
      { title: 'Quantitative Aptitude (Arithmetic & Adv. Math)', lessons: 24 },
      { title: 'Reasoning Ability & Analytical Logic', lessons: 22 },
      { title: 'English Comprehension & Grammar', lessons: 18 },
      { title: 'General Studies & Static GK', lessons: 22 },
    ],
  },
  {
    id: 'c02-ssc-chsl-crash',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Anita Verma',
    instructor: 'Anita Verma',
    title: 'SSC CHSL & MTS High-Score Fast Track',
    description: 'Targeted revision for 10+2 examinations focusing on shortcut methods, high-frequency topics, and previous year trends.',
    category: 'SSC',
    rating: 4.7,
    studentCount: 12300,
    lectureCount: 54,
    lectures: 54,
    duration: '42h',
    isPublished: true,
    modules: [
      { title: 'Speed Math & Numerical Tricks', lessons: 14 },
      { title: 'General Intelligence Rapid Practice', lessons: 14 },
      { title: 'English Vocabulary & Cloze Tests', lessons: 12 },
      { title: 'General Awareness High-Yield Notes', lessons: 14 },
    ],
  },
  {
    id: 'c03-banking-ibps-po',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Suresh Menon',
    instructor: 'Suresh Menon',
    title: 'IBPS PO & Clerk Comprehensive Prelims + Mains',
    description: 'Master banking examinations with in-depth coverage of Data Interpretation, High-Level Puzzles, Banking Awareness, and Descriptive English.',
    category: 'Banking',
    rating: 4.9,
    studentCount: 15600,
    lectureCount: 92,
    lectures: 92,
    duration: '75h',
    isPublished: true,
    modules: [
      { title: 'Data Interpretation & Quadratic Equations', lessons: 25 },
      { title: 'Advanced Seating Arrangement & Puzzles', lessons: 25 },
      { title: 'Banking Awareness & Financial Economy', lessons: 22 },
      { title: 'Descriptive English & Essay Writing', lessons: 20 },
    ],
  },
  {
    id: 'c04-banking-sbi-po',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Rohit Sharma',
    instructor: 'Rohit Sharma',
    title: 'SBI PO Quantitative Aptitude & DI Special',
    description: 'Specialized course designed specifically to crack the toughest quantitative aptitude section in SBI PO Mains.',
    category: 'Banking',
    rating: 4.8,
    studentCount: 8900,
    lectureCount: 48,
    lectures: 48,
    duration: '36h',
    isPublished: true,
    modules: [
      { title: 'Arithmetic Word Problems Mastery', lessons: 18 },
      { title: 'Caselet DI & Radar Charts', lessons: 16 },
      { title: 'Probability & Number Series', lessons: 14 },
    ],
  },
  {
    id: 'c05-railways-rrb-ntpc',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Vikram Singh',
    instructor: 'Vikram Singh',
    title: 'RRB NTPC & Group D General Science & Math Masterclass',
    description: 'Complete railway recruitment blueprint focusing on Physics, Chemistry, Biology, General Knowledge, and Basic Math.',
    category: 'Railways',
    rating: 4.7,
    studentCount: 21500,
    lectureCount: 68,
    lectures: 68,
    duration: '50h',
    isPublished: true,
    modules: [
      { title: 'General Science: Physics & Chemistry', lessons: 24 },
      { title: 'Life Sciences & Human Biology', lessons: 18 },
      { title: 'Railway Arithmetic & Mensuration', lessons: 14 },
      { title: 'Indian Railways Current Affairs', lessons: 12 },
    ],
  },
  {
    id: 'c06-odisha-osssc-ri',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Priya Das',
    instructor: 'Priya Das',
    title: 'OSSSC RI, ARI & AMIN Complete Masterclass',
    description: 'Tailored preparation for Odisha revenue examinations featuring state history, Odia language, mathematics, and local GK.',
    category: 'Odisha',
    rating: 4.7,
    studentCount: 9650,
    lectureCount: 72,
    lectures: 72,
    duration: '52h',
    isPublished: true,
    modules: [
      { title: 'Arithmetic & Commercial Mathematics', lessons: 20 },
      { title: 'General Knowledge & Odisha Heritage', lessons: 21 },
      { title: 'English & Odia Grammar', lessons: 16 },
      { title: 'Computer Awareness & Office Automation', lessons: 15 },
    ],
  },
  {
    id: 'c07-odisha-opsc-oas',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Priya Das',
    instructor: 'Priya Das',
    title: 'OPSC OAS Prelims General Studies (Paper I & II)',
    description: 'Comprehensive Odisha Civil Services preparation course with expert analysis, current events, and state administration insights.',
    category: 'Odisha',
    rating: 4.9,
    studentCount: 6200,
    lectureCount: 110,
    lectures: 110,
    duration: '95h',
    isPublished: true,
    modules: [
      { title: 'Indian History & Odisha Freedom Movement', lessons: 30 },
      { title: 'Indian Polity & Governance', lessons: 28 },
      { title: 'Geography & Ecology of Odisha', lessons: 26 },
      { title: 'Paper II: Aptitude, Comprehension & Reasoning', lessons: 26 },
    ],
  },
  {
    id: 'c08-upsc-csat-polity',
    instructorId: '0c522bfa-ccf3-4996-aabc-b3e2c046d4e3',
    instructorName: 'Dr. Alok Gupta',
    instructor: 'Dr. Alok Gupta',
    title: 'UPSC CSAT & Indian Polity Booster',
    description: 'Crucial concept building for UPSC CSE Prelims covering the entire Indian Constitution, landmark judgements, and CSAT logic.',
    category: 'UPSC',
    rating: 4.9,
    studentCount: 14100,
    lectureCount: 65,
    lectures: 65,
    duration: '58h',
    isPublished: true,
    modules: [
      { title: 'Constitutional Framework & Fundamental Rights', lessons: 22 },
      { title: 'Parliament, Judiciary & Executive Powers', lessons: 20 },
      { title: 'CSAT Reading Comprehension & Analytical Reasoning', lessons: 23 },
    ],
  },
]

async function seedCoursesAndEnrollments() {
  logger.info('Starting Courses & User Enrollments Seeding...')

  let allUsers = []
  try {
    await connectMongo(logger)
    const userRepo = new MongoUserRepository()
    allUsers = await userRepo.findAll()
    logger.info({ userCount: allUsers.length }, 'Found users in MongoDB Atlas')
    await disconnectMongo()
  } catch (err) {
    logger.warn({ err: err.message }, 'Could not read MongoDB directly')
  }

  const targetUsers = allUsers.length > 0 ? allUsers : [
    { id: '8e743dff-1b0b-4128-94c8-5d573ed43d94', email: 'aarav@example.com' },
    { id: '3e1455ca-3401-4345-b9ea-d847c15e0bae', email: 'livestudent@example.com' },
    { id: 'f6a78762-c992-4d94-83c7-12450baa83a7', email: 'admin@exampro.com' },
  ]

  const enrollments = []
  const progressMap = [68, 42, 85, 20, 55, 90, 30]

  targetUsers.forEach((u, studentIdx) => {
    // Enroll in 3 to 4 varied courses
    const selectedCourses = [demoCourses[0], demoCourses[2], demoCourses[5], demoCourses[6]]
    selectedCourses.forEach((course, courseIdx) => {
      const progress = progressMap[(studentIdx + courseIdx) % progressMap.length]
      enrollments.push({
        id: crypto.randomUUID(),
        userId: u.id,
        courseId: course.id,
        progress,
        enrolledAt: new Date(Date.now() - (courseIdx + 1) * 3 * 24 * 60 * 60 * 1000).toISOString(),
      })
    })
  })

  const coursesFile = path.join(jsonDir, 'courses.json')
  const enrollmentsFile = path.join(jsonDir, 'course-enrollments.json')

  await fs.writeFile(coursesFile, JSON.stringify(demoCourses, null, 2), 'utf8')
  await fs.writeFile(enrollmentsFile, JSON.stringify(enrollments, null, 2), 'utf8')
  logger.info({ courses: demoCourses.length, enrollments: enrollments.length }, 'Wrote demo courses & enrollments to JSON data directory')

  try {
    const pool = await connectPostgres(logger)
    const courseRepo = new PostgresCourseRepository(pool)
    const enrollmentRepo = new PostgresCourseEnrollmentRepository(pool)

    for (const c of demoCourses) {
      const existing = await courseRepo.findById(c.id)
      if (!existing) {
        await courseRepo.create(c)
      }
    }

    for (const e of enrollments) {
      const existing = await enrollmentRepo.findById(e.id)
      if (!existing) {
        await enrollmentRepo.create(e)
      }
    }

    logger.info('Successfully seeded courses and enrollments to PostgreSQL')
    await disconnectPostgres()
  } catch (pgError) {
    logger.info('PostgreSQL not currently active; JSON records will be used seamlessly.', pgError.message)
  }

  logger.info('Seeding finished successfully!')
}

seedCoursesAndEnrollments().catch((err) => {
  logger.error({ err }, 'Failed to seed courses')
  process.exit(1)
})
