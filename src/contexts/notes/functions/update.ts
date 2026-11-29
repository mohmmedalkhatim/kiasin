import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { NotesStorage } from "../types"
import { notifySyncPush } from "../../../lib/sync"

export let update_note = createAsyncThunk(
  "notes/update",
  async (note: { id: string; title?: string | null; content?: string | null; area_id?: string | null; extra_values?: any }) => {
    const channel = new Channel()
    await invoke("notes_control", {
      payload: {
        command: "update",
        item: {
          id: note.id,
          title: note.title ?? null,
          content: note.content ?? null,
          area_id: note.area_id ?? null,
          extra_values: note.extra_values ?? null,
        },
      },
      channel,
    })
    notifySyncPush()
    return note
  }
)

export let update_note_thunk_builder = (
  builder: ActionReducerMapBuilder<NotesStorage>
) => {
  builder.addAsyncThunk(update_note, {
    pending: (state) => {
      state.status = "loading"
    },
    fulfilled: (state, action) => {
      state.status = "succeeded"
      if (state.active && state.active.id === action.payload.id) {
        state.active = { ...state.active, ...action.payload }
      }
      const idx = state.list.findIndex((n) => n.id === action.payload.id)
      if (idx !== -1) {
        state.list[idx] = { ...state.list[idx], ...action.payload }
      }
    },
    rejected: (state) => {
      state.status = "failed"
      state.error = "Error updating note."
    },
  })
}
