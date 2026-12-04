import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { axiosClient } from '../../api/axiosClient'
import { platformService } from '../../services/platformService'

export const fetchPracticeQuestions = createAsyncThunk('practice/fetchQuestions', async () => {
  const [questions, examsResponse, subjectsResponse, topicsResponse, responses] = await Promise.all([
    platformService.listQuestions(),
    axiosClient.get('/exams'),
    axiosClient.get('/subjects'),
    axiosClient.get('/topics'),
    platformService.listPracticeResponses(),
  ])
  const exams = new Map(examsResponse.data.data.map((exam) => [exam.id, exam.name]))
  const subjects = new Map(subjectsResponse.data.data.map((subject) => [subject.id, subject.name]))
  const topics = new Map(topicsResponse.data.data.map((topic) => [topic.id, topic.name]))

  return {
    questions: questions.map((question) => ({
      ...question,
      examination: exams.get(question.examId) ?? question.examination ?? '',
      subject: subjects.get(question.subjectId) ?? question.subject ?? '',
      chapter: topics.get(question.topicId) ?? question.chapter ?? '',
      correctIndex: question.correctOptionIndex,
      previousYear: question.isPreviousYear,
    })),
    responses: responses.slice().sort((left, right) => (
      new Date(left.answeredAt).getTime() - new Date(right.answeredAt).getTime()
    )),
  }
})

export const answerPractice = createAsyncThunk(
  'practice/answer',
  ({ questionId, optionIndex }) => platformService.submitPracticeResponse({
    questionId,
    selectedOptionIndex: optionIndex,
  }),
)

const practiceSlice = createSlice({
  name: 'practice',
  initialState: {
    questions: [],
    activeIndex: 0,
    answers: {},
    history: [],
    pendingAnswer: null,
    mode: 'instant',
    loading: false,
    submitting: false,
    error: null,
  },
  reducers: {
    setPracticeMode(state, action) {
      state.mode = action.payload
    },
    setPracticeIndex(state, action) {
      state.activeIndex = action.payload
    },
    clearPracticeData(state) {
      state.answers = {}
      state.history = []
      state.pendingAnswer = null
      state.submitting = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPracticeQuestions.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchPracticeQuestions.fulfilled, (state, action) => {
        state.loading = false
        state.questions = action.payload.questions
        state.history = action.payload.responses.map((response) => ({
          questionId: response.questionId,
          correct: response.isCorrect,
          answeredAt: response.answeredAt,
        }))
        state.answers = action.payload.responses.reduce((answers, response) => ({
          ...answers,
          [response.questionId]: response.selectedOptionIndex,
        }), {})
      })
      .addCase(fetchPracticeQuestions.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(answerPractice.pending, (state, action) => {
        state.submitting = true
        state.error = null
        state.pendingAnswer = {
          questionId: action.meta.arg.questionId,
          previousAnswer: state.answers[action.meta.arg.questionId],
        }
        state.answers[action.meta.arg.questionId] = action.meta.arg.optionIndex
      })
      .addCase(answerPractice.fulfilled, (state, action) => {
        state.submitting = false
        state.answers[action.payload.questionId] = action.payload.selectedOptionIndex
        state.pendingAnswer = null
        state.history.push({
          questionId: action.payload.questionId,
          correct: action.payload.isCorrect,
          answeredAt: action.payload.answeredAt,
        })
      })
      .addCase(answerPractice.rejected, (state, action) => {
        state.submitting = false
        if (state.pendingAnswer?.previousAnswer === undefined) {
          delete state.answers[action.meta.arg.questionId]
        } else {
          state.answers[action.meta.arg.questionId] = state.pendingAnswer.previousAnswer
        }
        state.pendingAnswer = null
        state.error = action.error.message
      })
  },
})

export const { clearPracticeData, setPracticeIndex, setPracticeMode } = practiceSlice.actions
export default practiceSlice.reducer
