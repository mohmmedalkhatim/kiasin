import { useState, useEffect, useCallback } from "react"
import { useDispatch, useSelector } from "react-redux"
import * as motion from "motion/react-client"
import {
  IconTrash,
  IconCalendar,
  IconUser,
  IconFlag3,
  IconX,
  IconCopy,
  IconNote,
} from "@tabler/icons-react"
import NativeSelect from "../../../components/native-select"
import Input from "../../../components/input"
import DatePicker from "../../../components/datepicker"
import type { CardRow } from "../types"
import { EASE, PRIORITIES, PRIORITY_COLORS } from "../constants"
import { resolveColor } from "../utils"
import PropertyRow from "./PropertyRow"
import CardEditor from "./CardEditor"
import type { AppDispatch, RootState } from "../../../contexts/store"
import { retrieve_note, create_note, update_note } from "../../../contexts/notes"

export default function SidePeek({
  card, statuses, colors, onClose, onUpdate, onDelete, onDuplicate,
}: {
  card: CardRow; statuses: string[]; colors: Record<string, string>; onClose: () => void; onUpdate: (patch: Partial<CardRow>) => void; onDelete: () => void; onDuplicate?: () => void
}) {
  const dispatch = useDispatch<AppDispatch>()
  const activeNote = useSelector((s: RootState) => s.notes.active)
  const [noteLoaded, setNoteLoaded] = useState(false)

  let statusDot = resolveColor(colors, card.status)
  let priorityClass = PRIORITY_COLORS[card.priority] ?? ""

  useEffect(() => {
    setNoteLoaded(false)
    if (card.noteId) {
      dispatch(retrieve_note(card.noteId)).then(() => setNoteLoaded(true))
    } else {
      setNoteLoaded(true)
    }
  }, [card.rowIndex])

  const ensureNote = useCallback(async (): Promise<string> => {
    if (card.noteId) return card.noteId
    const result = await dispatch(create_note()).unwrap()
    onUpdate({ noteId: result.id })
    return result.id
  }, [card.noteId, dispatch, onUpdate])

  const handleEditorChange = useCallback(async (json: string) => {
    const noteId = await ensureNote()
    dispatch(update_note({ id: noteId, content: json, title: card.title || "Untitled" }))
  }, [ensureNote, dispatch, card.title])

  return (
    <motion.div
      initial={{ x: "100%", opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: "100%", opacity: 0, transition: { duration: 0.15 } }}
      transition={{ duration: 0.25, ease: EASE }}
      className="w-[26rem] shrink-0 border-l border-border-main bg-dark-900 flex flex-col h-full overflow-hidden z-50 relative"
    >
      <div className="flex items-center justify-between px-5 py-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full ${statusDot} shrink-0 ring-2 ring-dark-900`} />
          <span className="text-[11px] font-medium text-support-400 uppercase tracking-wider truncate">{card.status}</span>
        </div>
        <div className="flex items-center gap-1">
          {onDuplicate && (
            <button className="p-1.5 rounded-md text-support-600 hover:text-support-300 hover:bg-hover-strong transition-colors cursor-pointer"
              onClick={onDuplicate} aria-label="Duplicate" title="Duplicate">
              <IconCopy size={13} />
            </button>
          )}
          <button className="p-1.5 rounded-md text-support-600 hover:text-danger-400 hover:bg-danger-900/15 transition-colors cursor-pointer"
            onClick={onDelete} aria-label="Delete" title="Delete">
            <IconTrash size={13} />
          </button>
          <div className="w-px h-4 bg-border-main/50 mx-1" />
          <button className="p-1.5 rounded-md text-support-500 hover:text-support-200 hover:bg-hover-strong transition-colors cursor-pointer"
            onClick={onClose} aria-label="Close">
            <IconX size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-6 pt-4 pb-5">
          <input
            className="text-lg font-semibold bg-transparent outline-none w-full placeholder:text-support-500 text-support-100 leading-snug border-b border-transparent focus:border-border-main pb-2 transition-colors"
            value={card.title}
            onChange={(e) => onUpdate({ title: e.target.value })}
            placeholder="Untitled"
          />
        </div>

        <div className="px-5">
          <p className="text-[10px] font-semibold text-support-600 uppercase tracking-wider px-1 mb-2">Properties</p>
          <div className="rounded-lg border border-border-main/40 divide-y divide-border-main/40 overflow-hidden">
            <PropertyRow icon={<span className={`w-2 h-2 rounded-full ${statusDot}`} />} label="Status">
              <NativeSelect size="sm" value={card.status} onChange={(e) => onUpdate({ status: e.target.value })} options={statuses.map(s => ({ label: s, value: s }))} />
            </PropertyRow>

            <PropertyRow icon={<IconFlag3 size={12} />} label="Priority">
              <div className="flex items-center gap-2">
                <NativeSelect size="sm" value={card.priority} onChange={(e) => onUpdate({ priority: e.target.value })} options={PRIORITIES} />
                {card.priority && <span className={`text-[9px] px-1.5 py-px rounded font-semibold shrink-0 ${priorityClass}`}>{card.priority}</span>}
              </div>
            </PropertyRow>

            <PropertyRow icon={<IconUser size={12} />} label="Assignee">
              <Input size="sm" value={card.assignee} onChange={(e) => onUpdate({ assignee: e.target.value })} placeholder="Add assignee..." />
            </PropertyRow>

            <PropertyRow icon={<IconCalendar size={12} />} label="Due date">
              <DatePicker size="sm" value={card.dueDate} onChange={(val) => onUpdate({ dueDate: val })} placeholder="Set date" clearable />
            </PropertyRow>
          </div>
        </div>

        <div className="px-5 mt-5">
          <div className="flex items-center gap-2 mb-3">
            <IconNote size={13} className="text-support-500" />
            <p className="text-[10px] font-semibold text-support-600 uppercase tracking-wider">Description</p>
            {card.noteId && (
              <a
                href={`/editor/${card.noteId}`}
                onClick={(e) => { e.preventDefault(); window.location.href = `/editor/${card.noteId}` }}
                className="text-[10px] text-primary-500 hover:text-primary-400 ml-auto cursor-pointer transition-colors"
              >
                Open full editor
              </a>
            )}
          </div>
          <div className="rounded-lg border border-border-main/40 p-3 bg-hover-subtle/30 min-h-[160px]">
            {noteLoaded && (
              <CardEditor
                content={activeNote?.content ?? null}
                onChange={handleEditorChange}
              />
            )}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
