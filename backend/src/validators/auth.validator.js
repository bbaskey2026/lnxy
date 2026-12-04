import { z } from 'zod'

export const registerValidator = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(72),
  targetExam: z.string().trim().max(150).optional(),
  targetExams: z.array(z.string().trim().min(1).max(150)).max(20).optional(),
  primaryTargetExam: z.string().trim().max(150).nullable().optional(),
})

export const loginValidator = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(72),
})
