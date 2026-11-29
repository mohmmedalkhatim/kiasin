export interface NoteCategory {
  id: string
  name: string
  color: string
}

export interface NoteViewPrefs {
  mode: "grid" | "list"
  sort: "title" | "created" | "updated"
}

export interface Note {
  id: number
  title: string | null
  content: string | null
  area_id: number | null
  extra_values: any | null
  created: string
  updated: string | null
}

export type SortKey = "title" | "created" | "updated"
