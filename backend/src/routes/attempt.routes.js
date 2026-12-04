import { Router } from 'express'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { z } from 'zod'

export function createAttemptRoutes(controller, authenticateMiddleware) {
  const router = Router()
  router.use(authenticateMiddleware.handle)
  router.get('/active/:mockTestId', asyncHandler(controller.getActive))
  router.get('/:attemptId', asyncHandler(controller.getById))
  router.post('/', validateRequest(z.object({ mockTestId: z.string().min(1) })), asyncHandler(controller.start))
  router.patch('/:attemptId/answers', validateRequest(z.object({
    questionId: z.string().min(1),
    selectedOptionIndex: z.number().int().nonnegative().nullable().optional(),
    markedForReview: z.boolean().optional(),
    timerSeconds: z.number().int().nonnegative().optional(),
  })), asyncHandler(controller.saveAnswer))
  router.patch('/:attemptId/timer', validateRequest(z.object({
    timerSeconds: z.number().int().nonnegative(),
  })), asyncHandler(controller.saveTimer))
  router.post('/:attemptId/submit', asyncHandler(controller.submit))
  return router
}
