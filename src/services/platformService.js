import { axiosClient } from '../api/axiosClient'

const requestData = async (request, fallbackMessage) => {
  try {
    const response = await request
    return response.data.data
  } catch (error) {
    throw new Error(error.response?.data?.error?.message ?? fallbackMessage)
  }
}

export const platformService = {
  listCurrentAffairs: () => requestData(axiosClient.get('/current-affairs'), 'Unable to load current affairs.'),
  listStudyMaterials: () => requestData(axiosClient.get('/study-materials'), 'Unable to load study materials.'),
  listLectures: () => requestData(axiosClient.get('/lectures'), 'Unable to load lectures.'),
  listLectureProgress: () => requestData(axiosClient.get('/lectures/progress'), 'Unable to load lecture progress.'),
  updateLectureProgress: (lectureId, changes) => requestData(
    axiosClient.patch(`/lectures/${lectureId}/progress`, changes),
    'Unable to save lecture progress.',
  ),
  listQuestions: () => requestData(axiosClient.get('/questions'), 'Unable to load practice questions.'),
  listPracticeResponses: () => requestData(axiosClient.get('/practice-responses'), 'Unable to load practice history.'),
  submitPracticeResponse: (response) => requestData(
    axiosClient.post('/practice-responses', response),
    'Unable to save practice response.',
  ),
  listPreviousPapers: () => requestData(axiosClient.get('/previous-papers'), 'Unable to load previous papers.'),
  getAnalytics: () => requestData(axiosClient.get('/analytics/me'), 'Unable to load analytics.'),
  listNotifications: () => requestData(axiosClient.get('/notifications'), 'Unable to load notifications.'),
  listBookmarks: () => requestData(axiosClient.get('/bookmarks'), 'Unable to load bookmarks.'),
  toggleBookmark: (bookmark) => requestData(
    axiosClient.post('/bookmarks/toggle', bookmark),
    'Unable to update bookmark.',
  ),
  listNotes: () => requestData(axiosClient.get('/notes'), 'Unable to load notes.'),
  createNote: (note) => requestData(axiosClient.post('/notes', note), 'Unable to create note.'),
  updateNote: (noteId, changes) => requestData(
    axiosClient.patch(`/notes/${noteId}`, changes),
    'Unable to update note.',
  ),
  deleteNote: (noteId) => requestData(axiosClient.delete(`/notes/${noteId}`), 'Unable to delete note.'),
  markNotificationRead: (notificationId) => requestData(
    axiosClient.patch(`/notifications/${notificationId}/read`),
    'Unable to update notification.',
  ),
  listUsers: () => requestData(axiosClient.get('/users'), 'Unable to load users.'),
  createExam: (exam) => requestData(axiosClient.post('/exams', exam), 'Unable to create examination.'),
  updateExam: (examId, changes) => requestData(axiosClient.patch(`/exams/${examId}`, changes), 'Unable to update examination.'),
  updateUser: (userId, changes) => requestData(axiosClient.patch(`/users/${userId}`, changes), 'Unable to update user.'),
}
