import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'

export function createExamStructureRoutes({
  categoryController,
  stageController,
  subtopicController,
  authenticateMiddleware,
  categoryValidators,
  stageValidators,
  subtopicValidators,
}) {
  const router = Router()

  router.get('/categories', asyncHandler(categoryController.list))
  router.get('/categories/:id', asyncHandler(categoryController.getById))
  router.post('/categories', authenticateMiddleware.handle, authorize('super_admin', 'admin', 'content_manager'), validateRequest(categoryValidators.create), asyncHandler(categoryController.create))
  router.patch('/categories/:id', authenticateMiddleware.handle, authorize('super_admin', 'admin', 'content_manager'), validateRequest(categoryValidators.update), asyncHandler(categoryController.update))
  router.delete('/categories/:id', authenticateMiddleware.handle, authorize('super_admin', 'admin'), asyncHandler(categoryController.delete))

  router.get('/stages', asyncHandler(stageController.list))
  router.get('/stages/:id', asyncHandler(stageController.getById))
  router.post('/stages', authenticateMiddleware.handle, authorize('super_admin', 'admin', 'content_manager', 'instructor'), validateRequest(stageValidators.create), asyncHandler(stageController.create))
  router.patch('/stages/:id', authenticateMiddleware.handle, authorize('super_admin', 'admin', 'content_manager', 'instructor'), validateRequest(stageValidators.update), asyncHandler(stageController.update))
  router.delete('/stages/:id', authenticateMiddleware.handle, authorize('super_admin', 'admin'), asyncHandler(stageController.delete))

  router.get('/subtopics', asyncHandler(subtopicController.list))
  router.get('/subtopics/:id', asyncHandler(subtopicController.getById))
  router.post('/subtopics', authenticateMiddleware.handle, authorize('super_admin', 'admin', 'content_manager', 'instructor'), validateRequest(subtopicValidators.create), asyncHandler(subtopicController.create))
  router.patch('/subtopics/:id', authenticateMiddleware.handle, authorize('super_admin', 'admin', 'content_manager', 'instructor'), validateRequest(subtopicValidators.update), asyncHandler(subtopicController.update))
  router.delete('/subtopics/:id', authenticateMiddleware.handle, authorize('super_admin', 'admin'), asyncHandler(subtopicController.delete))

  return router
}
