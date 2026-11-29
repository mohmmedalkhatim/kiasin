import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { Note, NotesStorage } from "../types"

export let retrieve_note = createAsyncThunk(
  "notes/retrieve",
  async (id: string) => {
    return new Promise<Note>((resolve, reject) => {
      const channel = new Channel<Note[]>((res) => {
        if (res[0]) resolve(res[0])
        else reject("Note not found")
      })
      invoke("notes_control", { payload: { command: "retrieve", id }, channel }).catch(reject)
    })
  }
)

export let retrieve_note_thunk_builder = (
  builder: ActionReducerMapBuilder<NotesStorage>
) => {
  builder.addAsyncThunk(retrieve_note, {
    pending: (state) => {
      state.status = "loading"
      state.loading = true
    },
    fulfilled: (state, action) => {
      state.status = "succeeded"
      state.loading = false
      state.active = action.payload
    },
    rejected: (state) => {
      state.status = "failed"
      state.loading = false
      state.error = "Error retrieving note."
    },
  })
}
