import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { platformService } from '../../services/platformService'

const formatDuration = (seconds = 0) => {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

export const fetchLectures = createAsyncThunk('lectures/fetchLectures', async () => {
  const [lectures, progress] = await Promise.all([
    platformService.listLectures(),
    platformService.listLectureProgress(),
  ])
  const progressByLecture = new Map(progress.map((item) => [item.lectureId, item]))

  return lectures
    .slice()
    .sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0))
    .map((lecture) => {
      const savedProgress = progressByLecture.get(lecture.id)
      return {
        ...lecture,
        module: lecture.moduleName ?? (lecture.moduleId ? `Module ${lecture.moduleId}` : 'Course content'),
        duration: formatDuration(lecture.durationSeconds),
        seconds: savedProgress?.progressSeconds ?? 0,
        completed: savedProgress?.completed ?? false,
      }
    })
})

export const updateProgress = createAsyncThunk(
  'lectures/updateProgress',
  ({ lectureId, seconds, completed }, { getState }) => {
    const lecture = getState().lectures.items.find((item) => item.id === lectureId)
    if (!lecture) throw new Error('Lecture not found.')
    return platformService.updateLectureProgress(lectureId, {
      progressSeconds: seconds,
      completed: completed ?? lecture.completed,
    })
  },
)

export const toggleCompleted = createAsyncThunk(
  'lectures/toggleCompleted',
  ({ lectureId, completed }, { getState }) => {
    const lecture = getState().lectures.items.find((item) => item.id === lectureId)
    if (!lecture) throw new Error('Lecture not found.')
    return platformService.updateLectureProgress(lecture.id, {
      progressSeconds: lecture.seconds,
      completed,
    })
  },
)

const lectureSlice = createSlice({
  name: 'lectures',
  initialState: {
    items: [],
    selectedLectureId: null,
    pendingCompletion: null,
    loading: false,
    error: null,
  },
  reducers: {
    selectLecture(state, action) {
      state.selectedLectureId = action.payload
    },
    clearLectureProgress(state) {
      state.items = []
      state.selectedLectureId = null
      state.pendingCompletion = null
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchLectures.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchLectures.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
        if (!state.items.some((lecture) => lecture.id === state.selectedLectureId)) {
          state.selectedLectureId = state.items[0]?.id ?? null
        }
      })
      .addCase(fetchLectures.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(updateProgress.pending, (state, action) => {
        const lecture = state.items.find((item) => item.id === action.meta.arg.lectureId)
        if (lecture) lecture.seconds = action.meta.arg.seconds
        state.error = null
      })
      .addCase(updateProgress.fulfilled, (state, action) => {
        const lecture = state.items.find((item) => item.id === action.payload.lectureId)
        if (lecture) {
          lecture.seconds = action.payload.progressSeconds
          lecture.completed = action.payload.completed
        }
      })
      .addCase(updateProgress.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(toggleCompleted.pending, (state, action) => {
        const { lectureId, completed } = action.meta.arg
        const lecture = state.items.find((item) => item.id === lectureId)
        const wasCompleted = lecture?.completed ?? false
        if (lecture) lecture.completed = completed
        state.pendingCompletion = { lectureId, wasCompleted }
        state.error = null
      })
      .addCase(toggleCompleted.fulfilled, (state, action) => {
        const lecture = state.items.find((item) => item.id === action.payload.lectureId)
        if (lecture) lecture.completed = action.payload.completed
        state.pendingCompletion = null
      })
      .addCase(toggleCompleted.rejected, (state, action) => {
          const { lectureId } = action.meta.arg
        const lecture = state.items.find((item) => item.id === lectureId)
        if (lecture && state.pendingCompletion) lecture.completed = state.pendingCompletion.wasCompleted
        state.pendingCompletion = null
        state.error = action.error.message
      })
  },
})

export const { clearLectureProgress, selectLecture } = lectureSlice.actions
export default lectureSlice.reducer
