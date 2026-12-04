import { createCrudService } from './CrudService.js'
import { CourseModel } from '../models/CourseModel.js'

export function createCourseService(courseRepository) {
  return createCrudService(courseRepository, CourseModel, 'Course')
}
