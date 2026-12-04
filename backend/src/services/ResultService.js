import { ResultModel } from '../models/ResultModel.js'
import { ApiError } from '../utils/ApiError.js'

export function createResultService(resultRepository) {
  return {
    listForUser: (userId) => resultRepository.findAll({ userId }),
    getByAttempt: async (userId, attemptId) => {
      const result = (await resultRepository.findAll({ userId, attemptId }))[0]
      if (!result) throw new ApiError('Result not found', 404, 'NOT_FOUND')
      return result
    },
    create: (dto) => resultRepository.create(ResultModel.create(dto)),
  }
}
