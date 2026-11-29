import { IconCalendar } from "@tabler/icons-react"
import type { CardRow } from "../types"
import { PRIORITY_COLORS } from "../constants"

export default function CardContent({ card, isOverlay }: { card: CardRow; isOverlay?: boolean }) {
  let priorityClass = PRIORITY_COLORS[card.priority] ?? ""
  let hasMeta = card.priority || card.dueDate || card.assignee

  return (
    <div className={`flex flex-col rounded-md border transition-all duration-150 ${
      isOverlay
        ? "border-primary-500/50 bg-dark-800 shadow-2xl shadow-black/30 w-[16rem]"
        : "border-border-main/60 bg-dark-900 hover:bg-dark-800/60 cursor-pointer"
    }`}>
      <div className="px-3 pt-2.5 pb-1.5">
        <span className="text-[13px] text-support-100 min-w-0 break-words leading-snug">{card.title}</span>
      </div>
      {hasMeta && (
        <div className="flex items-center gap-1.5 flex-wrap px-3 pb-2.5">
          {card.priority && (
            <span className={`text-[10px] px-1.5 py-px rounded font-medium ${priorityClass}`}>{card.priority}</span>
          )}
          {card.dueDate && (
            <span className="flex items-center gap-1 text-[10px] text-support-500">
              <IconCalendar size={10} />{card.dueDate}
            </span>
          )}
          {card.assignee && (
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary-600/15 text-[9px] font-bold text-primary-300 uppercase" title={card.assignee}>
              {card.assignee.charAt(0)}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
