import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { platformService } from '../../services/platformService'

export const fetchNotes = createAsyncThunk('notes/fetchNotes', () => platformService.listNotes())

export const saveNote = createAsyncThunk('notes/saveNote', (note) => (
  note.id
    ? platformService.updateNote(note.id, note)
    : platformService.createNote(note)
))

export const deleteNote = createAsyncThunk('notes/deleteNote', async (noteId) => {
  await platformService.deleteNote(noteId)
  return noteId
})

const notesSlice = createSlice({
  name: 'notes',
  initialState: { items: [], loading: false, error: null },
  reducers: {
    clearNotes(state) {
      state.items = []
      state.loading = false
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotes.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchNotes.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload
      })
      .addCase(fetchNotes.rejected, (state, action) => {
        state.loading = false
        state.error = action.error.message
      })
      .addCase(saveNote.fulfilled, (state, action) => {
        const note = action.payload
        const index = state.items.findIndex((item) => item.id === note.id)
        if (index === -1) state.items.unshift(note)
        else state.items[index] = note
        state.error = null
      })
      .addCase(saveNote.rejected, (state, action) => {
        state.error = action.error.message
      })
      .addCase(deleteNote.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item.id !== action.payload)
        state.error = null
      })
      .addCase(deleteNote.rejected, (state, action) => {
        state.error = action.error.message
      })
  },
})

export const { clearNotes } = notesSlice.actions
export default notesSlice.reducer
