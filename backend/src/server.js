import pino from 'pino'
import { env } from './config/env.config.js'
import { createDatabase } from './config/database.js'
import { createApp } from './app.js'
import { createApiRoutes } from './routes/index.js'
import { AuthenticateMiddleware } from './middleware/authenticate.js'

// MongoDB Auth imports
import { connectMongo, disconnectMongo } from './database/mongodb/connection.js'
import { MongoUserRepository } from './repositories/mongodb/MongoUserRepository.js'
import { MongoRefreshTokenRepository } from './repositories/mongodb/MongoRefreshTokenRepository.js'

// PostgreSQL Data imports
import { connectPostgres, disconnectPostgres } from './database/postgres/connection.js'
import { initializePostgresSchema } from './database/postgres/initSchema.js'
import {
  PostgresExamRepository,
  PostgresSubjectRepository,
  PostgresTopicRepository,
  PostgresCourseRepository,
  PostgresLectureRepository,
  PostgresLectureProgressRepository,
  PostgresStudyMaterialRepository,
  PostgresQuestionRepository,
  PostgresMockTestRepository,
  PostgresAttemptRepository,
  PostgresResultRepository,
  PostgresBookmarkRepository,
  PostgresNoteRepository,
  PostgresPracticeResponseRepository,
  PostgresCourseEnrollmentRepository,
  PostgresNotificationRepository,
  PostgresRepository,
} from './repositories/postgres/index.js'

// JSON fallback repositories
import { UserRepository } from './repositories/UserRepository.js'
import { ExamRepository } from './repositories/ExamRepository.js'
import { SubjectRepository } from './repositories/SubjectRepository.js'
import { TopicRepository } from './repositories/TopicRepository.js'
import { CourseRepository } from './repositories/CourseRepository.js'
import { LectureRepository } from './repositories/LectureRepository.js'
import { StudyMaterialRepository } from './repositories/StudyMaterialRepository.js'
import { QuestionRepository } from './repositories/QuestionRepository.js'
import { MockTestRepository } from './repositories/MockTestRepository.js'
import { AttemptRepository } from './repositories/AttemptRepository.js'
import { ResultRepository } from './repositories/ResultRepository.js'
import { BookmarkRepository } from './repositories/BookmarkRepository.js'
import { NoteRepository } from './repositories/NoteRepository.js'

// Services
import { createAuthService } from './services/AuthService.js'
import { createUserService } from './services/UserService.js'
import { createExamService } from './services/ExamService.js'
import { createSubjectService } from './services/SubjectService.js'
import { createTopicService } from './services/TopicService.js'
import { createCourseService } from './services/CourseService.js'
import { createCourseEnrollmentService } from './services/CourseEnrollmentService.js'
import { createLectureService } from './services/LectureService.js'
import { createLectureProgressService } from './services/LectureProgressService.js'
import { createStudyMaterialService } from './services/StudyMaterialService.js'
import { createQuestionService } from './services/QuestionService.js'
import { createMockTestService } from './services/MockTestService.js'
import { createAttemptService } from './services/AttemptService.js'
import { createResultService } from './services/ResultService.js'
import { createBookmarkService } from './services/BookmarkService.js'
import { createNoteService } from './services/NoteService.js'
import { createPracticeResponseService } from './services/PracticeResponseService.js'
import { createAnalyticsService } from './services/AnalyticsService.js'
import { createNotificationService } from './services/NotificationService.js'
import { createJsonCollectionService } from './services/jsonCollection.service.js'

// Controllers
import { AuthController } from './controllers/AuthController.js'
import { UserController } from './controllers/UserController.js'
import { ExamController } from './controllers/ExamController.js'
import { SubjectController } from './controllers/SubjectController.js'
import { TopicController } from './controllers/TopicController.js'
import { CourseController } from './controllers/CourseController.js'
import { LectureController } from './controllers/LectureController.js'
import { StudyMaterialController } from './controllers/StudyMaterialController.js'
import { QuestionController } from './controllers/QuestionController.js'
import { MockTestController } from './controllers/MockTestController.js'
import { AttemptController } from './controllers/AttemptController.js'
import { ResultController } from './controllers/ResultController.js'
import { BookmarkController } from './controllers/BookmarkController.js'
import { NoteController } from './controllers/NoteController.js'
import { PracticeResponseController } from './controllers/PracticeResponseController.js'
import { AnalyticsController } from './controllers/AnalyticsController.js'
import { NotificationController } from './controllers/NotificationController.js'
import { createJsonCollectionController } from './controllers/jsonCollection.controller.js'
import { createCrudService } from './services/CrudService.js'
import { CrudController } from './controllers/CrudController.js'
import { ExamCategoryModel, ExamStageModel, SubtopicModel } from './models/ExamStructureModel.js'
import {
  createExamCategoryValidator,
  updateExamCategoryValidator,
  createExamStageValidator,
  updateExamStageValidator,
  createSubtopicValidator,
  updateSubtopicValidator,
} from './validators/examStructure.validator.js'
import { JsonRepository } from './repositories/JsonRepository.js'

const logger = pino({ level: env.NODE_ENV === 'development' ? 'debug' : 'info' })

let database = null
let userRepository
let refreshTokenRepository = null

let examRepository
let subjectRepository
let topicRepository
let courseRepository
let lectureRepository
let lectureProgressRepository
let studyMaterialRepository
let questionRepository
let mockTestRepository
let attemptRepository
let resultRepository
let bookmarkRepository
let noteRepository
let practiceResponseRepository
let courseEnrollmentRepository = null
let notificationRepository = null
let currentAffairsRepository = null
let previousPapersRepository = null
let examCategoryRepository = null
let examStageRepository = null
let subtopicRepository = null

let isPostgresConnected = false

if (env.PERSISTENCE === 'hybrid') {
  logger.info('Initializing Hybrid Database Architecture (MongoDB for Auth, PostgreSQL for Application Data)')

  // 1. Connect MongoDB for User Auth
  await connectMongo(logger)
  userRepository = new MongoUserRepository()
  refreshTokenRepository = new MongoRefreshTokenRepository()

  // 2. Connect PostgreSQL for all rest of application data
  try {
    const pgPool = await connectPostgres(logger)
    await initializePostgresSchema(pgPool, logger)

    examRepository = new PostgresExamRepository(pgPool)
    subjectRepository = new PostgresSubjectRepository(pgPool)
    topicRepository = new PostgresTopicRepository(pgPool)
    courseRepository = new PostgresCourseRepository(pgPool)
    lectureRepository = new PostgresLectureRepository(pgPool)
    lectureProgressRepository = new PostgresLectureProgressRepository(pgPool)
    studyMaterialRepository = new PostgresStudyMaterialRepository(pgPool)
    questionRepository = new PostgresQuestionRepository(pgPool)
    mockTestRepository = new PostgresMockTestRepository(pgPool)
    attemptRepository = new PostgresAttemptRepository(pgPool)
    resultRepository = new PostgresResultRepository(pgPool)
    bookmarkRepository = new PostgresBookmarkRepository(pgPool)
    noteRepository = new PostgresNoteRepository(pgPool)
    practiceResponseRepository = new PostgresPracticeResponseRepository(pgPool)
    courseEnrollmentRepository = new PostgresCourseEnrollmentRepository(pgPool)
    notificationRepository = new PostgresNotificationRepository(pgPool)
    currentAffairsRepository = new PostgresRepository(pgPool, 'current_affairs')
    previousPapersRepository = new PostgresRepository(pgPool, 'previous_papers')
    examCategoryRepository = new PostgresRepository(pgPool, 'exam_categories')
    examStageRepository = new PostgresRepository(pgPool, 'exam_stages')
    subtopicRepository = new PostgresRepository(pgPool, 'subtopics')
    isPostgresConnected = true
  } catch (pgError) {
    logger.warn({ err: pgError.message }, 'PostgreSQL connection failed. Check your PGHOST/PGPASSWORD in backend/.env. Using JSON storage for non-auth domain data while User Auth remains on MongoDB Atlas.')
    database = createDatabase()
    await database.initialize()

    examRepository = new ExamRepository(database)
    subjectRepository = new SubjectRepository(database)
    topicRepository = new TopicRepository(database)
    courseRepository = new CourseRepository(database)
    const foundCourses = await courseRepository.findAll()
    logger.info({ count: foundCourses.length, dir: database.directory }, 'Fallback course repository initialized')
    lectureRepository = new LectureRepository(database)
    lectureProgressRepository = new JsonRepository(database, 'lecture-progress')
    studyMaterialRepository = new StudyMaterialRepository(database)
    questionRepository = new QuestionRepository(database)
    mockTestRepository = new MockTestRepository(database)
    attemptRepository = new AttemptRepository(database)
    resultRepository = new ResultRepository(database)
    bookmarkRepository = new BookmarkRepository(database)
    noteRepository = new NoteRepository(database)
    practiceResponseRepository = new JsonRepository(database, 'practice-responses')
    examCategoryRepository = new JsonRepository(database, 'exam-categories')
    examStageRepository = new JsonRepository(database, 'exam-stages')
    subtopicRepository = new JsonRepository(database, 'subtopics')
  }
} else if (env.PERSISTENCE === 'mongodb') {
  logger.info('Initializing MongoDB persistence')
  await connectMongo(logger)
  userRepository = new MongoUserRepository()
  refreshTokenRepository = new MongoRefreshTokenRepository()
} else {
  // Default / fallback to json
  logger.info('Initializing JSON file persistence')
  database = createDatabase()
  await database.initialize()

  userRepository = new UserRepository(database)
  examRepository = new ExamRepository(database)
  subjectRepository = new SubjectRepository(database)
  topicRepository = new TopicRepository(database)
  courseRepository = new CourseRepository(database)
  lectureRepository = new LectureRepository(database)
  lectureProgressRepository = new JsonRepository(database, 'lecture-progress')
  studyMaterialRepository = new StudyMaterialRepository(database)
  questionRepository = new QuestionRepository(database)
  mockTestRepository = new MockTestRepository(database)
  attemptRepository = new AttemptRepository(database)
  resultRepository = new ResultRepository(database)
  bookmarkRepository = new BookmarkRepository(database)
  noteRepository = new NoteRepository(database)
  practiceResponseRepository = new JsonRepository(database, 'practice-responses')
  examCategoryRepository = new JsonRepository(database, 'exam-categories')
  examStageRepository = new JsonRepository(database, 'exam-stages')
  subtopicRepository = new JsonRepository(database, 'subtopics')
}

const authenticateMiddleware = new AuthenticateMiddleware(userRepository)
const authService = createAuthService(userRepository, database, refreshTokenRepository)
const userService = createUserService(userRepository)
const examService = createExamService(examRepository)
const subjectService = createSubjectService(subjectRepository)
const topicService = createTopicService(topicRepository)
const courseService = createCourseService(courseRepository)
const lectureService = createLectureService(lectureRepository)
const lectureProgressService = createLectureProgressService(lectureProgressRepository, lectureRepository)
const studyMaterialService = createStudyMaterialService(studyMaterialRepository)
const questionService = createQuestionService(questionRepository)
const mockTestService = createMockTestService(mockTestRepository, questionRepository, examRepository)
const attemptService = createAttemptService(attemptRepository, mockTestRepository, questionRepository, resultRepository)
const resultService = createResultService(resultRepository)
const bookmarkService = createBookmarkService(bookmarkRepository)
const noteService = createNoteService(noteRepository)
const practiceResponseService = createPracticeResponseService(practiceResponseRepository, questionRepository)
const analyticsService = createAnalyticsService(attemptRepository, resultRepository)
const notificationService = createNotificationService(database, notificationRepository)
const currentAffairsService = createJsonCollectionService({
  database,
  collection: 'current-affairs',
  repository: currentAffairsRepository,
})
const previousPapersService = createJsonCollectionService({
  database,
  collection: 'previous-papers',
  repository: previousPapersRepository,
})
const examCategoryService = createCrudService(examCategoryRepository, ExamCategoryModel, 'Exam category')
const examStageService = createCrudService(examStageRepository, ExamStageModel, 'Exam stage')
const subtopicService = createCrudService(subtopicRepository, SubtopicModel, 'Subtopic')

const authController = new AuthController(authService)
const userController = new UserController(userService)
const examController = new ExamController(examService)
const subjectController = new SubjectController(subjectService)
const topicController = new TopicController(topicService)
const courseEnrollmentService = createCourseEnrollmentService(courseRepository, database, courseEnrollmentRepository)
const courseController = new CourseController(courseService, courseEnrollmentService)
const lectureController = new LectureController(lectureService, lectureProgressService)
const studyMaterialController = new StudyMaterialController(studyMaterialService)
const questionController = new QuestionController(questionService)
const mockTestController = new MockTestController(mockTestService)
const attemptController = new AttemptController(attemptService)
const resultController = new ResultController(resultService)
const bookmarkController = new BookmarkController(bookmarkService)
const noteController = new NoteController(noteService)
const practiceResponseController = new PracticeResponseController(practiceResponseService)
const analyticsController = new AnalyticsController(analyticsService)
const notificationController = new NotificationController(notificationService)
const currentAffairsController = createJsonCollectionController(currentAffairsService)
const previousPapersController = createJsonCollectionController(previousPapersService)
const examCategoryController = new CrudController(examCategoryService)
const examStageController = new CrudController(examStageService)
const subtopicController = new CrudController(subtopicService)

const router = createApiRoutes({
  currentAffairsController,
  previousPapersController,
  authController,
  authenticateMiddleware,
  userController,
  examController,
  subjectController,
  topicController,
  courseController,
  lectureController,
  studyMaterialController,
  questionController,
  mockTestController,
  attemptController,
  resultController,
  bookmarkController,
  noteController,
  practiceResponseController,
  analyticsController,
  notificationController,
  examCategoryController,
  examStageController,
  subtopicController,
  examCategoryValidators: {
    create: createExamCategoryValidator,
    update: updateExamCategoryValidator,
  },
  examStageValidators: {
    create: createExamStageValidator,
    update: updateExamStageValidator,
  },
  subtopicValidators: {
    create: createSubtopicValidator,
    update: updateSubtopicValidator,
  },
})

const app = createApp(router, logger)
const server = app.listen(env.PORT, () => {
  logger.info({
    port: env.PORT,
    url: env.APP_URL,
    persistence: env.PERSISTENCE,
    authDatabase: 'MongoDB Atlas',
    domainDatabase: isPostgresConnected ? 'PostgreSQL' : 'JSON (Fallback until PG credentials are set)',
  }, 'ExamPro backend listening')
})

const shutdown = async (signal) => {
  logger.info({ signal }, 'Shutdown requested')
  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, 'Server shutdown failed')
      process.exitCode = 1
    }
    try {
      if (env.PERSISTENCE === 'hybrid' || env.PERSISTENCE === 'mongodb') {
        await disconnectMongo()
      }
      if ((env.PERSISTENCE === 'hybrid' && isPostgresConnected) || env.PERSISTENCE === 'postgres') {
        await disconnectPostgres()
      }
    } catch (e) {
      logger.error({ err: e }, 'Error closing database connections')
    }
    process.exit()
  })
}

process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))
