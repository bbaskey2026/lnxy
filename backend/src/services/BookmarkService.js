import { createCrudService } from './CrudService.js'
import { BookmarkModel } from '../models/BookmarkModel.js'

export function createBookmarkService(bookmarkRepository) {
  const crudService = createCrudService(bookmarkRepository, BookmarkModel, 'Bookmark')
  return {
    ...crudService,
    listForUser: (userId) => bookmarkRepository.findByUser(userId),
    toggle: async (userId, dto) => {
      const existing = (await bookmarkRepository.findByUser(userId))
        .find((bookmark) => bookmark.entityType === dto.entityType && bookmark.entityId === dto.entityId)
      if (existing) {
        await bookmarkRepository.delete(existing.id)
        return { bookmarked: false }
      }
      const bookmark = await bookmarkRepository.create(BookmarkModel.create({ ...dto, userId }))
      return { bookmarked: true, bookmark }
    },
  }
}
