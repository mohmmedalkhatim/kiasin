import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { NotesStorage } from "../types"
import { notifySyncPush } from "../../../lib/sync"

export let delete_note = createAsyncThunk(
  "notes/delete",
  async (id: string) => {
    const channel = new Channel()
    await invoke("notes_control", { payload: { command: "delete", id }, channel })
    notifySyncPush()
    return id
  }
)

export let delete_note_thunk_builder = (
  builder: ActionReducerMapBuilder<NotesStorage>
) => {
  builder.addAsyncThunk(delete_note, {
    pending: (state) => {
      state.status = "loading"
    },
    fulfilled: (state, action) => {
      state.status = "succeeded"
      state.list = state.list.filter((n) => n.id !== action.payload)
      if (state.active?.id === action.payload) {
        state.active = null
      }
    },
    rejected: (state) => {
      state.status = "failed"
      state.error = "Error deleting note."
    },
  })
}
