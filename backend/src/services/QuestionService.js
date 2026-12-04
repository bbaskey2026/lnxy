import { createCrudService } from './CrudService.js'
import { QuestionModel } from '../models/QuestionModel.js'

export function createQuestionService(questionRepository) {
  return createCrudService(questionRepository, QuestionModel, 'Question')
}
