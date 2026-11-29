import { useState, useCallback, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { useDispatch } from "react-redux"
import Header from "../../components/header"
import Button from "../../components/Button"
import { Dialog } from "../../components/Dialog"
import { storage } from "../../main"
import { create_note } from "../../contexts/notes"
import type { AppDispatch } from "../../contexts/store"
import {
  IconNote,
  IconSearch,
  IconPinFilled,
  IconTag,
  IconPlus,
} from "@tabler/icons-react"
import type { Note, NoteCategory, NoteViewPrefs, SortKey } from "./types"
import {
  STORE_KEYS,
  fetchNotes,
  deleteNoteById,
  getPinnedNotes,
  togglePinNote,
  getNoteCategories,
  saveNoteCategories,
  getNoteCategoryMap,
  setNoteCategoryMapping,
  getNoteViewPrefs,
  saveNoteViewPrefs,
  extractPreview,
  sortNotes,
  fetchAllPropCounts,
} from "./utils"
import SectionLabel from "./components/SectionLabel"
import NoteCard from "./components/NoteCard"
import NotesToolbar from "./components/NotesToolbar"
import NoteCategoryDialog from "./components/NoteCategoryDialog"

export default function NotesPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [deleteConfirm, setDeleteConfirm] = useState<Note | null>(null)

  const [pinnedIds, setPinnedIds] = useState<number[]>([])
  const [categories, setCategories] = useState<NoteCategory[]>([])
  const [noteCatMap, setNoteCatMap] = useState<Record<number, string[]>>({})
  const [viewPrefs, setViewPrefs] = useState<NoteViewPrefs>({ mode: "grid", sort: "created" })
  const [activeFilter, setActiveFilter] = useState<string | null>(null)
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [tagPopover, setTagPopover] = useState<number | null>(null)
  const [propCounts, setPropCounts] = useState<Record<number, number>>({})

  const loadAll = useCallback(async () => {
    setLoading(true)
    const [list, pinned, cats, catMap, prefs] = await Promise.all([
      fetchNotes(),
      getPinnedNotes(),
      getNoteCategories(),
      getNoteCategoryMap(),
      getNoteViewPrefs(),
    ])
    setNotes(list)
    setPinnedIds(pinned)
    setCategories(cats)
    setNoteCatMap(catMap)
    setViewPrefs(prefs)
    if (list.length > 0) {
      fetchAllPropCounts(list.map(n => n.id)).then(setPropCounts)
    }
    setLoading(false)
  }, [])

  useEffect(() => { loadAll() }, [loadAll])

  const handleDelete = async (note: Note) => {
    await deleteNoteById(note.id)
    setNotes(prev => prev.filter(n => n.id !== note.id))
    setDeleteConfirm(null)
  }

  const handlePin = async (noteId: number) => {
    const nowPinned = await togglePinNote(noteId)
    setPinnedIds(prev => nowPinned ? [...prev, noteId] : prev.filter(id => id !== noteId))
  }

  const handleTagNote = useCallback(async (noteId: number, categoryId: string) => {
    await setNoteCategoryMapping(noteId, categoryId)
    setNoteCatMap(prev => {
      const current = prev[noteId] ?? []
      const has = current.includes(categoryId)
      return { ...prev, [noteId]: has ? current.filter(c => c !== categoryId) : [...current, categoryId] }
    })
  }, [])

  const handleSort = async (sort: SortKey) => {
    const prefs = { ...viewPrefs, sort }
    setViewPrefs(prefs)
    await saveNoteViewPrefs(prefs)
  }

  const handleMode = async (mode: "grid" | "list") => {
    const prefs = { ...viewPrefs, mode }
    setViewPrefs(prefs)
    await saveNoteViewPrefs(prefs)
  }

  let filtered = notes
  if (activeFilter) {
    filtered = filtered.filter(n => (noteCatMap[n.id] ?? []).includes(activeFilter))
  }
  if (search.trim()) {
    const q = search.toLowerCase()
    filtered = filtered.filter(n =>
      (n.title ?? "").toLowerCase().includes(q) ||
      extractPreview(n.content ?? "").toLowerCase().includes(q)
    )
  }
  filtered = sortNotes(filtered, viewPrefs.sort)

  const pinnedNotes = filtered.filter(n => pinnedIds.includes(n.id))
  const unpinnedNotes = filtered.filter(n => !pinnedIds.includes(n.id))

  return (
    <div className="min-h-screen">
      <Header>
        <h1 className="text-sm font-medium">Notes</h1>
        <div className="flex items-center gap-2">
          <Button variant="tonal" size="sm" onClick={() => setCategoryDialogOpen(true)} icon={<IconTag size={16} />}>
            Categories
          </Button>
          <Button size="sm" icon={<IconPlus size={16} />} onClick={async () => {
            const result = await dispatch(create_note())
            if (create_note.fulfilled.match(result)) {
              navigate(`/editor/${result.payload.id}`)
            }
          }}>
            New Note
          </Button>
        </div>
      </Header>

      <div className="px-8 pt-[112px] pb-12 max-w-[1400px]">
        {pinnedNotes.length > 0 && (
          <section>
            <SectionLabel icon={<IconPinFilled size={15} />} label="Pinned" />
            <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-3">
              {pinnedNotes.map((note, i) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  index={i}
                  pinned
                  categories={categories}
                  noteCats={noteCatMap[note.id] ?? []}
                  onPin={handlePin}
                  onDelete={setDeleteConfirm}
                  onTag={handleTagNote}
                  tagPopoverOpen={tagPopover === note.id}
                  onTagPopover={setTagPopover}
                  viewMode={viewPrefs.mode}
                  propCount={propCounts[note.id] ?? 0}
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-[15px] font-semibold text-support-100">
              {activeFilter ? categories.find(c => c.id === activeFilter)?.name ?? "All Notes" : "All Notes"}
            </h2>
            <NotesToolbar
              search={search}
              onSearch={setSearch}
              categories={categories}
              activeFilter={activeFilter}
              onFilter={setActiveFilter}
              sort={viewPrefs.sort}
              onSort={handleSort}
              mode={viewPrefs.mode}
              onMode={handleMode}
            />
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-32">
              <span className="text-sm text-support-400">Loading...</span>
            </div>
          ) : unpinnedNotes.length === 0 && pinnedNotes.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-32 gap-4">
              <div className="p-4 rounded-lg bg-hover-subtle border border-border-main">
                {search || activeFilter ? <IconSearch size={28} className="text-support-500" /> : <IconNote size={28} className="text-support-500" />}
              </div>
              <div className="text-center">
                <p className="text-sm text-support-300">{search || activeFilter ? "No matching notes" : "No notes yet"}</p>
                <p className="text-xs text-support-500 mt-1">{search || activeFilter ? "Try a different filter or search" : "Create your first note to get started"}</p>
              </div>
            </div>
          ) : viewPrefs.mode === "grid" ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(16rem,1fr))] gap-3">
              {unpinnedNotes.map((note, i) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  index={i}
                  pinned={false}
                  categories={categories}
                  noteCats={noteCatMap[note.id] ?? []}
                  onPin={handlePin}
                  onDelete={setDeleteConfirm}
                  onTag={handleTagNote}
                  tagPopoverOpen={tagPopover === note.id}
                  onTagPopover={setTagPopover}
                  viewMode="grid"
                  propCount={propCounts[note.id] ?? 0}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-border-main divide-y divide-border-main overflow-hidden">
              {unpinnedNotes.map((note, i) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  index={i}
                  pinned={false}
                  categories={categories}
                  noteCats={noteCatMap[note.id] ?? []}
                  onPin={handlePin}
                  onDelete={setDeleteConfirm}
                  onTag={handleTagNote}
                  tagPopoverOpen={tagPopover === note.id}
                  onTagPopover={setTagPopover}
                  viewMode="list"
                  propCount={propCounts[note.id] ?? 0}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <NoteCategoryDialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        categories={categories}
        onAdd={async (name, color) => {
          const cat: NoteCategory = { id: crypto.randomUUID(), name, color }
          const next = [...categories, cat]
          setCategories(next)
          await saveNoteCategories(next)
        }}
        onDelete={async (id) => {
          const next = categories.filter(c => c.id !== id)
          setCategories(next)
          await saveNoteCategories(next)
          if (activeFilter === id) setActiveFilter(null)
          const mapping = await getNoteCategoryMap()
          for (const noteId of Object.keys(mapping)) {
            mapping[Number(noteId)] = mapping[Number(noteId)].filter(cid => cid !== id)
          }
          setNoteCatMap(mapping)
          await storage.set(STORE_KEYS.noteCategories, mapping)
          await storage.save()
        }}
      />

      <Dialog open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Note" widthClass="w-80">
        <div className="px-6 space-y-4">
          <p className="text-sm text-support-300">
            Delete <strong>{deleteConfirm?.title || "Untitled"}</strong>? This cannot be undone.
          </p>
          <div className="flex gap-2 justify-end">
            <Button variant="tonal" size="sm" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button variant="danger" size="sm" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
