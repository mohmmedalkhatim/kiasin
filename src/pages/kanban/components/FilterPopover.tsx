import { useEffect, useRef } from "react"
import { IconFilter } from "@tabler/icons-react"
import * as motion from "motion/react-client"
import { AnimatePresence } from "motion/react"
import { EASE, PRIORITIES } from "../constants"

export default function FilterPopover({
  showFilter, setShowFilter, hasActiveFilter,
  filterPriority, setFilterPriority,
  filterAssignee, setFilterAssignee,
  allAssignees,
}: {
  showFilter: boolean
  setShowFilter: (v: boolean | ((p: boolean) => boolean)) => void
  hasActiveFilter: boolean
  filterPriority: string
  setFilterPriority: (v: string) => void
  filterAssignee: string
  setFilterAssignee: (v: string) => void
  allAssignees: string[]
}) {
  let ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!showFilter) return
    let handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setShowFilter(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [showFilter, setShowFilter])

  return (
    <div className="relative" ref={ref}>
      <button
        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] transition-colors cursor-pointer ${
          hasActiveFilter ? "text-primary-400 bg-primary-600/10" : "text-support-500 hover:text-support-300 hover:bg-hover-subtle"
        }`}
        onClick={() => setShowFilter(f => !f)}
      >
        <IconFilter size={13} />Filter
        {hasActiveFilter && <span className="w-1.5 h-1.5 rounded-full bg-primary-400" />}
      </button>

      <AnimatePresence>
        {showFilter && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1 } }}
            transition={{ duration: 0.15, ease: EASE }}
            className="absolute right-0 top-full mt-2 w-64 z-[100] rounded-lg border border-border-main bg-dark-900 shadow-xl shadow-black/30 overflow-hidden"
          >
            <div className="px-3 py-2.5 border-b border-border-main/50 flex items-center justify-between">
              <span className="text-[11px] font-semibold text-support-400 uppercase tracking-wider">Filters</span>
              {hasActiveFilter && (
                <button className="text-[10px] text-primary-400 hover:text-primary-300 cursor-pointer"
                  onClick={() => { setFilterPriority(""); setFilterAssignee("") }}>
                  Clear all
                </button>
              )}
            </div>

            <div className="p-3 flex flex-col gap-3">
              <div>
                <label className="text-[10px] text-support-500 font-medium mb-1.5 block">Priority</label>
                <div className="flex flex-wrap gap-1">
                  {[{ value: "", label: "All" }, ...PRIORITIES.filter(p => p.value)].map(p => (
                    <button
                      key={p.value}
                      className={`px-2.5 py-1 text-[11px] rounded-md border transition-colors cursor-pointer ${
                        filterPriority === p.value
                          ? "border-primary-500/40 bg-primary-600/10 text-primary-400"
                          : "border-border-main/50 text-support-400 hover:text-support-200 hover:border-border-main"
                      }`}
                      onClick={() => setFilterPriority(p.value)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {allAssignees.length > 0 && (
                <div>
                  <label className="text-[10px] text-support-500 font-medium mb-1.5 block">Assignee</label>
                  <div className="flex flex-wrap gap-1">
                    <button
                      className={`px-2.5 py-1 text-[11px] rounded-md border transition-colors cursor-pointer ${
                        !filterAssignee
                          ? "border-primary-500/40 bg-primary-600/10 text-primary-400"
                          : "border-border-main/50 text-support-400 hover:text-support-200 hover:border-border-main"
                      }`}
                      onClick={() => setFilterAssignee("")}
                    >
                      All
                    </button>
                    {allAssignees.map(a => (
                      <button
                        key={a}
                        className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded-md border transition-colors cursor-pointer ${
                          filterAssignee === a
                            ? "border-primary-500/40 bg-primary-600/10 text-primary-400"
                            : "border-border-main/50 text-support-400 hover:text-support-200 hover:border-border-main"
                        }`}
                        onClick={() => setFilterAssignee(a)}
                      >
                        <span className="w-4 h-4 rounded-full bg-primary-600/15 text-[8px] font-bold text-primary-300 uppercase inline-flex items-center justify-center">
                          {a.charAt(0)}
                        </span>
                        {a}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
