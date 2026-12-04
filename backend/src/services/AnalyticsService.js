export function createAnalyticsService(attemptRepository, resultRepository) {
  return {
    getForUser: async (userId) => {
      const attempts = await attemptRepository.findAll({ userId })
      const results = await resultRepository.findAll({ userId })
      const submittedAttempts = attempts.filter((attempt) => attempt.status === 'submitted')
      const averageAccuracy = results.length
        ? Number((results.reduce((sum, result) => sum + Number(result.accuracy), 0) / results.length).toFixed(1))
        : 0
      return {
        preparationProgress: averageAccuracy,
        studyHours: null,
        mockTestsTaken: submittedAttempts.length,
        averageAccuracy,
        weeklyPerformance: [],
        subjectAccuracy: [],
        topicAccuracy: [],
        strongTopics: [],
        weakTopics: [],
        recommendations: [],
      }
    },
  }
}
