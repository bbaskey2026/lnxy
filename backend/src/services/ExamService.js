import { createCrudService } from './CrudService.js'
import { ExamModel } from '../models/ExamModel.js'
import { ApiError } from '../utils/ApiError.js'

export function createExamService(examRepository) {
  const crudService = createCrudService(examRepository, ExamModel, 'Examination')
  return {
    ...crudService,
    create: async (dto) => {
      const exam = ExamModel.create(dto)
      const duplicate = (await examRepository.findAll()).find((item) => item.slug === exam.slug)
      if (duplicate) throw new ApiError('An examination with this name or slug already exists', 409, 'CONFLICT')
      return examRepository.create(exam)
    },
  }
}
