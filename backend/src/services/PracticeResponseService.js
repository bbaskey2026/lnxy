import { PracticeResponseModel } from '../models/PracticeResponseModel.js'
import { ApiError } from '../utils/ApiError.js'

export function createPracticeResponseService(responseRepository, questionRepository) {
  return {
    listForUser: (userId) => responseRepository.findAll({ userId }),
    submitForUser: async (userId, dto) => {
      const question = await questionRepository.findById(dto.questionId)
      if (!question) throw new ApiError('Question not found', 404, 'NOT_FOUND')
      if (dto.selectedOptionIndex >= question.options.length) {
        throw new ApiError('Selected answer is not valid for this question', 400, 'VALIDATION_ERROR')
      }
      return responseRepository.create(PracticeResponseModel.create({
        ...dto,
        userId,
        isCorrect: dto.selectedOptionIndex === question.correctOptionIndex,
      }))
    },
  }
}
