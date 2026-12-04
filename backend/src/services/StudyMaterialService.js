import { createCrudService } from './CrudService.js'
import { StudyMaterialModel } from '../models/StudyMaterialModel.js'

export function createStudyMaterialService(studyMaterialRepository) {
  return createCrudService(studyMaterialRepository, StudyMaterialModel, 'Study material')
}
