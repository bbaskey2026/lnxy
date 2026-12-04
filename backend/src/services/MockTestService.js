import { createCrudService } from './CrudService.js'
import { MockTestModel } from '../models/MockTestModel.js'
import { ApiError } from '../utils/ApiError.js'

export function createMockTestService(mockTestRepository, questionRepository, examRepository) {
  const crudService = createCrudService(mockTestRepository, MockTestModel, 'Mock test')

  const list = async (filters = {}) => {
    const tests = (await crudService.list(filters)).filter((test) => test.isActive)
    const exams = await examRepository.findAll()
    const examsById = new Map(exams.map((exam) => [exam.id, exam]))

    return tests.map((test) => ({
      ...test,
      examination: examsById.get(test.examId)?.name ?? 'General',
      questionCount: (test.questionIds ?? []).length,
    }))
  }

  const getById = async (id) => {
    const test = await crudService.getById(id)
    if (!test.isActive) throw new ApiError('Mock test not found', 404, 'NOT_FOUND')
    const [hydratedTest] = await attachQuestions([test])
    return hydratedTest
  }

  const attachQuestions = async (tests) => {
    const [questions, exams] = await Promise.all([
      questionRepository.findAll(),
      examRepository.findAll(),
    ])
    const questionsById = new Map(questions.map((question) => [question.id, question]))
    const examsById = new Map(exams.map((exam) => [exam.id, exam]))

    return tests.map((test) => ({
      ...test,
      examination: examsById.get(test.examId)?.name ?? 'General',
      questions: (test.questionIds ?? []).map((questionId) => {
        const question = questionsById.get(questionId)
        if (!question) {
          throw new ApiError(`Mock test "${test.title}" references a missing question`, 500, 'DATA_INTEGRITY_ERROR')
        }
        return {
          id: question.id,
          subject: question.subject ?? 'General',
          text: question.text,
          options: question.options,
          correctIndex: question.correctOptionIndex,
          explanation: question.explanation,
        }
      }),
    }))
  }

  return { ...crudService, list, getById, attachQuestions }
}
