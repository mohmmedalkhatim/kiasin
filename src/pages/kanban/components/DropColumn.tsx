import { useState, useEffect, useRef, useMemo } from "react"
import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable"
import * as motion from "motion/react-client"
import { AnimatePresence } from "motion/react"
import {
  IconPlus,
  IconTrash,
  IconDots,
  IconEyeOff,
  IconChevronDown,
  IconChevronRight,
  IconPalette,
  IconPencil,
} from "@tabler/icons-react"
import type { CardRow } from "../types"
import { EASE, COLUMN_COLOR_PRESETS } from "../constants"
import { cardId } from "../utils"
import SortableCard from "./SortableCard"

export default function DropColumn({
  status, color, cards, collapsed, onToggleCollapse, onAddCard, onClickCard, onHide, onDelete, onChangeColor, onRename, activeId,
}: {
  status: string; color: string; cards: CardRow[]; collapsed: boolean; onToggleCollapse: () => void; onAddCard: (title: string) => void; onClickCard: (card: CardRow) => void; onHide: () => void; onDelete: () => void; onChangeColor: (color: string) => void; onRename: (name: string) => void; activeId: string | null
}) {
  let { isOver, setNodeRef } = useDroppable({ id: status })
  let ids = useMemo(() => cards.map(c => cardId(c)), [cards])
  let [adding, setAdding] = useState(false)
  let [draft, setDraft] = useState("")
  let [menuOpen, setMenuOpen] = useState(false)
  let [colorPickerOpen, setColorPickerOpen] = useState(false)
  let [renaming, setRenaming] = useState(false)
  let [renameDraft, setRenameDraft] = useState("")
  let inputRef = useRef<HTMLInputElement>(null)
  let renameRef = useRef<HTMLInputElement>(null)
  let menuRef = useRef<HTMLDivElement>(null)
  let colorRef = useRef<HTMLDivElement>(null)

  useEffect(() => { if (adding) inputRef.current?.focus() }, [adding])
  useEffect(() => { if (renaming) { renameRef.current?.focus(); renameRef.current?.select() } }, [renaming])

  let commitRename = () => {
    let name = renameDraft.trim()
    if (name && name !== status) onRename(name)
    setRenaming(false)
  }
  useEffect(() => {
    if (!menuOpen) return
    let handler = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false) }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [menuOpen])

  useEffect(() => {
    if (!colorPickerOpen) return
    let handler = (e: MouseEvent) => { if (colorRef.current && !colorRef.current.contains(e.target as Node)) setColorPickerOpen(false) }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [colorPickerOpen])

  let commit = () => {
    if (draft.trim()) { onAddCard(draft.trim()); setDraft("") }
    setAdding(false)
  }

  let dotColor = color

  if (collapsed) {
    return (
      <div ref={setNodeRef}
        className={`flex flex-col items-center w-10 shrink-0 rounded-lg py-3 cursor-pointer transition-all duration-200 hover:bg-hover-subtle/50 ${isOver ? "bg-primary-600/5 ring-1 ring-primary-500/30" : ""}`}
        onClick={onToggleCollapse}
      >
        <span className={`w-2 h-2 rounded-full ${dotColor} mb-2`} />
        <span className="text-[10px] text-support-600 tabular-nums mb-2">{cards.length}</span>
        <span className="text-[10px] font-semibold text-support-500 uppercase tracking-wider [writing-mode:vertical-lr] rotate-180">{status}</span>
      </div>
    )
  }

  return (
    <div ref={setNodeRef} className={`flex flex-col w-[17rem] shrink-0 rounded-lg transition-all duration-200 max-h-[calc(100vh-8rem)] ${isOver ? "bg-primary-600/5 ring-1 ring-primary-500/30" : ""}`}>
      <div className="relative flex items-center justify-between px-3 py-2.5 group/header">
        <div className="flex items-center gap-2">
          <button className="p-0.5 rounded text-support-600 hover:text-support-300 transition-colors cursor-pointer" onClick={onToggleCollapse} aria-label="Collapse">
            <IconChevronDown size={12} />
          </button>
          <span className={`w-2 h-2 rounded-full ${dotColor} transition-transform duration-200 ${isOver ? "scale-150" : ""}`} />
          {renaming ? (
            <input
              ref={renameRef}
              className="text-xs font-semibold text-support-200 uppercase tracking-wider bg-transparent outline-none border-b border-primary-500/50 py-0 w-24"
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) commitRename(); if (e.key === "Escape") setRenaming(false) }}
              onBlur={commitRename}
            />
          ) : (
            <span
              className="text-xs font-semibold text-support-400 uppercase tracking-wider cursor-default"
              onDoubleClick={() => { setRenameDraft(status); setRenaming(true) }}
            >{status}</span>
          )}
          <span className="text-[10px] text-support-600 tabular-nums">{cards.length}</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button className="p-1 rounded text-support-600 hover:text-support-300 hover:bg-hover-strong transition-colors cursor-pointer" onClick={() => setAdding(true)} aria-label="Add card">
            <IconPlus size={14} />
          </button>
          <div className="relative" ref={menuRef}>
            <button className="p-1 rounded text-support-600 opacity-0 group-hover/header:opacity-100 hover:text-support-300 hover:bg-hover-strong transition-all cursor-pointer"
              onClick={() => setMenuOpen(o => !o)} aria-label="Column menu"><IconDots size={14} /></button>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.12, ease: EASE }}
                  className="absolute right-0 top-full mt-1 w-36 z-50 rounded-lg border border-border-main bg-dark-900 shadow-xl shadow-black/30 py-1"
                >
                  <button className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-support-300 hover:bg-hover-subtle transition-colors cursor-pointer"
                    onClick={() => { setMenuOpen(false); setRenameDraft(status); setRenaming(true) }}>
                    <IconPencil size={13} />Rename
                  </button>
                  <button className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-support-300 hover:bg-hover-subtle transition-colors cursor-pointer"
                    onClick={() => { setMenuOpen(false); setColorPickerOpen(true) }}>
                    <IconPalette size={13} />Change color
                  </button>
                  <button className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-support-300 hover:bg-hover-subtle transition-colors cursor-pointer"
                    onClick={() => { onHide(); setMenuOpen(false) }}>
                    <IconEyeOff size={13} />Hide column
                  </button>
                  <button className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-support-300 hover:bg-hover-subtle transition-colors cursor-pointer"
                    onClick={() => { onToggleCollapse(); setMenuOpen(false) }}>
                    <IconChevronRight size={13} />Collapse
                  </button>
                  <div className="border-t border-border-main/40 my-1" />
                  <button className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-danger-400 hover:bg-danger-900/20 transition-colors cursor-pointer"
                    onClick={() => { onDelete(); setMenuOpen(false) }}>
                    <IconTrash size={13} />Delete column
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <AnimatePresence>
            {colorPickerOpen && (
              <motion.div
                ref={colorRef}
                initial={{ opacity: 0, y: -4, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1 } }}
                transition={{ duration: 0.12, ease: EASE }}
                className="absolute right-0 top-full mt-1 z-50 rounded-lg border border-border-main bg-dark-900 shadow-xl shadow-black/30 p-3"
              >
                <p className="text-[10px] text-support-500 font-medium mb-2.5 px-0.5">Column color</p>
                <div className="grid grid-cols-6 gap-2">
                  {COLUMN_COLOR_PRESETS.map(preset => (
                    <button
                      key={preset.value}
                      className={`w-6 h-6 rounded-md ${preset.value} transition-all duration-150 cursor-pointer ring-offset-2 ring-offset-dark-900 ${
                        color === preset.value ? "ring-2 ring-white/60 scale-110" : "hover:scale-115 active:scale-95"
                      }`}
                      onClick={() => { onChangeColor(preset.value); setColorPickerOpen(false) }}
                      title={preset.label}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="flex-1 overflow-y-auto px-1.5 pb-1.5 flex flex-col gap-1.5 min-h-[3rem]">
          <AnimatePresence mode="popLayout">
            {cards.map((card, i) => (
              <SortableCard key={cardId(card)} card={card} index={i} isDragging={activeId === cardId(card)} onClick={() => onClickCard(card)} />
            ))}
          </AnimatePresence>

          {adding && (
            <div className="rounded-lg border border-primary-500/40 bg-dark-900 p-2">
              <input ref={inputRef} className="w-full bg-transparent text-sm outline-none text-support-100 placeholder:text-support-500"
                placeholder="Card title..." value={draft} onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing && draft.trim()) { onAddCard(draft.trim()); setDraft("") } if (e.key === "Escape") { setAdding(false); setDraft("") } }}
                onBlur={commit} />
            </div>
          )}
        </div>
      </SortableContext>

      {!adding && (
        <button className="mx-1.5 mb-1.5 flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] text-support-600 hover:text-support-400 hover:bg-hover-subtle/50 transition-colors cursor-pointer"
          onClick={() => setAdding(true)}>
          <IconPlus size={13} />New
        </button>
      )}
    </div>
  )
}
