import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { mockTestService } from '../../services/mockTestService'

export const fetchMockTests = createAsyncThunk(
  'mockTests/fetchAll',
  async () => mockTestService.list(),
)

export const fetchMockTest = createAsyncThunk(
  'mockTests/fetchById',
  async (testId) => mockTestService.getById(testId),
)

const loadAttempt = async (testId) => {
  const activeAttempt = await mockTestService.getActiveAttempt(testId)
  const attempt = activeAttempt ?? await mockTestService.startAttempt(testId)
  return { testId, attempt }
}

export const startTest = createAsyncThunk('mockTests/startTest', loadAttempt)
export const restoreTest = createAsyncThunk('mockTests/restoreTest', loadAttempt)

export const saveAnswer = createAsyncThunk(
  'mockTests/saveAnswer',
  async ({ questionId, optionIndex }, { getState }) => {
    const { attemptId, timerSeconds, reviewIds } = getState().mockTests
    if (!attemptId) throw new Error('No active test attempt.')
    await mockTestService.saveAnswer(attemptId, {
      questionId,
      selectedOptionIndex: optionIndex,
      markedForReview: reviewIds.includes(questionId),
      timerSeconds,
    })
    return { questionId, optionIndex }
  },
)

export const clearAnswer = createAsyncThunk(
  'mockTests/clearAnswer',
  async (questionId, { getState }) => {
    const { attemptId, timerSeconds, reviewIds } = getState().mockTests
    if (!attemptId) throw new Error('No active test attempt.')
    await mockTestService.saveAnswer(attemptId, {
      questionId,
      selectedOptionIndex: null,
      markedForReview: reviewIds.includes(questionId),
      timerSeconds,
    })
    return questionId
  },
)

export const toggleReview = createAsyncThunk(
  'mockTests/toggleReview',
  async ({ questionId, markedForReview }, { getState }) => {
    const { attemptId, timerSeconds, reviewIds, answers } = getState().mockTests
    if (!attemptId) throw new Error('No active test attempt.')
    const answer = { questionId, markedForReview, timerSeconds }
    if (answers[questionId] !== undefined) answer.selectedOptionIndex = answers[questionId]
    await mockTestService.saveAnswer(attemptId, answer)
    return { questionId, markedForReview }
  },
)

export const syncAttemptTimer = createAsyncThunk(
  'mockTests/syncTimer',
  async (_, { getState }) => {
    const { attemptId, timerSeconds } = getState().mockTests
    if (!attemptId) throw new Error('No active test attempt.')
    await mockTestService.saveTimer(attemptId, timerSeconds)
    return timerSeconds
  },
)

export const submitTest = createAsyncThunk(
  'mockTests/submitTest',
  async (_, { getState }) => {
    const { attemptId } = getState().mockTests
    if (!attemptId) throw new Error('No active test attempt.')
    await mockTestService.saveTimer(attemptId, getState().mockTests.timerSeconds)
    const response = await mockTestService.submitAttempt(attemptId)
    if (!response.result) throw new Error('The submitted test result was not returned.')
    return {
      testId: response.result.mockTestId,
      totalMarks: Number(response.result.totalMarks),
      obtainedMarks: Number(response.result.obtainedMarks),
      correct: response.result.correctCount,
      incorrect: response.result.incorrectCount,
      unattempted: response.result.unattemptedCount,
      accuracy: Number(response.result.accuracy),
      timeConsumedSeconds: response.result.timeConsumedSeconds,
    }
  },
)

const initialState = {
  availableTests: [],
  loading: false,
  error: null,
  selectedTestId: null,
  attemptId: null,
  attemptStatus: 'idle',
  attemptError: null,
  activeQuestionIndex: 0,
  answers: {},
  reviewIds: [],
  timerSeconds: 3600,
  testStatus: 'idle',
  submitting: false,
  result: null,
}

const applyAttempt = (state, { testId, attempt }) => {
  state.selectedTestId = testId
  state.attemptId = attempt.id
  state.answers = attempt.answers ?? {}
  state.reviewIds = attempt.reviewIds ?? []
  state.timerSeconds = attempt.timerSeconds
  state.activeQuestionIndex = 0
  state.testStatus = 'in_progress'
  state.attemptStatus = 'ready'
  state.attemptError = null
  state.result = null
}

const mockTestSlice = createSlice({
  name: 'mockTests',
  initialState,
  reducers: {
    setActiveQuestion(state, action) {
      state.activeQuestionIndex = action.payload
    },
    tickTimer(state) {
      state.timerSeconds = Math.max(0, state.timerSeconds - 1)
    },
    clearMockTestAttempt() {
      return initialState
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMockTests.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchMockTests.fulfilled, (state, action) => {
        state.loading = false
        state.availableTests = action.payload
      })
      .addCase(fetchMockTests.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(fetchMockTest.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchMockTest.fulfilled, (state, action) => {
        state.loading = false
        const index = state.availableTests.findIndex((test) => test.id === action.payload.id)
        if (index === -1) state.availableTests.push(action.payload)
        else state.availableTests[index] = action.payload
      })
      .addCase(fetchMockTest.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(startTest.pending, (state) => {
        state.attemptStatus = 'loading'
        state.attemptError = null
      })
      .addCase(startTest.fulfilled, (state, action) => applyAttempt(state, action.payload))
      .addCase(startTest.rejected, (state, action) => {
        state.attemptStatus = 'failed'
        state.attemptError = action.error.message
      })
      .addCase(restoreTest.pending, (state) => {
        state.attemptStatus = 'loading'
        state.attemptError = null
      })
      .addCase(restoreTest.fulfilled, (state, action) => applyAttempt(state, action.payload))
      .addCase(restoreTest.rejected, (state, action) => {
        state.attemptStatus = 'failed'
        state.attemptError = action.error.message
      })
      .addCase(saveAnswer.pending, (state, action) => {
        state.answers[action.meta.arg.questionId] = action.meta.arg.optionIndex
        state.attemptError = null
      })
      .addCase(saveAnswer.rejected, (state, action) => {
        state.attemptError = action.error.message
      })
      .addCase(clearAnswer.pending, (state, action) => {
        delete state.answers[action.meta.arg]
        state.attemptError = null
      })
      .addCase(clearAnswer.rejected, (state, action) => {
        state.attemptError = action.error.message
      })
      .addCase(toggleReview.pending, (state, action) => {
        const { questionId, markedForReview } = action.meta.arg
        state.reviewIds = markedForReview
          ? [...new Set([...state.reviewIds, questionId])]
          : state.reviewIds.filter((id) => id !== questionId)
        state.attemptError = null
      })
      .addCase(toggleReview.rejected, (state, action) => {
        state.attemptError = action.error.message
      })
      .addCase(syncAttemptTimer.rejected, (state, action) => {
        state.attemptError = action.error.message
      })
      .addCase(syncAttemptTimer.pending, (state) => {
        state.attemptError = null
      })
      .addCase(submitTest.pending, (state) => {
        state.submitting = true
        state.attemptError = null
      })
      .addCase(submitTest.fulfilled, (state, action) => {
        state.submitting = false
        state.result = action.payload
        state.testStatus = 'submitted'
      })
      .addCase(submitTest.rejected, (state, action) => {
        state.submitting = false
        state.attemptError = action.error.message
      })
  },
})

export const { clearMockTestAttempt, setActiveQuestion, tickTimer } = mockTestSlice.actions
export default mockTestSlice.reducer
