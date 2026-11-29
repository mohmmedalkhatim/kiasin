import { useState, useEffect, useCallback, useRef, useMemo } from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router-dom"
import { Channel, invoke } from "@tauri-apps/api/core"
import { useSelector } from "react-redux"
import type { RootState } from "../../contexts/store"
import type { Sheet } from "../../contexts/sheets/objects"
import {
  IconSearch,
  IconDashboard,
  IconNote,
  IconForms,
  IconLayoutKanban,
  IconDatabase,
  IconCornerDownLeft,
} from "@tabler/icons-react"
import { extractPreview } from "./utils"
import { highlightMatch } from "./highlightMatch"

interface SearchResult {
  id: string
  title: string
  subtitle?: string
  icon: typeof IconSearch
  path: string
  category: string
}

interface Note {
  id: number
  title: string | null
  content: string | null
  created: string
}

interface Dashboard {
  id: number
  name: string
}

export default function GlobalSearch() {
  let [open, setOpen] = useState(false)
  let [query, setQuery] = useState("")
  let [selected, setSelected] = useState(0)
  let [notes, setNotes] = useState<Note[]>([])
  let [dashboards, setDashboards] = useState<Dashboard[]>([])
  let [sheets, setSheets] = useState<Sheet[]>([])
  let formsList = useSelector((s: RootState) => s.forms.list)
  let inputRef = useRef<HTMLInputElement>(null)
  let listRef = useRef<HTMLDivElement>(null)
  let navigate = useNavigate()

  let openDialog = useCallback(() => {
    setOpen(true)
    setQuery("")
    setSelected(0)
  }, [])

  let closeDialog = useCallback(() => setOpen(false), [])

  useEffect(() => {
    let handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault()
        if (open) closeDialog()
        else openDialog()
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [open, openDialog, closeDialog])

  useEffect(() => {
    if (!open) return

    let cancelled = false

    let notesCh = new Channel<Note[]>((res) => { if (!cancelled) setNotes(res) })
    invoke("notes_control", { payload: { command: "list" }, channel: notesCh }).catch(() => {})

    let dashCh = new Channel<Dashboard[]>((res) => { if (!cancelled) setDashboards(res) })
    invoke("areas_control", { payload: { command: "list" }, channel: dashCh }).catch(() => {})

    let sheetsCh = new Channel<Sheet[]>((res) => { if (!cancelled) setSheets(res) })
    invoke("sheets_control", { payload: { command: "list" }, channel: sheetsCh }).catch(() => {})

    requestAnimationFrame(() => inputRef.current?.focus())

    return () => { cancelled = true }
  }, [open])

  let results = useMemo(() => {
    let items: SearchResult[] = []

    for (let d of dashboards) {
      items.push({ id: `dash-${d.id}`, title: d.name, icon: IconDashboard, path: `/dashboard/${d.id}`, category: "Dashboards" })
    }
    for (let n of notes) {
      let preview = n.content ? extractPreview(n.content) : undefined
      items.push({ id: `note-${n.id}`, title: n.title || "Untitled", subtitle: preview, icon: IconNote, path: `/editor/${n.id}`, category: "Notes" })
    }
    for (let f of formsList) {
      items.push({ id: `form-${f.id}`, title: f.name, subtitle: `${f.fields.length} fields`, icon: IconForms, path: "/form_builder", category: "Forms" })
    }

    let kanbanSheets = sheets.filter(s => {
      try { return JSON.parse(s.description)?.kanban === true } catch { return false }
    })
    let dbSheets = sheets.filter(s => {
      try { return JSON.parse(s.description)?.kanban !== true } catch { return true }
    })

    for (let k of kanbanSheets) {
      items.push({ id: `kanban-${k.id}`, title: k.name, icon: IconLayoutKanban, path: `/kanban/${k.id}`, category: "Kanban" })
    }
    for (let s of dbSheets) {
      items.push({ id: `sheet-${s.id}`, title: s.name, icon: IconDatabase, path: "/databases", category: "Databases" })
    }

    if (!query.trim()) return items

    let q = query.toLowerCase()
    return items.filter(r =>
      r.title.toLowerCase().includes(q) ||
      r.subtitle?.toLowerCase().includes(q) ||
      r.category.toLowerCase().includes(q)
    )
  }, [query, notes, dashboards, formsList, sheets])

  useEffect(() => { setSelected(0) }, [query])

  useEffect(() => {
    if (!listRef.current) return
    let el = listRef.current.querySelector(`[data-idx="${selected}"]`)
    if (el) el.scrollIntoView({ block: "nearest" })
  }, [selected])

  let go = useCallback((result: SearchResult) => {
    navigate(result.path)
    closeDialog()
  }, [navigate, closeDialog])

  let handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelected(s => Math.min(s + 1, results.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelected(s => Math.max(s - 1, 0))
    } else if (e.key === "Enter" && results[selected]) {
      go(results[selected])
    } else if (e.key === "Escape") {
      closeDialog()
    }
  }

  let grouped = useMemo(() => {
    let map: Record<string, SearchResult[]> = {}
    for (let r of results) {
      ;(map[r.category] ??= []).push(r)
    }
    return map
  }, [results])

  let flatIndex = 0

  return (
    <>
      {/* Floating trigger */}
      <button
        onClick={openDialog}
        className="fixed bottom-6 right-6 z-50 w-11 h-11 rounded-lg bg-primary-800 text-white shadow-lg shadow-primary-900/30 hover:bg-primary-900 hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0 active:scale-95 transition-all duration-150 flex items-center justify-center cursor-pointer"
        aria-label="Search (Ctrl+K)"
        title="Search (Ctrl+K)"
      >
        <IconSearch size={18} />
      </button>

      {/* Dialog portal */}
      {open && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Global search"
          className="fixed inset-0 z-[200] flex items-start justify-center pt-[12vh] animate-[fadeIn_120ms_ease-out]"
          style={{ "--tw-animate-fade-in": "fadeIn" } as React.CSSProperties}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-dark-900/60 backdrop-blur-[2px]"
            onClick={closeDialog}
          />

          {/* Panel */}
          <div
            className="relative w-[34rem] max-h-[min(70vh,26rem)] bg-dark-900 rounded-xl border border-border-main shadow-2xl shadow-black/50 flex flex-col overflow-hidden animate-[searchEnter_180ms_cubic-bezier(0.16,1,0.3,1)]"
          >
            {/* Search input */}
            <div className="flex items-center gap-3 px-5 h-14 border-b border-border-main/60 shrink-0">
              <IconSearch size={18} className="text-support-500 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Search dashboards, notes, forms, boards..."
                className="flex-1 bg-transparent text-[15px] text-support-100 outline-none placeholder:text-support-500 caret-primary-500"
                autoComplete="off"
                spellCheck={false}
              />
              <kbd className="flex items-center text-[10px] text-support-600 border border-border-main/60 rounded px-1.5 py-0.5 font-mono shrink-0">
                ESC
              </kbd>
            </div>

            {/* Results */}
            <div ref={listRef} className="flex-1 overflow-y-auto overscroll-contain py-1">
              {results.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14 gap-3">
                  <div className="w-10 h-10 rounded-lg bg-hover-subtle border border-border-main flex items-center justify-center">
                    <IconSearch size={18} className="text-support-600" />
                  </div>
                  <p className="text-sm text-support-500">
                    {query.trim() ? `No results for "${query}"` : "Type to search across everything"}
                  </p>
                  {query.trim() && (
                    <p className="text-[11px] text-support-600">Try a different keyword</p>
                  )}
                </div>
              ) : (
                Object.entries(grouped).map(([category, items]) => (
                  <div key={category} className="mb-1">
                    <div className="px-4 pt-3 pb-1.5 sticky top-0 bg-dark-900/95 backdrop-blur-sm z-10">
                      <span className="text-[10px] font-semibold text-support-600 uppercase tracking-wider">{category}</span>
                    </div>
                    {items.map(item => {
                      let idx = flatIndex++
                      let Icon = item.icon
                      let isSelected = selected === idx
                      return (
                        <button
                          key={item.id}
                          data-idx={idx}
                          className={`w-full flex items-center gap-3 px-4 py-2 mx-1 rounded-lg text-left transition-colors duration-75 cursor-pointer ${
                            isSelected ? "bg-primary-600/10" : "hover:bg-hover-subtle"
                          }`}
                          style={{ width: "calc(100% - 0.5rem)" }}
                          onClick={() => go(item)}
                          onMouseEnter={() => setSelected(idx)}
                          tabIndex={-1}
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-75 ${
                            isSelected ? "bg-primary-600/15" : "bg-hover-subtle"
                          }`}>
                            <Icon size={15} className={isSelected ? "text-primary-400" : "text-support-500"} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className={`text-[13px] block truncate ${isSelected ? "text-support-100" : "text-support-300"}`}>
                              {query.trim() ? highlightMatch(item.title, query) : item.title}
                            </span>
                            {item.subtitle && (
                              <span className="text-[11px] text-support-600 block truncate mt-px">{item.subtitle}</span>
                            )}
                          </div>
                          {isSelected && (
                            <div className="flex items-center gap-1 shrink-0">
                              <IconCornerDownLeft size={12} className="text-support-600" />
                            </div>
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>

            {/* Footer hints */}
            <div className="px-4 py-2 border-t border-border-main/40 flex items-center gap-5 shrink-0 bg-dark-900">
              <span className="flex items-center gap-1.5 text-[10px] text-support-600">
                <kbd className="inline-flex items-center justify-center w-4 h-4 border border-border-main/60 rounded text-[9px] font-mono">↑</kbd>
                <kbd className="inline-flex items-center justify-center w-4 h-4 border border-border-main/60 rounded text-[9px] font-mono">↓</kbd>
                navigate
              </span>
              <span className="flex items-center gap-1.5 text-[10px] text-support-600">
                <kbd className="inline-flex items-center justify-center h-4 px-1 border border-border-main/60 rounded text-[9px] font-mono">↵</kbd>
                open
              </span>
              <span className="flex items-center gap-1.5 text-[10px] text-support-600">
                <kbd className="inline-flex items-center justify-center h-4 px-1 border border-border-main/60 rounded text-[9px] font-mono">esc</kbd>
                close
              </span>
              {results.length > 0 && (
                <span className="ml-auto text-[10px] text-support-600 tabular-nums">
                  {results.length} result{results.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
