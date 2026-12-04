import crypto from 'node:crypto'
import { PostgresRepository } from './PostgresRepository.js'

export class PostgresExamRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'exams')
  }
}

export class PostgresSubjectRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'subjects')
  }
}

export class PostgresTopicRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'topics')
  }
}

export class PostgresCourseRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'courses')
  }
}

export class PostgresLectureRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'lectures')
  }
}

export class PostgresLectureProgressRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'lecture_progress')
  }

  async upsertForUser(userId, lectureId, progress) {
    const query = `
      INSERT INTO lecture_progress (id, user_id, lecture_id, progress_seconds, completed)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id, lecture_id)
      DO UPDATE SET
        progress_seconds = EXCLUDED.progress_seconds,
        completed = EXCLUDED.completed,
        updated_at = NOW()
      RETURNING *
    `
    const { rows } = await this.pool.query(query, [
      crypto.randomUUID(),
      userId,
      lectureId,
      progress.progressSeconds,
      progress.completed,
    ])
    return this._fromRow(rows[0])
  }
}

export class PostgresStudyMaterialRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'study_materials')
  }
}

export class PostgresQuestionRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'questions')
  }

  _toRow(data) {
    const row = super._toRow(data)
    if ('correct_option_index' in row) {
      row.correct_option_id = row.correct_option_index === null ? null : String(row.correct_option_index)
      delete row.correct_option_index
    }
    return row
  }

  _fromRow(row) {
    const question = super._fromRow(row)
    if (!question || question.correctOptionId == null) return question

    const correctOptionIndex = Number(question.correctOptionId)
    return Number.isInteger(correctOptionIndex)
      ? { ...question, correctOptionIndex }
      : question
  }
}

export class PostgresMockTestRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'mock_tests')
  }

  _toRow(data) {
    const { questionIds, ...record } = data
    return super._toRow(questionIds === undefined ? record : { ...record, questions: questionIds })
  }

  _fromRow(row) {
    const test = super._fromRow(row)
    if (!test) return null

    const questions = test.questionIds ?? test.questions
    const questionIds = Array.isArray(questions)
      ? questions.map((question) => (typeof question === 'string' ? question : question?.id)).filter(Boolean)
      : []
    return { ...test, questionIds }
  }
}

export class PostgresAttemptRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'attempts')
  }
}

export class PostgresResultRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'results')
  }
}

export class PostgresBookmarkRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'bookmarks')
  }

  findByUser(userId) {
    return this.findAll({ userId })
  }
}

export class PostgresNoteRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'notes')
  }

  findByUser(userId) {
    return this.findAll({ userId })
  }
}

export class PostgresPracticeResponseRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'practice_responses')
  }
}

export class PostgresCourseEnrollmentRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'course_enrollments')
  }

  async listForUser(userId) {
    return this.findAll({ userId })
  }
}

export class PostgresNotificationRepository extends PostgresRepository {
  constructor(pool) {
    super(pool, 'notifications')
  }

  async listForUser(userId) {
    const query = `
      SELECT n.*, COALESCE(un.is_read, false) AS "isRead"
      FROM notifications n
      INNER JOIN user_notifications un ON un.notification_id = n.id
      WHERE un.user_id = $1
      ORDER BY n.created_at DESC
    `
    const { rows } = await this.pool.query(query, [userId])
    return rows.map((r) => this._fromRow(r))
  }

  async markRead(userId, notificationId) {
    const query = `
      UPDATE user_notifications
      SET is_read = true, read_at = NOW()
      WHERE user_id = $1 AND notification_id = $2
      RETURNING *
    `
    const { rows } = await this.pool.query(query, [userId, notificationId])
    return rows[0] || null
  }
}

export { PostgresRepository }
