import { createCrudService } from './CrudService.js'
import { NoteModel } from '../models/NoteModel.js'
import { ApiError } from '../utils/ApiError.js'

export function createNoteService(noteRepository) {
  return {
    ...createCrudService(noteRepository, NoteModel, 'Note'),
    listForUser: (userId) => noteRepository.findByUser(userId),
    createForUser: (userId, dto) => noteRepository.create(NoteModel.create({ ...dto, userId })),
    updateForUser: async (userId, noteId, dto) => {
      const note = await noteRepository.findById(noteId)
      if (!note || note.userId !== userId) throw new ApiError('Note not found', 404, 'NOT_FOUND')
      return noteRepository.update(noteId, dto)
    },
    deleteForUser: async (userId, noteId) => {
      const note = await noteRepository.findById(noteId)
      if (!note || note.userId !== userId) throw new ApiError('Note not found', 404, 'NOT_FOUND')
      await noteRepository.delete(noteId)
    },
  }
}
