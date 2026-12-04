import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { authorize } from '../middleware/authorize.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { z } from 'zod'

export function createLectureRoutes(controller, authenticateMiddleware) {
  const router = Router()
  router.get('/progress', authenticateMiddleware.handle, asyncHandler(controller.listProgress))
  router.patch('/:lectureId/progress', authenticateMiddleware.handle, validateRequest(z.object({
    progressSeconds: z.number().int().nonnegative().optional(),
    completed: z.boolean().optional(),
  })), asyncHandler(controller.updateProgress))
  router.get('/', asyncHandler(controller.list))
  router.get('/:lectureId', asyncHandler(controller.getById))
  router.post('/', authenticateMiddleware.handle, authorize('admin', 'instructor'), asyncHandler(controller.create))
  router.patch('/:lectureId', authenticateMiddleware.handle, authorize('admin', 'instructor'), asyncHandler(controller.update))
  router.delete('/:lectureId', authenticateMiddleware.handle, authorize('admin'), asyncHandler(controller.delete))
  return router
}
