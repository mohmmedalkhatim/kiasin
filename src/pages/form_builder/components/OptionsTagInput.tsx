import { useState, useRef } from "react"
import { IconX } from "@tabler/icons-react"

export function OptionsTagInput({
  options,
  onChange,
}: {
  options: string[]
  onChange: (opts: string[]) => void
}) {
  const [draft, setDraft] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)

  const commit = () => {
    const val = draft.trim()
    if (val && !options.includes(val)) {
      onChange([...options, val])
    }
    setDraft("")
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === "Enter" || e.key === ",") && !e.nativeEvent.isComposing) {
      e.preventDefault()
      commit()
    }
    if (e.key === "Backspace" && draft === "" && options.length > 0) {
      onChange(options.slice(0, -1))
    }
  }

  const remove = (idx: number) => {
    onChange(options.filter((_, i) => i !== idx))
  }

  return (
    <div className="relative">
      <label className="absolute -top-2 left-3 px-1 bg-dark-900 z-[1] text-[11px] font-medium text-support-400">
        Options
      </label>
      <div
        className="flex flex-wrap items-center gap-1.5 min-h-9 rounded-lg border border-border-main hover:border-border-strong focus-within:border-primary-600 transition-colors duration-150 px-2.5 py-1.5 cursor-text"
        onClick={() => inputRef.current?.focus()}
      >
        {options.map((opt, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 text-xs bg-hover-subtle border border-border-main rounded-md px-2 py-0.5 text-support-200"
          >
            {opt}
            <button
              type="button"
              className="text-support-500 hover:text-support-200 transition-colors cursor-pointer"
              onClick={(e) => { e.stopPropagation(); remove(i) }}
              aria-label={`Remove ${opt}`}
            >
              <IconX size={10} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          className="flex-1 min-w-[4rem] bg-transparent text-sm outline-none placeholder:text-support-500"
          placeholder={options.length === 0 ? "Type and press Enter" : "Add more..."}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commit}
        />
      </div>
    </div>
  )
}
