import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { Note, NotesStorage } from "../types"

export let list_notes = createAsyncThunk(
  "notes/list",
  async () => {
    return new Promise<Note[]>((resolve) => {
      const channel = new Channel<Note[]>((res) => resolve(res))
      invoke("notes_control", { payload: { command: "list" }, channel }).catch(() => resolve([]))
    })
  }
)

export let list_notes_thunk_builder = (
  builder: ActionReducerMapBuilder<NotesStorage>
) => {
  builder.addAsyncThunk(list_notes, {
    pending: (state) => {
      state.status = "loading"
      state.loading = true
    },
    fulfilled: (state, action) => {
      state.status = "succeeded"
      state.loading = false
      state.list = action.payload
    },
    rejected: (state) => {
      state.status = "failed"
      state.loading = false
      state.error = "Error listing notes."
    },
  })
}
