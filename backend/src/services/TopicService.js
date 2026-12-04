import { createCrudService } from './CrudService.js'
import { TopicModel } from '../models/TopicModel.js'

export function createTopicService(topicRepository) {
  return createCrudService(topicRepository, TopicModel, 'Topic')
}
