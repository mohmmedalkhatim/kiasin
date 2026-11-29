import { useState } from "react"
import {
  IconSortAscending,
  IconChevronDown,
  IconLetterCase,
  IconClock,
} from "@tabler/icons-react"
import type { SortKey } from "../types"

export default function SortMenu({ value, onChange }: { value: SortKey; onChange: (v: SortKey) => void }) {
  const [open, setOpen] = useState(false)
  const options: { value: SortKey; label: string; icon: typeof IconLetterCase }[] = [
    { value: "title", label: "Title", icon: IconLetterCase },
    { value: "created", label: "Created", icon: IconClock },
    { value: "updated", label: "Modified", icon: IconClock },
  ]
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-[11px] text-support-500 hover:text-support-300 transition-colors px-2 py-1 rounded-md hover:bg-hover-main cursor-pointer"
      >
        <IconSortAscending size={13} />
        {options.find(o => o.value === value)?.label}
        <IconChevronDown size={11} className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1.5 z-50 bg rounded-lg border border-border-main shadow-xl shadow-dark-900/50 py-1 min-w-32 animate-[selectEnter_120ms_ease-out]">
            {options.map(opt => (
              <button
                key={opt.value}
                onClick={() => { onChange(opt.value); setOpen(false) }}
                className={`w-full text-left px-3 py-1.5 text-[12px] transition-colors duration-100 cursor-pointer ${
                  value === opt.value ? "text-primary-400 bg-primary-600/8" : "text-support-300 hover:bg-hover-main"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
