import { ActionReducerMapBuilder, createAsyncThunk } from "@reduxjs/toolkit"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { NoteProp, NotesStorage } from "../types"
import { notifySyncPush } from "../../../lib/sync"

export let list_note_props = createAsyncThunk(
  "notes/listProps",
  async (noteId: string) => {
    return new Promise<NoteProp[]>((resolve) => {
      const channel = new Channel<NoteProp[]>((res) => resolve(res))
      invoke("note_props_control", {
        payload: { command: "list", note_id: noteId },
        channel,
      }).catch(() => resolve([]))
    })
  }
)

export let create_note_prop = createAsyncThunk(
  "notes/createProp",
  async (prop: { note_id: string; key: string; value: string | null; prop_type: string }) => {
    return new Promise<NoteProp>((resolve, reject) => {
      const channel = new Channel<NoteProp[]>((res) => {
        if (res[0]) resolve(res[0])
        else reject("Failed to create prop")
      })
      invoke("note_props_control", {
        payload: { command: "create", item: prop },
        channel,
      }).then(() => notifySyncPush()).catch(reject)
    })
  }
)

export let update_note_prop = createAsyncThunk(
  "notes/updateProp",
  async (prop: NoteProp) => {
    const channel = new Channel()
    await invoke("note_props_control", {
      payload: { command: "update", item: prop },
      channel,
    })
    notifySyncPush()
    return prop
  }
)

export let delete_note_prop = createAsyncThunk(
  "notes/deleteProp",
  async (id: string) => {
    const channel = new Channel()
    await invoke("note_props_control", {
      payload: { command: "delete", id },
      channel,
    })
    notifySyncPush()
    return id
  }
)

export let props_thunk_builder = (
  builder: ActionReducerMapBuilder<NotesStorage>
) => {
  builder.addAsyncThunk(list_note_props, {
    pending: () => {},
    fulfilled: (state, action) => {
      state.props = action.payload
    },
    rejected: () => {},
  })

  builder.addAsyncThunk(create_note_prop, {
    pending: () => {},
    fulfilled: (state, action) => {
      state.props.push(action.payload)
    },
    rejected: () => {},
  })

  builder.addAsyncThunk(update_note_prop, {
    pending: () => {},
    fulfilled: (state, action) => {
      const idx = state.props.findIndex((p) => p.id === action.payload.id)
      if (idx !== -1) state.props[idx] = action.payload
    },
    rejected: () => {},
  })

  builder.addAsyncThunk(delete_note_prop, {
    pending: () => {},
    fulfilled: (state, action) => {
      state.props = state.props.filter((p) => p.id !== action.payload)
    },
    rejected: () => {},
  })
}
