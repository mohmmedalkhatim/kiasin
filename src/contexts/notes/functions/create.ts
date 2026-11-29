import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { Note, NotesStorage } from "../types"
import { notifySyncPush } from "../../../lib/sync"

export let create_note = createAsyncThunk(
  "notes/create",
  async () => {
    return new Promise<Note>((resolve, reject) => {
      const channel = new Channel<Note[]>((res) => {
        if (res[0]) resolve(res[0])
        else reject("Failed to create note")
      })
      invoke("notes_control", { payload: { command: "create" }, channel }).then(() => notifySyncPush()).catch(reject)
    })
  }
)

export let create_note_thunk_builder = (
  builder: ActionReducerMapBuilder<NotesStorage>
) => {
  builder.addAsyncThunk(create_note, {
    pending: (state) => {
      state.status = "loading"
      state.loading = true
    },
    fulfilled: (state, action) => {
      state.status = "succeeded"
      state.loading = false
      state.list.push(action.payload)
      state.active = action.payload
    },
    rejected: (state) => {
      state.status = "failed"
      state.loading = false
      state.error = "Error creating note."
    },
  })
}
