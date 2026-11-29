import { createSlice } from "@reduxjs/toolkit"
import type { NotesStorage } from "./types"
import { list_notes_thunk_builder } from "./functions/list"
import { create_note_thunk_builder } from "./functions/create"
import { retrieve_note_thunk_builder } from "./functions/retrieve"
import { update_note_thunk_builder } from "./functions/update"
import { delete_note_thunk_builder } from "./functions/delete"
import { props_thunk_builder } from "./functions/props"

export type { Note, NoteProp, PropType, NotesStorage } from "./types"
export { list_notes } from "./functions/list"
export { create_note } from "./functions/create"
export { retrieve_note } from "./functions/retrieve"
export { update_note } from "./functions/update"
export { delete_note } from "./functions/delete"
export { list_note_props, create_note_prop, update_note_prop, delete_note_prop } from "./functions/props"

const init: NotesStorage = {
  loading: false,
  error: null,
  status: "idle",
  active: null,
  list: [],
  props: [],
}

export let notes = createSlice({
  name: "notes",
  initialState: init,
  reducers: (_) => ({
    set_active(state, action) {
      state.active = action.payload
    },
    clear_active(state) {
      state.active = null
      state.props = []
    },
    set_props(state, action) {
      state.props = action.payload
    },
  }),
  extraReducers: (builder) => {
    list_notes_thunk_builder(builder)
    create_note_thunk_builder(builder)
    retrieve_note_thunk_builder(builder)
    update_note_thunk_builder(builder)
    delete_note_thunk_builder(builder)
    props_thunk_builder(builder)
  },
})

export default notes.reducer
