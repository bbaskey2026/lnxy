import { axiosClient } from '../api/axiosClient'

const requestData = async (request, fallbackMessage) => {
  try {
    const response = await request
    return response.data.data
  } catch (error) {
    throw new Error(error.response?.data?.error?.message ?? fallbackMessage)
  }
}

export const mockTestService = {
  async list() {
    return requestData(axiosClient.get('/mock-tests'), 'Unable to load mock tests.')
  },

  async getById(testId) {
    return requestData(axiosClient.get(`/mock-tests/${testId}`), 'Unable to load this mock test.')
  },

  startAttempt: (mockTestId) => requestData(
    axiosClient.post('/attempts', { mockTestId }),
    'Unable to start this mock test.',
  ),
  getActiveAttempt: (mockTestId) => requestData(
    axiosClient.get(`/attempts/active/${mockTestId}`),
    'Unable to restore this mock test.',
  ),
  saveAnswer: (attemptId, answer) => requestData(
    axiosClient.patch(`/attempts/${attemptId}/answers`, answer),
    'Unable to save your test response.',
  ),
  saveTimer: (attemptId, timerSeconds) => requestData(
    axiosClient.patch(`/attempts/${attemptId}/timer`, { timerSeconds }),
    'Unable to save the remaining time.',
  ),
  submitAttempt: (attemptId) => requestData(
    axiosClient.post(`/attempts/${attemptId}/submit`),
    'Unable to submit this mock test.',
  ),
}
