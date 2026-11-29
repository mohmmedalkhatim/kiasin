import {
  IconSearch,
  IconLayoutGrid,
  IconList,
} from "@tabler/icons-react"
import type { NoteCategory, SortKey } from "../types"
import SortMenu from "./SortMenu"

export default function NotesToolbar({
  search, onSearch, categories, activeFilter, onFilter, sort, onSort, mode, onMode,
}: {
  search: string
  onSearch: (v: string) => void
  categories: NoteCategory[]
  activeFilter: string | null
  onFilter: (v: string | null) => void
  sort: SortKey
  onSort: (v: SortKey) => void
  mode: "grid" | "list"
  onMode: (v: "grid" | "list") => void
}) {
  return (
    <div className="flex items-center gap-1">
      <div className="relative mr-1">
        <IconSearch size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
        <input
          value={search}
          onChange={e => onSearch(e.target.value)}
          placeholder="Search"
          className="h-7 w-36 pl-7 pr-2 text-xs rounded-md border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 focus:w-52 transition-all duration-200"
        />
      </div>

      {categories.length > 0 && (
        <div className="flex items-center gap-0.5 px-1 border-l border-border-main ml-1">
          <button
            onClick={() => onFilter(null)}
            className={`text-[11px] px-2 py-1 rounded-md transition-colors duration-100 cursor-pointer ${
              !activeFilter ? "bg-primary-600/15 text-primary-400" : "text-support-500 hover:text-support-300 hover:bg-hover-main"
            }`}
          >
            All
          </button>
          {categories.map(cat => (
            <button
              key={cat.id}
              onClick={() => onFilter(activeFilter === cat.id ? null : cat.id)}
              className="text-[11px] px-2 py-1 rounded-md transition-colors duration-100 hover:bg-hover-main flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: activeFilter === cat.id ? cat.color + "18" : undefined,
                color: activeFilter === cat.id ? cat.color : undefined,
              }}
            >
              <span className="size-1.5 rounded-full" style={{ backgroundColor: cat.color }} />
              {cat.name}
            </button>
          ))}
        </div>
      )}

      <div className="border-l border-border-main pl-1 ml-1">
        <SortMenu value={sort} onChange={onSort} />
      </div>

      <div className="flex items-center border border-border-main rounded-md overflow-hidden ml-1">
        <button
          onClick={() => onMode("grid")}
          className={`p-1.5 transition-colors duration-100 cursor-pointer ${mode === "grid" ? "bg-hover-main text-support-200" : "text-support-600 hover:text-support-400"}`}
        >
          <IconLayoutGrid size={14} />
        </button>
        <button
          onClick={() => onMode("list")}
          className={`p-1.5 transition-colors duration-100 cursor-pointer ${mode === "list" ? "bg-hover-main text-support-200" : "text-support-600 hover:text-support-400"}`}
        >
          <IconList size={14} />
        </button>
      </div>
    </div>
  )
}
