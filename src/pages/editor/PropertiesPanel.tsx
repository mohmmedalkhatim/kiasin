import { useState, useCallback } from "react"
import { useDispatch, useSelector } from "react-redux"
import type { AppDispatch, RootState } from "../../contexts/store"
import {
  create_note_prop,
  update_note_prop,
  delete_note_prop,
} from "../../contexts/notes"
import type { NoteProp, PropType } from "../../contexts/notes"
import {
  IconPlus,
  IconTrash,
  IconChevronDown,
} from "@tabler/icons-react"

const PROP_TYPES: { value: PropType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "checkbox", label: "Checkbox" },
  { value: "select", label: "Select" },
  { value: "url", label: "URL" },
]

function PropRow({ prop }: { prop: NoteProp }) {
  const dispatch = useDispatch<AppDispatch>()
  const [editing, setEditing] = useState(false)
  const [key, setKey] = useState(prop.key)
  const [value, setValue] = useState(prop.value ?? "")

  const save = useCallback(() => {
    dispatch(update_note_prop({ ...prop, key, value: value || null }))
    setEditing(false)
  }, [dispatch, prop, key, value])

  const handleDelete = useCallback(() => {
    dispatch(delete_note_prop(prop.id))
  }, [dispatch, prop.id])

  const renderValueInput = () => {
    switch (prop.prop_type as PropType) {
      case "checkbox":
        return (
          <input
            type="checkbox"
            checked={value === "true"}
            onChange={(e) => {
              const v = e.target.checked ? "true" : "false"
              setValue(v)
              dispatch(update_note_prop({ ...prop, key, value: v }))
            }}
            className="size-4 rounded accent-primary-600 cursor-pointer"
          />
        )
      case "number":
        return (
          <input
            type="number"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => e.key === "Enter" && save()}
            className="w-full h-7 px-2 text-[12px] bg-hover-subtle rounded border border-border-main outline-none text-support-200 focus:border-primary-600 transition-colors"
          />
        )
      case "date":
        return (
          <input
            type="date"
            value={value}
            onChange={(e) => {
              setValue(e.target.value)
              dispatch(update_note_prop({ ...prop, key, value: e.target.value || null }))
            }}
            className="w-full h-7 px-2 text-[12px] bg-hover-subtle rounded border border-border-main outline-none text-support-200 focus:border-primary-600 transition-colors"
          />
        )
      case "url":
        return (
          <input
            type="url"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder="https://..."
            className="w-full h-7 px-2 text-[12px] bg-hover-subtle rounded border border-border-main outline-none text-support-200 placeholder:text-support-600 focus:border-primary-600 transition-colors"
          />
        )
      default:
        return (
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => e.key === "Enter" && save()}
            placeholder="Empty"
            className="w-full h-7 px-2 text-[12px] bg-hover-subtle rounded border border-border-main outline-none text-support-200 placeholder:text-support-600 focus:border-primary-600 transition-colors"
          />
        )
    }
  }

  return (
    <div className="group flex flex-col gap-1 py-2 px-1 rounded-lg hover:bg-hover-subtle transition-colors">
      <div className="flex items-center gap-2">
        {editing ? (
          <input
            type="text"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            onBlur={save}
            onKeyDown={(e) => e.key === "Enter" && save()}
            autoFocus
            className="flex-1 h-6 px-1.5 text-[11px] font-medium bg-hover-subtle rounded border border-primary-600 outline-none text-support-200"
          />
        ) : (
          <button
            onClick={() => setEditing(true)}
            className="text-[11px] font-medium text-support-400 hover:text-support-200 cursor-pointer transition-colors truncate"
          >
            {prop.key}
          </button>
        )}
        <span className="text-[9px] px-1.5 py-0.5 rounded bg-hover-main text-support-500 uppercase tracking-wider shrink-0">
          {prop.prop_type}
        </span>
        <button
          onClick={handleDelete}
          className="size-5 flex items-center justify-center rounded text-support-600 opacity-0 group-hover:opacity-100 hover:text-red-400 hover:bg-hover-strong cursor-pointer transition-all"
        >
          <IconTrash size={12} />
        </button>
      </div>
      <div className="pl-0.5">{renderValueInput()}</div>
    </div>
  )
}

export default function PropertiesPanel({ noteId }: { noteId: string }) {
  const dispatch = useDispatch<AppDispatch>()
  const props = useSelector((s: RootState) => s.notes.props)
  const [showAdd, setShowAdd] = useState(false)
  const [newKey, setNewKey] = useState("")
  const [newType, setNewType] = useState<PropType>("text")

  const handleAdd = useCallback(() => {
    if (!newKey.trim()) return
    dispatch(
      create_note_prop({
        note_id: noteId,
        key: newKey.trim(),
        value: null,
        prop_type: newType,
      })
    )
    setNewKey("")
    setNewType("text")
    setShowAdd(false)
  }, [dispatch, noteId, newKey, newType])

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-[10px] font-semibold text-support-500 uppercase tracking-wider">
          Properties
        </h4>
        <button
          onClick={() => setShowAdd((s) => !s)}
          className="size-6 flex items-center justify-center rounded-md text-support-400 hover:text-support-100 hover:bg-hover-strong cursor-pointer transition-colors"
        >
          <IconPlus size={14} />
        </button>
      </div>

      {showAdd && (
        <div className="mb-3 p-3 rounded-lg border border-border-main bg-hover-subtle space-y-2">
          <input
            type="text"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="Property name"
            autoFocus
            className="w-full h-8 px-2.5 text-[12px] bg-dark-900 rounded-lg border border-border-main outline-none text-support-200 placeholder:text-support-600 focus:border-primary-600 transition-colors"
          />
          <div className="relative">
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as PropType)}
              className="w-full h-8 px-2.5 text-[12px] bg-dark-900 rounded-lg border border-border-main outline-none text-support-200 cursor-pointer appearance-none transition-colors"
            >
              {PROP_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            <IconChevronDown
              size={12}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-support-500 pointer-events-none"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => {
                setShowAdd(false)
                setNewKey("")
              }}
              className="h-7 px-3 text-[11px] text-support-400 rounded-lg hover:bg-hover-strong cursor-pointer transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={!newKey.trim()}
              className="h-7 px-3 text-[11px] text-support-100 bg-primary-600 rounded-lg hover:bg-primary-500 disabled:opacity-40 cursor-pointer transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      )}

      {props.length === 0 && !showAdd ? (
        <p className="text-[12px] text-support-600 italic">
          No properties yet
        </p>
      ) : (
        <div className="space-y-0.5">
          {props.map((p) => (
            <PropRow key={p.id} prop={p} />
          ))}
        </div>
      )}
    </>
  )
}
