import * as motion from "motion/react-client"
import { Link } from "react-router-dom"
import {
  IconNote,
  IconPin,
  IconPinFilled,
  IconTrash,
  IconSettings,
} from "@tabler/icons-react"
import type { Note, NoteCategory } from "../types"
import { EASE, countWords, extractPreview } from "../utils"
import TagPopoverButton from "./TagPopoverButton"

export default function NoteCard({
  note, index, pinned, categories, noteCats, onPin, onDelete, onTag, tagPopoverOpen, onTagPopover, viewMode, propCount = 0,
}: {
  note: Note
  index: number
  pinned: boolean
  categories: NoteCategory[]
  noteCats: string[]
  onPin: (id: number) => void
  onDelete: (note: Note) => void
  onTag: (noteId: number, categoryId: string) => void
  tagPopoverOpen: boolean
  onTagPopover: (id: number | null) => void
  viewMode: "grid" | "list"
  propCount?: number
}) {
  const words = countWords(note.content)
  const preview = note.content ? extractPreview(note.content) : ""
  const primaryCat = noteCats.length > 0 ? categories.find(c => c.id === noteCats[0]) : null

  if (viewMode === "list") {
    return (
      <div className="group flex items-center gap-4 px-4 py-3 hover:bg-hover-subtle/50 transition-colors">
        <div
          className="w-1 h-8 rounded-full shrink-0"
          style={{ backgroundColor: primaryCat?.color ?? "transparent" }}
        />
        <Link to={`/editor/${note.id}`} className="flex-1 min-w-0">
          <span className="text-sm font-medium text-support-100 block truncate">
            {note.title || "Untitled"}
          </span>
          {preview && (
            <p className="text-xs text-support-500 truncate mt-0.5">{preview}</p>
          )}
        </Link>
        <div className="flex items-center gap-3 shrink-0">
          {noteCats.map(cid => {
            const cat = categories.find(c => c.id === cid)
            if (!cat) return null
            return <span key={cid} className="size-2 rounded-full shrink-0 opacity-60" style={{ backgroundColor: cat.color }} title={cat.name} />
          })}
          {propCount > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[10px] text-support-500 bg-hover-subtle px-1.5 py-0.5 rounded">
              <IconSettings size={10} />
              {propCount}
            </span>
          )}
          <span className="text-[10px] text-support-600 tabular-nums w-16 text-right">{words} words</span>
          <span className="text-[10px] text-support-600 w-20 text-right">{note.created}</span>
          <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
            <TagPopoverButton
              noteId={note.id}
              categories={categories}
              noteCats={noteCats}
              onTag={onTag}
              open={tagPopoverOpen}
              onToggle={onTagPopover}
            />
            <button
              onClick={() => onPin(note.id)}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                pinned ? "text-primary-400 hover:bg-primary-600/10" : "text-support-600 hover:text-support-300 hover:bg-hover-strong"
              }`}
              aria-label={pinned ? "Unpin" : "Pin"}
            >
              {pinned ? <IconPinFilled size={14} /> : <IconPin size={14} />}
            </button>
            <button
              onClick={() => onDelete(note)}
              className="p-1.5 rounded-md text-support-600 hover:text-danger-400 hover:bg-danger-600/8 transition-colors cursor-pointer"
              aria-label="Delete"
            >
              <IconTrash size={14} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: EASE }}
      className="group/card border border-border-main rounded-lg flex flex-col hover:border-border-strong hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/15 transition-all duration-200"
      style={{
        borderTopColor: primaryCat?.color ?? undefined,
        borderTopWidth: primaryCat ? "2px" : undefined,
      }}
    >
      <Link to={`/editor/${note.id}`} className="flex-1 p-4 pb-2">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary-600/10 flex items-center justify-center shrink-0">
              <IconNote size={16} className="text-primary-400" />
            </div>
            <span className="text-sm font-semibold text-support-100 truncate">
              {note.title || "Untitled"}
            </span>
          </div>
        </div>

        {preview && (
          <p className="text-xs text-support-500 line-clamp-2 leading-relaxed mt-1">{preview}</p>
        )}
      </Link>

      <div className="px-4 pb-3 pt-1 flex items-center gap-1.5">
        {noteCats.map(cid => {
          const cat = categories.find(c => c.id === cid)
          if (!cat) return null
          return <span key={cid} className="size-2 rounded-full shrink-0 opacity-50" style={{ backgroundColor: cat.color }} title={cat.name} />
        })}
        {propCount > 0 && (
          <span className="inline-flex items-center gap-0.5 text-[10px] text-support-500 bg-hover-subtle px-1.5 py-0.5 rounded">
            <IconSettings size={10} />
            {propCount}
          </span>
        )}
        <span className="text-[10px] text-support-600 tabular-nums">{words} words</span>
        <span className="text-[10px] text-support-600 ml-1">{note.created}</span>
        <div className="flex-1" />
        <div className={`flex items-center gap-0.5 transition-opacity duration-150 ${tagPopoverOpen ? "opacity-100" : "opacity-0 group-hover/card:opacity-100"}`}>
          <TagPopoverButton
            noteId={note.id}
            categories={categories}
            noteCats={noteCats}
            onTag={onTag}
            open={tagPopoverOpen}
            onToggle={onTagPopover}
          />
          <button
            onClick={() => onPin(note.id)}
            className={`p-1.5 rounded-md transition-colors cursor-pointer ${
              pinned ? "text-primary-400 hover:bg-primary-600/10" : "text-support-600 hover:text-support-300 hover:bg-hover-strong"
            }`}
            aria-label={pinned ? "Unpin" : "Pin"}
          >
            {pinned ? <IconPinFilled size={14} /> : <IconPin size={14} />}
          </button>
          <button
            onClick={() => onDelete(note)}
            className="p-1.5 rounded-md text-support-600 hover:text-danger-400 hover:bg-danger-600/8 transition-colors cursor-pointer"
            aria-label="Delete"
          >
            <IconTrash size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  )
}
