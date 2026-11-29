import { useState, useRef, useEffect } from "react"
import { IconPencil } from "@tabler/icons-react"

export function InlineFormName({ name, onChange }: { name: string; onChange: (name: string) => void }) {
  let [editing, setEditing] = useState(false)
  let [draft, setDraft] = useState(name)
  let inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) {
      setDraft(name)
      requestAnimationFrame(() => inputRef.current?.select())
    }
  }, [editing])

  let commit = () => {
    let trimmed = draft.trim()
    if (trimmed && trimmed !== name) onChange(trimmed)
    setEditing(false)
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit()
          if (e.key === "Escape") setEditing(false)
        }}
        className="text-sm font-medium bg-transparent outline-none border-b border-primary-600 text-support-100 w-48"
      />
    )
  }

  return (
    <button
      className="flex items-center gap-1.5 text-sm font-medium text-support-100 hover:text-primary-400 transition-colors cursor-pointer group"
      onClick={() => setEditing(true)}
    >
      {name}
      <IconPencil size={12} className="opacity-0 group-hover:opacity-60 transition-opacity" />
    </button>
  )
}
