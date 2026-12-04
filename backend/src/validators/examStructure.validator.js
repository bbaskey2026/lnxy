import { z } from 'zod'

const slug = z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional()

export const createExamCategoryValidator = z.object({
  name: z.string().trim().min(2).max(150),
  slug,
  description: z.string().trim().max(3000).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
})

export const updateExamCategoryValidator = createExamCategoryValidator.partial()

export const createExamStageValidator = z.object({
  examId: z.string().trim().min(1).max(64),
  name: z.string().trim().min(2).max(150),
  slug,
  description: z.string().trim().max(3000).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  durationMinutes: z.number().int().nonnegative().optional(),
  totalMarks: z.number().nonnegative().optional(),
  negativeMarking: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
})

export const updateExamStageValidator = createExamStageValidator.partial()

export const createSubtopicValidator = z.object({
  topicId: z.string().trim().min(1).max(64),
  name: z.string().trim().min(2).max(150),
  slug,
  description: z.string().trim().max(3000).optional(),
  sortOrder: z.number().int().nonnegative().optional(),
  isActive: z.boolean().optional(),
})

export const updateSubtopicValidator = createSubtopicValidator.partial()
