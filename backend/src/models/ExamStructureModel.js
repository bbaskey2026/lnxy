import crypto from 'node:crypto'

function createSlug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

export class ExamCategoryModel {
  static create(dto) {
    const now = new Date().toISOString()
    return {
      id: crypto.randomUUID(),
      name: dto.name,
      slug: dto.slug ?? createSlug(dto.name),
      description: dto.description ?? '',
      sortOrder: dto.sortOrder ?? 0,
      isActive: dto.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    }
  }
}

export class ExamStageModel {
  static create(dto) {
    const now = new Date().toISOString()
    return {
      id: crypto.randomUUID(),
      examId: dto.examId,
      name: dto.name,
      slug: dto.slug ?? createSlug(dto.name),
      description: dto.description ?? '',
      sortOrder: dto.sortOrder ?? 0,
      durationMinutes: dto.durationMinutes ?? 0,
      totalMarks: dto.totalMarks ?? 0,
      negativeMarking: dto.negativeMarking ?? 0,
      isActive: dto.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    }
  }
}

export class SubtopicModel {
  static create(dto) {
    const now = new Date().toISOString()
    return {
      id: crypto.randomUUID(),
      topicId: dto.topicId,
      name: dto.name,
      slug: dto.slug ?? createSlug(dto.name),
      description: dto.description ?? '',
      sortOrder: dto.sortOrder ?? 0,
      isActive: dto.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    }
  }
}
