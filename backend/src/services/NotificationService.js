import { ApiError } from '../utils/ApiError.js'

export function createNotificationService(database = null, notificationRepository = null) {
  return {
    listForUser: async (userId) => {
      if (notificationRepository && typeof notificationRepository.listForUser === 'function') {
        return notificationRepository.listForUser(userId)
      }
      const notifications = await database.read('notifications')
      const userNotifications = await database.read('user-notifications')
      return notifications
        .filter((item) => userNotifications.some((link) => link.notificationId === item.id && link.userId === userId))
        .map((item) => ({
          ...item,
          isRead: Boolean(userNotifications.find((link) => link.notificationId === item.id && link.userId === userId)?.isRead),
        }))
    },

    markRead: async (userId, notificationId) => {
      if (notificationRepository && typeof notificationRepository.markRead === 'function') {
        const updated = await notificationRepository.markRead(userId, notificationId)
        if (!updated) throw new ApiError('Notification not found', 404, 'NOT_FOUND')
        return updated
      }
      const links = await database.read('user-notifications')
      const link = links.find((item) => item.userId === userId && item.notificationId === notificationId)
      if (!link) throw new ApiError('Notification not found', 404, 'NOT_FOUND')
      link.isRead = true
      link.readAt = new Date().toISOString()
      await database.write('user-notifications', links)
      return link
    },
  }
}
