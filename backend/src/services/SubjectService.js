import { createCrudService } from './CrudService.js'
import { SubjectModel } from '../models/SubjectModel.js'

export function createSubjectService(subjectRepository) {
  return createCrudService(subjectRepository, SubjectModel, 'Subject')
}
