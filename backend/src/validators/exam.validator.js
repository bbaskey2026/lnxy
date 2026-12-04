import { z } from 'zod'

export const createExamValidator = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  categoryId: z.string().trim().max(64).nullable().optional(),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().max(3000).optional(),
  eligibility: z.string().trim().max(3000).optional(),
  pattern: z.string().trim().max(3000).optional(),
  syllabus: z.array(z.string()).optional(),
  subjects: z.array(z.string()).optional(),
  examStages: z.array(z.string()).optional(),
  markingScheme: z.record(z.string(), z.unknown()).optional(),
  languageSupport: z.array(z.string()).optional(),
  notifications: z.array(z.record(z.string(), z.unknown())).optional(),
  totalMarks: z.number().int().nonnegative().optional(),
  durationMinutes: z.number().int().positive().optional(),
  negativeMarking: z.number().min(0).max(5).optional(),
  isActive: z.boolean().optional(),
})

export const updateExamValidator = createExamValidator.partial()
