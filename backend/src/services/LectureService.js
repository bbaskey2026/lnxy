import { createCrudService } from './CrudService.js'
import { LectureModel } from '../models/LectureModel.js'

export function createLectureService(lectureRepository) {
  return createCrudService(lectureRepository, LectureModel, 'Lecture')
}
