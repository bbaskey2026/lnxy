import { z } from 'zod'

export const updateUserValidator = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  targetExam: z.string().trim().max(150).nullable().optional(),
  targetExams: z.array(z.string().trim().min(1).max(150)).max(20).optional(),
  primaryTargetExam: z.string().trim().max(150).nullable().optional(),
  role: z.enum(['super_admin', 'admin', 'content_manager', 'instructor', 'student']).optional(),
  status: z.enum(['active', 'suspended', 'inactive']).optional(),
})
