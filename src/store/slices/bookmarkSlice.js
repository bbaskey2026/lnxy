import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { platformService } from '../../services/platformService'

const normalizeBookmark = (bookmark) => ({
  bookmarkId: bookmark.id,
  id: bookmark.entityId,
  type: bookmark.entityType,
  title: bookmark.title ?? '',
  subtitle: bookmark.entityType,
})

export const fetchBookmarks = createAsyncThunk(
  'bookmarks/fetchBookmarks',
  async () => (await platformService.listBookmarks()).map(normalizeBookmark),
)

export const toggleBookmark = createAsyncThunk(
  'bookmarks/toggleBookmark',
  async (item) => {
    const response = await platformService.toggleBookmark({
      entityType: item.type,
      entityId: item.id,
      title: item.title,
    })
    return {
      item: response.bookmark ? normalizeBookmark(response.bookmark) : item,
      bookmarked: response.bookmarked,
    }
  },
)

const bookmarkSlice = createSlice({
  name: 'bookmarks',
  initialState: {
    items: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearBookmarks(state) {
      state.items = []
      state.loading = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBookmarks.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchBookmarks.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchBookmarks.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(toggleBookmark.fulfilled, (state, action) => {
        const { item, bookmarked } = action.payload
        const existingIndex = state.items.findIndex((entry) => entry.id === item.id && entry.type === item.type)
        if (!bookmarked) {
          if (existingIndex !== -1) state.items.splice(existingIndex, 1)
        } else if (existingIndex === -1) {
          state.items.unshift(item)
        } else {
          state.items[existingIndex] = item
        }
      })
      .addCase(toggleBookmark.rejected, (state, action) => {
        state.error = action.error.message
      })
  },
})

export const { clearBookmarks } = bookmarkSlice.actions
export default bookmarkSlice.reducer
