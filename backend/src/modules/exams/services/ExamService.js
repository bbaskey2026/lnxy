import crypto from 'node:crypto'
import { ConflictError } from '../../../core/errors/ConflictError.js'
import { NotFoundError } from '../../../core/errors/NotFoundError.js'

export function createExamService({ examRepository }) {
  const getById = async (id) => {
    const exam = await examRepository.findById(id)
    if (!exam) throw new NotFoundError('Examination')
    return exam
  }

  return {
    list: () => examRepository.findAll(),
    getById,
    create: async (dto) => {
      const slug = dto.slug ?? dto.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      const existing = (await examRepository.findAll()).find((exam) => exam.slug === slug)
      if (existing) throw new ConflictError('An examination with this name or slug already exists')
      return examRepository.create({
        id: crypto.randomUUID(),
        ...dto,
        slug,
        subjects: dto.subjects ?? [],
        status: 'draft',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
    },

    update: async (id, dto) => {
      await getById(id)
      const exam = await examRepository.update(id, dto)
      if (!exam) throw new NotFoundError('Examination')
      return exam
    },

    delete: async (id) => {
      await getById(id)
      await examRepository.delete(id)
    },
  }
}
