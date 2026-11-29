export interface Note {
  id: string
  title: string | null
  content: string | null
  area_id: string | null
  extra_values: any | null
  created: string
  updated: string | null
}

export interface NoteProp {
  id: string
  note_id: string
  key: string
  value: string | null
  prop_type: PropType
}

export type PropType = "text" | "number" | "date" | "checkbox" | "select" | "url"

export interface NotesStorage {
  loading: boolean
  error: string | null
  status: "idle" | "loading" | "succeeded" | "failed"
  active: Note | null
  list: Note[]
  props: NoteProp[]
}
