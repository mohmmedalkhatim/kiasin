import { useEffect, useRef } from "react"
import { IconTag } from "@tabler/icons-react"
import type { NoteCategory } from "../types"

export default function TagPopoverButton({
  noteId, categories, noteCats, onTag, open, onToggle,
}: {
  noteId: number
  categories: NoteCategory[]
  noteCats: string[]
  onTag: (noteId: number, categoryId: string) => void
  open: boolean
  onToggle: (id: number | null) => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onToggle(null)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open, onToggle])

  if (categories.length === 0) return null

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => { e.stopPropagation(); onToggle(open ? null : noteId) }}
        className="p-1.5 rounded-md text-support-600 hover:text-support-300 hover:bg-hover-strong transition-colors cursor-pointer"
        aria-label="Tag"
      >
        <IconTag size={14} />
      </button>
      {open && (
        <div
          className="absolute right-0 bottom-full mb-1 z-50 bg rounded-lg border border-border-main shadow-xl shadow-dark-900/50 py-1 min-w-36 animate-[selectEnter_120ms_ease-out]"
          onClick={(e) => e.stopPropagation()}
        >
          {categories.map(cat => {
            const active = noteCats.includes(cat.id)
            return (
              <button
                key={cat.id}
                onClick={() => onTag(noteId, cat.id)}
                className={`w-full text-left px-3 py-1.5 text-[12px] transition-colors duration-100 flex items-center gap-2 ${
                  active ? "bg-hover-subtle" : "hover:bg-hover-main"
                }`}
              >
                <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                <span className="flex-1 text-support-300">{cat.name}</span>
                {active && <span className="text-primary-400 text-[10px] font-bold">ON</span>}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
