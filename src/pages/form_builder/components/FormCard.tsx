import { useState } from "react"
import type { FormDef } from "../types"
import { EASE, FIELD_TYPE_ICONS } from "../constants"
import * as motion from "motion/react-client"
import {
  IconForms,
  IconCheck,
  IconCopy,
  IconTrash,
  IconTextSize,
} from "@tabler/icons-react"

export function FormCard({
  form,
  index,
  responseCount,
  onSelect,
  onDuplicate,
  onDelete,
}: {
  form: FormDef
  index: number
  responseCount: number
  onSelect: () => void
  onDuplicate: () => void
  onDelete: () => void
}) {
  let [deleteConfirm, setDeleteConfirm] = useState(false)

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: EASE }}
      className="group/card border border-border-main rounded-lg flex flex-col hover:border-border-strong hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/15 transition-all duration-200 cursor-pointer"
      onClick={onSelect}
    >
      <div className="flex-1 p-4 pb-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary-600/10 flex items-center justify-center shrink-0">
              <IconForms size={16} className="text-primary-400" />
            </div>
            <div className="min-w-0">
              <span className="text-sm font-semibold text-support-100 truncate block">{form.name}</span>
              <span className="text-[11px] text-support-500 flex items-center gap-1.5 mt-0.5">
                <span className="px-1.5 py-0.5 rounded bg-hover-subtle text-support-400 text-[10px] font-medium">{form.layout ?? "basic"}</span>
                {form.fields.length} field{form.fields.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </div>
      </div>

      {form.fields.length > 0 && (
        <div className="px-4 pb-2">
          <div className="flex flex-wrap gap-1">
            {form.fields.slice(0, 5).map(f => {
              let TypeIcon = FIELD_TYPE_ICONS[f.type] ?? IconTextSize
              return (
                <span key={f.id} className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md bg-hover-subtle border border-border-main/50 text-support-400 truncate max-w-[8rem]">
                  <TypeIcon size={10} className="shrink-0 opacity-60" />
                  {f.label || f.type}
                </span>
              )
            })}
            {form.fields.length > 5 && (
              <span className="text-[11px] text-support-500 self-center">+{form.fields.length - 5}</span>
            )}
          </div>
        </div>
      )}

      <div className="px-4 pb-3 pt-1 flex items-center gap-2">
        {responseCount > 0 && (
          <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-primary-600/10 text-primary-400">
            {responseCount} response{responseCount !== 1 ? "s" : ""}
          </span>
        )}
        <span className="text-[10px] text-support-600">
          {new Date(form.createdAt).toLocaleDateString()}
        </span>
        <div className="flex-1" />
        <div className="flex items-center gap-0.5 opacity-0 group-hover/card:opacity-100 transition-opacity duration-150">
          <button
            className="p-1.5 rounded-md text-support-500 hover:text-support-200 hover:bg-hover-strong transition-colors cursor-pointer"
            onClick={(e) => { e.stopPropagation(); onDuplicate() }}
            aria-label={`Duplicate ${form.name}`}
          >
            <IconCopy size={14} />
          </button>
          <button
            className="p-1.5 rounded-md text-support-500 hover:text-danger-400 hover:bg-danger-900/20 transition-colors cursor-pointer"
            onClick={(e) => {
              e.stopPropagation()
              if (deleteConfirm) { onDelete(); setDeleteConfirm(false) }
              else { setDeleteConfirm(true); setTimeout(() => setDeleteConfirm(false), 2000) }
            }}
            aria-label={`Delete ${form.name}`}
          >
            {deleteConfirm ? <IconCheck size={14} className="text-danger-400" /> : <IconTrash size={14} />}
          </button>
        </div>
      </div>
    </motion.div>
  )
}
