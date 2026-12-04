import { Router } from 'express'
import { z } from 'zod'
import { asyncHandler } from '../middleware/asyncHandler.js'
import { validateRequest } from '../middleware/validateRequest.js'

const responseValidator = z.object({
  questionId: z.string().min(1),
  selectedOptionIndex: z.number().int().nonnegative(),
})

export function createPracticeResponseRoutes(controller, authenticateMiddleware) {
  const router = Router()
  router.use(authenticateMiddleware.handle)
  router.get('/', asyncHandler(controller.list))
  router.post('/', validateRequest(responseValidator), asyncHandler(controller.submit))
  return router
}
