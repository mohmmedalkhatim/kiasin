import { Channel, invoke } from "@tauri-apps/api/core"
import { storage } from "../../main"
import type { Note, NoteCategory, NoteViewPrefs, SortKey } from "./types"
import type { NoteProp } from "../../contexts/notes/types"

export const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number]

export const CATEGORY_COLORS = [
  "#3791cf", "#e22732", "#2bb370", "#ff9100", "#00afff",
  "#9a4dff", "#ff6b9d", "#ffd333",
]

export const STORE_KEYS = {
  pinnedNotes: "pinned_notes",
  noteCategories: "note_categories",
  noteCategoryDefs: "note_category_defs",
  noteViewPrefs: "note_view_prefs",
} as const

export async function fetchNotes(): Promise<Note[]> {
  return new Promise((resolve) => {
    const channel = new Channel<Note[]>((res) => resolve(res))
    invoke("notes_control", { payload: { command: "list" }, channel }).catch(() => resolve([]))
  })
}

export async function createNote(): Promise<Note | null> {
  return new Promise((resolve) => {
    const channel = new Channel<Note[]>((res) => resolve(res[0] ?? null))
    invoke("notes_control", { payload: { command: "create" }, channel }).catch(() => resolve(null))
  })
}

export async function deleteNoteById(id: number): Promise<void> {
  const channel = new Channel()
  await invoke("notes_control", { payload: { command: "delete", id }, channel })
}

export async function getPinnedNotes(): Promise<number[]> {
  return (await storage.get<number[]>(STORE_KEYS.pinnedNotes)) ?? []
}

export async function togglePinNote(noteId: number): Promise<boolean> {
  let pinned = await getPinnedNotes()
  const isPinned = pinned.includes(noteId)
  pinned = isPinned ? pinned.filter(id => id !== noteId) : [...pinned, noteId]
  await storage.set(STORE_KEYS.pinnedNotes, pinned)
  await storage.save()
  return !isPinned
}

export async function getNoteCategories(): Promise<NoteCategory[]> {
  return (await storage.get<NoteCategory[]>(STORE_KEYS.noteCategoryDefs)) ?? []
}

export async function saveNoteCategories(cats: NoteCategory[]) {
  await storage.set(STORE_KEYS.noteCategoryDefs, cats)
  await storage.save()
}

export async function getNoteCategoryMap(): Promise<Record<number, string[]>> {
  return (await storage.get<Record<number, string[]>>(STORE_KEYS.noteCategories)) ?? {}
}

export async function setNoteCategoryMapping(noteId: number, categoryId: string) {
  const mapping = await getNoteCategoryMap()
  const current = mapping[noteId] ?? []
  mapping[noteId] = current.includes(categoryId)
    ? current.filter(id => id !== categoryId)
    : [...current, categoryId]
  await storage.set(STORE_KEYS.noteCategories, mapping)
  await storage.save()
}

export async function getNoteViewPrefs(): Promise<NoteViewPrefs> {
  return (await storage.get<NoteViewPrefs>(STORE_KEYS.noteViewPrefs)) ?? { mode: "grid", sort: "created" }
}

export async function saveNoteViewPrefs(prefs: NoteViewPrefs) {
  await storage.set(STORE_KEYS.noteViewPrefs, prefs)
  await storage.save()
}

export function extractPreview(content: string): string {
  try {
    const json = JSON.parse(content)
    const texts: string[] = []
    function walk(node: any) {
      if (node.text) texts.push(node.text)
      if (node.content) node.content.forEach(walk)
    }
    walk(json)
    return texts.join(" ").slice(0, 200)
  } catch {
    return content.slice(0, 200)
  }
}

export function countWords(content: string | null): number {
  if (!content) return 0
  const text = extractPreview(content)
  return text.trim() ? text.trim().split(/\s+/).length : 0
}

export async function fetchNoteProps(noteId: number): Promise<NoteProp[]> {
  return new Promise((resolve) => {
    const channel = new Channel<NoteProp[]>((res) => resolve(res))
    invoke("note_props_control", { payload: { command: "list", note_id: noteId }, channel }).catch(() => resolve([]))
  })
}

export async function fetchAllPropCounts(noteIds: number[]): Promise<Record<number, number>> {
  const counts: Record<number, number> = {}
  const results = await Promise.all(noteIds.map(id => fetchNoteProps(id).then(props => ({ id, count: props.length }))))
  for (const r of results) counts[r.id] = r.count
  return counts
}

export function sortNotes(notes: Note[], sort: SortKey): Note[] {
  return [...notes].sort((a, b) => {
    if (sort === "title") return (a.title ?? "").localeCompare(b.title ?? "")
    if (sort === "updated") return (b.updated ?? b.created ?? "").localeCompare(a.updated ?? a.created ?? "")
    return (b.created ?? "").localeCompare(a.created ?? "")
  })
}
