import type { FormDef, FormLayout } from "../types"
import { IconFilter, IconX } from "@tabler/icons-react"

export function FormsFilterBar({
  formsList,
  responseCounts,
  layoutFilter,
  onLayoutFilter,
  responseFilter,
  onResponseFilter,
}: {
  formsList: FormDef[]
  responseCounts: Record<string, number>
  layoutFilter: FormLayout | "all"
  onLayoutFilter: (v: FormLayout | "all") => void
  responseFilter: "all" | "has_responses" | "no_responses"
  onResponseFilter: (v: "all" | "has_responses" | "no_responses") => void
}) {
  let usedLayouts = [...new Set(formsList.map(f => f.layout ?? "basic"))]
  let hasResponses = formsList.some(f => (responseCounts[f.id] ?? 0) > 0)
  let isFiltering = layoutFilter !== "all" || responseFilter !== "all"

  if (formsList.length < 2) return null

  return (
    <div className="flex items-center gap-2 mb-4">
      <span className="text-[11px] font-semibold text-support-500 uppercase tracking-wider mr-1">
        <IconFilter size={12} className="inline -mt-0.5" /> Filter
      </span>

      <div className="flex items-center gap-0.5 bg-hover-subtle/50 rounded-lg p-0.5">
        <button
          className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
            layoutFilter === "all"
              ? "bg-dark-900 text-support-100 shadow-sm"
              : "text-support-500 hover:text-support-300"
          }`}
          onClick={() => onLayoutFilter("all")}
        >
          All layouts
        </button>
        {usedLayouts.map(l => (
          <button
            key={l}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer capitalize ${
              layoutFilter === l
                ? "bg-dark-900 text-support-100 shadow-sm"
                : "text-support-500 hover:text-support-300"
            }`}
            onClick={() => onLayoutFilter(layoutFilter === l ? "all" : l)}
          >
            {l}
          </button>
        ))}
      </div>

      {hasResponses && (
        <div className="flex items-center gap-0.5 bg-hover-subtle/50 rounded-lg p-0.5 ml-1">
          <button
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
              responseFilter === "all"
                ? "bg-dark-900 text-support-100 shadow-sm"
                : "text-support-500 hover:text-support-300"
            }`}
            onClick={() => onResponseFilter("all")}
          >
            Any
          </button>
          <button
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
              responseFilter === "has_responses"
                ? "bg-dark-900 text-support-100 shadow-sm"
                : "text-support-500 hover:text-support-300"
            }`}
            onClick={() => onResponseFilter(responseFilter === "has_responses" ? "all" : "has_responses")}
          >
            Has responses
          </button>
          <button
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
              responseFilter === "no_responses"
                ? "bg-dark-900 text-support-100 shadow-sm"
                : "text-support-500 hover:text-support-300"
            }`}
            onClick={() => onResponseFilter(responseFilter === "no_responses" ? "all" : "no_responses")}
          >
            No responses
          </button>
        </div>
      )}

      {isFiltering && (
        <button
          className="text-[11px] text-support-500 hover:text-support-300 cursor-pointer ml-1 flex items-center gap-1"
          onClick={() => { onLayoutFilter("all"); onResponseFilter("all") }}
        >
          <IconX size={11} />
          Clear
        </button>
      )}
    </div>
  )
}
