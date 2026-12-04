import crypto from 'node:crypto'

export class PracticeResponseModel {
  static create(dto) {
    const now = new Date().toISOString()
    return {
      id: crypto.randomUUID(),
      userId: dto.userId,
      questionId: dto.questionId,
      selectedOptionIndex: dto.selectedOptionIndex,
      isCorrect: dto.isCorrect,
      answeredAt: now,
      createdAt: now,
    }
  }
}
