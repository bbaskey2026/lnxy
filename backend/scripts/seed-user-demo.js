import crypto from 'node:crypto'
import { connectMongo, disconnectMongo } from '../src/database/mongodb/connection.js'
import { UserMongoModel } from '../src/database/mongodb/models/User.js'
import { connectPostgres, disconnectPostgres } from '../src/database/postgres/connection.js'

const email = process.env.DEMO_USER_EMAIL?.trim().toLowerCase()
if (!email) throw new Error('Set DEMO_USER_EMAIL to an existing account before seeding.')

const examIds = { ssc: 'demo-exam-ssc-cgl', odisha: 'demo-exam-osssc-ri' }
const subjectIds = {
  quant: 'demo-subject-quant',
  reasoning: 'demo-subject-reasoning',
  polity: 'demo-subject-polity',
  odisha: 'demo-subject-odisha-gk',
}
const topicIds = {
  work: 'demo-topic-work',
  series: 'demo-topic-series',
  constitution: 'demo-topic-constitution',
  odisha: 'demo-topic-odisha',
}
const questionIds = [
  'demo-question-work',
  'demo-question-reasoning',
  'demo-question-constitution',
  'demo-question-odisha',
]
const tables = [
  'exams',
  'exam_categories',
  'exam_stages',
  'subjects',
  'topics',
  'subtopics',
  'courses',
  'course_enrollments',
  'lectures',
  'study_materials',
  'questions',
  'mock_tests',
  'attempts',
  'results',
  'bookmarks',
  'notes',
  'notifications',
  'user_notifications',
  'current_affairs',
  'previous_papers',
]

let mongoConnected = false
let pool
let client

try {
  await connectMongo()
  mongoConnected = true
  const account = await UserMongoModel.findOne({ email }).select('id').lean()
  if (!account?.id) throw new Error(`Account ${email} was not found; no demo data was written.`)

  pool = await connectPostgres()
  client = await pool.connect()
  await client.query('BEGIN')

  const inserted = {}
  const insert = async (table, columns, values) => {
    const columnSql = columns.map((column) => `"${column}"`).join(', ')
    const placeholders = values.map((_, index) => `$${index + 1}`).join(', ')
    const result = await client.query(
      `INSERT INTO "${table}" (${columnSql}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
      values,
    )
    inserted[table] = (inserted[table] ?? 0) + (result.rowCount ?? 0)
  }
  const add = insert

  const categories = [
    ['demo-category-ssc', 'SSC Examinations', 'ssc-examinations', 'Staff Selection Commission examinations', 1],
    ['demo-category-odisha', 'Odisha Government', 'odisha-government', 'Odisha state recruitment examinations', 2],
    ['demo-category-banking', 'Banking', 'banking-examinations', 'Banking recruitment examinations', 3],
  ]
  for (const [id, name, slug, description, order] of categories) {
    await insert('exam_categories', ['id', 'name', 'slug', 'description', 'sort_order', 'is_active'], [id, name, slug, description, order, true])
  }

  const exams = [
    [examIds.ssc, 'SSC CGL', 'ssc-cgl-demo', 'SSC Examinations', 'Graduate-level examination covering aptitude, reasoning, English, and general studies.', 'Bachelor degree from a recognized university.', 'Tier I and Tier II objective examinations.', ['Quantitative Aptitude', 'Reasoning', 'English', 'General Studies'], 200, 60, 0.5],
    [examIds.odisha, 'OSSSC RI', 'osssc-ri-demo', 'Odisha Government', 'Revenue Inspector recruitment examination covering arithmetic, reasoning, and Odisha general knowledge.', 'Meet current OSSSC education and residency requirements.', 'Preliminary and written stages.', ['Arithmetic', 'Mental Ability', 'Odisha GK'], 100, 120, 0.25],
  ]
  for (const [id, name, slug, category, description, eligibility, pattern, syllabus, marks, duration, negativeMarking] of exams) {
    await insert(
      'exams',
      ['id', 'name', 'slug', 'category', 'description', 'eligibility', 'pattern', 'syllabus', 'subjects', 'total_marks', 'duration_minutes', 'negative_marking', 'is_active'],
      [id, name, slug, category, description, eligibility, pattern, JSON.stringify(syllabus), JSON.stringify(syllabus), marks, duration, negativeMarking, true],
    )
  }

  const stages = [
    ['demo-stage-ssc-tier-i', examIds.ssc, 'Tier I', 'tier-i', 'Computer-based screening examination', 1, 60, 200, 0.5],
    ['demo-stage-ssc-tier-ii', examIds.ssc, 'Tier II', 'tier-ii', 'Subject-focused computer-based examination', 2, 120, 390, 0.5],
    ['demo-stage-osssc-prelims', examIds.odisha, 'Preliminary', 'preliminary', 'Preliminary screening examination', 1, 120, 100, 0.25],
  ]
  for (const stage of stages) {
    await insert('exam_stages', ['id', 'exam_id', 'name', 'slug', 'description', 'sort_order', 'duration_minutes', 'total_marks', 'negative_marking', 'is_active'], [...stage, true])
  }

  const subjects = [
    [subjectIds.quant, examIds.ssc, 'Quantitative Aptitude', 'quantitative-aptitude'],
    [subjectIds.reasoning, examIds.ssc, 'Reasoning', 'reasoning'],
    [subjectIds.polity, examIds.ssc, 'Indian Polity', 'indian-polity'],
    [subjectIds.odisha, examIds.odisha, 'Odisha General Knowledge', 'odisha-general-knowledge'],
  ]
  for (const subject of subjects) {
    await insert('subjects', ['id', 'exam_id', 'name', 'slug', 'is_active'], [...subject, true])
  }

  const topics = [
    [topicIds.work, subjectIds.quant, 'Time and Work', 'time-and-work'],
    [topicIds.series, subjectIds.reasoning, 'Number Series', 'number-series'],
    [topicIds.constitution, subjectIds.polity, 'Constitutional Articles', 'constitutional-articles'],
    [topicIds.odisha, subjectIds.odisha, 'Odisha Overview', 'odisha-overview'],
  ]
  for (const topic of topics) {
    await insert('topics', ['id', 'subject_id', 'name', 'slug'], topic)
  }

  const subtopics = [
    ['demo-subtopic-work-rates', topicIds.work, 'Work rates', 'work-rates'],
    ['demo-subtopic-work-efficiency', topicIds.work, 'Efficiency problems', 'efficiency-problems'],
    ['demo-subtopic-series-patterns', topicIds.series, 'Pattern recognition', 'pattern-recognition'],
    ['demo-subtopic-series-multiplication', topicIds.series, 'Multiplicative series', 'multiplicative-series'],
    ['demo-subtopic-article-17', topicIds.constitution, 'Article 17', 'article-17'],
    ['demo-subtopic-odisha-geography', topicIds.odisha, 'State geography', 'state-geography'],
  ]
  for (let index = 0; index < subtopics.length; index++) {
    const [id, topicId, name, slug] = subtopics[index]
    await insert('subtopics', ['id', 'topic_id', 'name', 'slug', 'description', 'sort_order', 'is_active'], [id, topicId, name, slug, `Demo revision notes for ${name.toLowerCase()}.`, index + 1, true])
  }

  const courses = await client.query('SELECT id FROM courses WHERE is_published = true ORDER BY id LIMIT 2')
  if (courses.rows.length < 2) throw new Error('At least two published courses are required; transaction rolled back.')
  const courseIds = courses.rows.map((row) => row.id)
  const userKey = crypto.createHash('sha256').update(account.id).digest('hex').slice(0, 12)
  for (const [index, courseId, progress] of [
    [1, courseIds[0], 38],
    [2, courseIds[1], 16],
  ]) {
    const result = await client.query(
      'INSERT INTO course_enrollments (id, user_id, course_id, progress, enrolled_at) SELECT $1::varchar, $2::varchar, $3::varchar, $4::numeric, $5::timestamptz WHERE NOT EXISTS (SELECT 1 FROM course_enrollments WHERE user_id = $2::varchar AND course_id = $3::varchar) ON CONFLICT DO NOTHING',
      [`demo-enrollment-${userKey}-${index}`, account.id, courseId, progress, new Date().toISOString()],
    )
    inserted.course_enrollments = (inserted.course_enrollments ?? 0) + (result.rowCount ?? 0)
  }

  const lectures = [
    ['demo-lecture-ssc-quant-01', courseIds[0], 'module-quantitative-aptitude', 'Foundations of Time and Work', 'Learn work-rate methods with guided examples.', 1800, 1, true],
    ['demo-lecture-ssc-reasoning-01', courseIds[0], 'module-reasoning', 'Number Series Strategies', 'Recognize common number-series patterns.', 1500, 2, false],
    ['demo-lecture-course-02-intro', courseIds[1], 'module-introduction', 'Course Orientation and Study Plan', 'Organize weekly preparation with a practical plan.', 900, 1, true],
  ]
  for (const [id, courseId, moduleId, title, description, duration, order, preview] of lectures) {
    await insert('lectures', ['id', 'course_id', 'module_id', 'title', 'description', 'duration_seconds', 'sort_order', 'is_preview'], [id, courseId, moduleId, title, description, duration, order, preview])
  }

  const materials = [
    ['demo-material-ssc-quant', examIds.ssc, subjectIds.quant, topicIds.work, 'Time and Work: Revision Notes', 'Quantitative Aptitude', 'Key formulas and worked examples for time-and-work questions.', 'PDF', 8, '420 KB', 94],
    ['demo-material-ssc-polity', examIds.ssc, subjectIds.polity, topicIds.constitution, 'Indian Constitution: Quick Revision', 'General Studies', 'A concise guide to foundational constitutional articles.', 'PDF', 12, '610 KB', 88],
    ['demo-material-odisha-gk', examIds.odisha, subjectIds.odisha, topicIds.odisha, 'Odisha General Knowledge: Starter Pack', 'Odisha GK', 'State geography and general-knowledge revision material.', 'PDF', 10, '530 KB', 79],
  ]
  for (const [id, examId, subjectId, topicId, title, category, description, format, pages, size, popularity] of materials) {
    await insert('study_materials', ['id', 'exam_id', 'subject_id', 'topic_id', 'title', 'category', 'description', 'format', 'page_count', 'file_size', 'popularity_score', 'is_published'], [id, examId, subjectId, topicId, title, category, description, format, pages, size, popularity, true])
  }

  const questions = [
    [questionIds[0], examIds.ssc, subjectIds.quant, topicIds.work, 'A and B can complete a task in 12 days. A alone takes 20 days. How long would B take alone?', ['24 days', '30 days', '32 days', '36 days'], 1, 'Their combined rate is 1/12 and A’s rate is 1/20, so B’s rate is 1/30.'],
    [questionIds[1], examIds.ssc, subjectIds.reasoning, topicIds.series, 'Which number comes next: 3, 6, 12, 24, ...?', ['30', '36', '48', '60'], 2, 'Each number is twice the previous number.'],
    [questionIds[2], examIds.ssc, subjectIds.polity, topicIds.constitution, 'Which Article of the Indian Constitution abolishes untouchability?', ['Article 14', 'Article 17', 'Article 19', 'Article 21'], 1, 'Article 17 abolishes untouchability.'],
    [questionIds[3], examIds.odisha, subjectIds.odisha, topicIds.odisha, 'Which city is the capital of Odisha?', ['Cuttack', 'Puri', 'Bhubaneswar', 'Sambalpur'], 2, 'Bhubaneswar is the capital of Odisha.'],
  ]
  for (const [id, examId, subjectId, topicId, text, options, correct, explanation] of questions) {
    await insert('questions', ['id', 'exam_id', 'subject_id', 'topic_id', 'text', 'type', 'difficulty', 'explanation', 'solution_steps', 'is_previous_year', 'options', 'correct_option_id', 'marks', 'negative_marks'], [id, examId, subjectId, topicId, text, 'MCQ', 'Medium', explanation, JSON.stringify([]), false, JSON.stringify(options), String(correct), 1, 0])
  }

  const mockTests = [
    ['demo-mock-test-ssc-foundation', examIds.ssc, 'SSC CGL Foundation Mock Test', 'Full-length', 3600, 2, 0.5, [{ name: 'General Practice', questionIds: questionIds.slice(0, 3) }], questionIds.slice(0, 3)],
    ['demo-mock-test-odisha-arithmetic', examIds.odisha, 'OSSSC RI Starter Practice', 'Sectional', 1800, 1, 0.25, [{ name: 'Odisha GK', questionIds: [questionIds[3]] }], [questionIds[3]]],
  ]
  for (const [id, examId, title, category, duration, positiveMarks, negativeMarks, sections, testQuestions] of mockTests) {
    await insert('mock_tests', ['id', 'exam_id', 'title', 'category', 'duration_seconds', 'positive_marks', 'negative_marks', 'is_active', 'sections', 'questions'], [id, examId, title, category, duration, positiveMarks, negativeMarks, true, JSON.stringify(sections), JSON.stringify(testQuestions)])
  }

  const attemptId = `demo-attempt-${userKey}-ssc`
  const resultId = `demo-result-${userKey}-ssc`
  const submittedAt = new Date(Date.now() - 15 * 60 * 1000).toISOString()
  const answers = { [questionIds[0]]: 1, [questionIds[1]]: 0, [questionIds[2]]: 1 }
  await insert('attempts', ['id', 'mock_test_id', 'user_id', 'status', 'started_at', 'expires_at', 'submitted_at', 'timer_seconds', 'answers'], [attemptId, 'demo-mock-test-ssc-foundation', account.id, 'submitted', new Date(Date.now() - 60 * 60 * 1000).toISOString(), submittedAt, submittedAt, 2700, JSON.stringify(answers)])
  await insert('results', ['id', 'attempt_id', 'user_id', 'mock_test_id', 'total_marks', 'obtained_marks', 'correct_count', 'incorrect_count', 'unattempted_count', 'accuracy', 'time_consumed_seconds'], [resultId, attemptId, account.id, 'demo-mock-test-ssc-foundation', 6, 3.5, 2, 1, 0, 66.7, 900])

  for (const [id, entityType, entityId] of [
    [`demo-bookmark-${userKey}-question-1`, 'question', questionIds[0]],
    [`demo-bookmark-${userKey}-material-1`, 'study-material', 'demo-material-ssc-quant'],
  ]) {
    await insert('bookmarks', ['id', 'user_id', 'entity_type', 'entity_id'], [id, account.id, entityType, entityId])
  }

  for (const [id, subject, title, content, entityType, entityId] of [
    [`demo-note-${userKey}-quant`, 'Quantitative Aptitude', 'Time and Work reminder', 'Convert each worker’s time into a work rate, add the rates, then invert the result to get the combined time.', 'topic', topicIds.work],
    [`demo-note-${userKey}-polity`, 'General Studies', 'Article 17', 'Article 17 of the Constitution abolishes untouchability and forbids its practice.', 'topic', topicIds.constitution],
  ]) {
    await insert('notes', ['id', 'user_id', 'subject', 'title', 'content', 'entity_type', 'entity_id'], [id, account.id, subject, title, content, entityType, entityId])
  }

  for (const [id, title, detail, category, route] of [
    ['demo-notification-course', 'Your preparation plan is ready', 'Two starter courses have been added to your learning dashboard.', 'course', '/student/courses'],
    ['demo-notification-mock-test', 'Try your first practice test', 'A completed sample result and additional practice tests are available.', 'mock-test', '/student/mock-tests'],
  ]) {
    await insert('notifications', ['id', 'title', 'detail', 'category', 'route'], [id, title, detail, category, route])
    await insert('user_notifications', ['notification_id', 'user_id', 'is_read'], [id, account.id, false])
  }

  for (const [id, title, summary, category, importance] of [
    ['demo-affairs-governance', 'Public Service Delivery and Digital Governance', 'Digital public services can improve access when they are inclusive, secure, and available across regions.', 'Governance', 'high'],
    ['demo-affairs-economy', 'Financial Inclusion and Local Enterprise', 'Access to formal financial services supports household resilience and small-business growth.', 'Economy', 'medium'],
    ['demo-affairs-science', 'Responsible Adoption of Emerging Technology', 'Responsible technology programmes combine innovation with privacy, safety, and transparent oversight.', 'Science', 'medium'],
  ]) {
    await insert('current_affairs', ['id', 'title', 'summary', 'category', 'importance'], [id, title, summary, category, importance])
  }

  for (const paper of [
    ['demo-paper-ssc-cgl-2024', 'SSC CGL Practice Paper 2024', examIds.ssc, 2024],
    ['demo-paper-osssc-ri-2023', 'OSSSC RI Practice Paper 2023', examIds.odisha, 2023],
  ]) {
    await insert('previous_papers', ['id', 'title', 'exam_id', 'year'], paper)
  }

  await client.query('COMMIT')

  const postgresTableCounts = {}
  for (const table of tables) {
    const result = await client.query(`SELECT count(*)::int AS count FROM "${table}"`)
    postgresTableCounts[table] = result.rows[0].count
  }
  console.log(JSON.stringify({ inserted, postgresTableCounts }, null, 2))
} catch (error) {
  if (client) await client.query('ROLLBACK')
  throw error
} finally {
  if (client) client.release()
  if (pool) await disconnectPostgres()
  if (mongoConnected) await disconnectMongo()
}
