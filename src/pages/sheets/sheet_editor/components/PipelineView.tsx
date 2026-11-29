import { useState, useMemo, useCallback } from "react"
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core"
import { useDroppable } from "@dnd-kit/core"
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import * as motion from "motion/react-client"
import { AnimatePresence } from "motion/react"
import {
  IconChevronDown,
  IconSearch,
  IconX,
} from "@tabler/icons-react"
import type * as exceljs from "exceljs"

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number]

const STAGE_COLORS = [
  "bg-support-500",
  "bg-blue-500",
  "bg-yellow-500",
  "bg-emerald-500",
  "bg-primary-500",
  "bg-orange-500",
  "bg-pink-500",
  "bg-violet-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-rose-500",
]

interface PipelineCard {
  rowIndex: number
  title: string
  stage: string
  subtitle: string
}

function cardId(c: PipelineCard) { return `pcard-${c.rowIndex}` }

function PipelineCardContent({ card, isOverlay }: { card: PipelineCard; isOverlay?: boolean }) {
  return (
    <div className={`flex flex-col rounded-md border transition-all duration-150 ${
      isOverlay
        ? "border-primary-500/50 bg-dark-800 shadow-2xl shadow-black/30 w-[16rem]"
        : "border-border-main/60 bg-dark-900 hover:bg-dark-800/60 cursor-pointer"
    }`}>
      <div className="px-3 pt-2.5 pb-1.5">
        <span className="text-[13px] text-support-100 min-w-0 break-words leading-snug">{card.title}</span>
      </div>
      {card.subtitle && (
        <div className="px-3 pb-2.5">
          <span className="text-[10px] text-support-500 truncate block">{card.subtitle}</span>
        </div>
      )}
    </div>
  )
}

function SortablePipelineCard({ card, index, isDragging }: { card: PipelineCard; index: number; isDragging: boolean }) {
  let { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: cardId(card) })
  return (
    <motion.div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      {...attributes} {...listeners} layout
      initial={{ opacity: 0, y: 6 }} animate={{ opacity: isDragging ? 0.2 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.12 } }}
      transition={{ duration: 0.15, delay: index * 0.015, ease: EASE }}>
      <PipelineCardContent card={card} />
    </motion.div>
  )
}

function PipelineColumn({
  stage, color, cards, collapsed, onToggleCollapse, activeId,
}: {
  stage: string; color: string; cards: PipelineCard[]; collapsed: boolean; onToggleCollapse: () => void; activeId: string | null
}) {
  let { isOver, setNodeRef } = useDroppable({ id: stage })
  let ids = useMemo(() => cards.map(c => cardId(c)), [cards])

  if (collapsed) {
    return (
      <div ref={setNodeRef}
        className={`flex flex-col items-center w-10 shrink-0 rounded-lg py-3 cursor-pointer transition-all duration-200 hover:bg-hover-subtle/50 ${isOver ? "bg-primary-600/5 ring-1 ring-primary-500/30" : ""}`}
        onClick={onToggleCollapse}>
        <span className={`w-2 h-2 rounded-full ${color} mb-2`} />
        <span className="text-[10px] text-support-600 tabular-nums mb-2">{cards.length}</span>
        <span className="text-[10px] font-semibold text-support-500 uppercase tracking-wider [writing-mode:vertical-lr] rotate-180">{stage}</span>
      </div>
    )
  }

  return (
    <div ref={setNodeRef} className={`flex flex-col w-[17rem] shrink-0 rounded-lg transition-all duration-200 max-h-[calc(100vh-14rem)] ${isOver ? "bg-primary-600/5 ring-1 ring-primary-500/30" : ""}`}>
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="flex items-center gap-2">
          <button className="p-0.5 rounded text-support-600 hover:text-support-300 transition-colors cursor-pointer" onClick={onToggleCollapse}>
            <IconChevronDown size={12} />
          </button>
          <span className={`w-2 h-2 rounded-full ${color} transition-transform duration-200 ${isOver ? "scale-150" : ""}`} />
          <span className="text-xs font-semibold text-support-400 uppercase tracking-wider">{stage}</span>
          <span className="text-[10px] text-support-600 tabular-nums">{cards.length}</span>
        </div>
      </div>

      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div className="flex-1 overflow-y-auto px-1.5 pb-1.5 flex flex-col gap-1.5 min-h-[3rem]">
          <AnimatePresence mode="popLayout">
            {cards.map((card, i) => (
              <SortablePipelineCard key={cardId(card)} card={card} index={i} isDragging={activeId === cardId(card)} />
            ))}
          </AnimatePresence>
        </div>
      </SortableContext>
    </div>
  )
}

export default function PipelineView({
  table,
  stageColIndex,
  titleColIndex,
  subtitleColIndex,
  onMoveCard,
}: {
  table: exceljs.Table
  stageColIndex: number
  titleColIndex: number
  subtitleColIndex: number | null
  onMoveCard: (rowIndex: number, newStage: string) => void
}) {
  let [activeCard, setActiveCard] = useState<PipelineCard | null>(null)
  let [collapsedCols, setCollapsedCols] = useState<Set<string>>(new Set())
  let [cardSearch, setCardSearch] = useState("")

  let sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  let cards = useMemo<PipelineCard[]>(() => {
    return (table.rows ?? []).map((row, i) => ({
      rowIndex: i,
      title: String(row[titleColIndex] ?? ""),
      stage: String(row[stageColIndex] ?? ""),
      subtitle: subtitleColIndex != null ? String(row[subtitleColIndex] ?? "") : "",
    })).filter(c => c.title.trim())
  }, [table.rows, stageColIndex, titleColIndex, subtitleColIndex])

  let stages = useMemo(() => {
    let seen = new Set<string>()
    let result: string[] = []
    for (let card of cards) {
      let s = card.stage.trim()
      if (s && !seen.has(s)) { seen.add(s); result.push(s) }
    }
    return result
  }, [cards])

  let stageColors = useMemo(() => {
    let map: Record<string, string> = {}
    stages.forEach((s, i) => { map[s] = STAGE_COLORS[i % STAGE_COLORS.length] })
    return map
  }, [stages])

  let filteredCards = useMemo(() => {
    if (!cardSearch.trim()) return cards
    let q = cardSearch.toLowerCase()
    return cards.filter(c => c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q))
  }, [cards, cardSearch])

  let grouped = useMemo(() => {
    let map: Record<string, PipelineCard[]> = {}
    for (let s of stages) map[s] = []
    for (let card of filteredCards) {
      let s = stages.includes(card.stage) ? card.stage : stages[0]
      if (s) (map[s] ??= []).push(card)
    }
    return map
  }, [filteredCards, stages])

  let findContainer = useCallback((id: string): string | null => {
    if (stages.includes(id)) return id
    for (let s of stages) if (grouped[s]?.some(c => cardId(c) === id)) return s
    return null
  }, [stages, grouped])

  let handleDragStart = (e: DragStartEvent) => {
    setActiveCard(cards.find(c => cardId(c) === String(e.active.id)) ?? null)
  }

  let handleDragOver = (e: DragOverEvent) => {
    if (!e.over) return
    let from = findContainer(String(e.active.id))
    let to = findContainer(String(e.over.id))
    if (from && to && from !== to) {
      let card = cards.find(c => cardId(c) === String(e.active.id))
      if (card) onMoveCard(card.rowIndex, to)
    }
  }

  let handleDragEnd = (e: DragEndEvent) => {
    setActiveCard(null)
    if (!e.over) return
    let to = findContainer(String(e.over.id))
    if (!to) return
    let card = cards.find(c => cardId(c) === String(e.active.id))
    if (card && card.stage !== to) onMoveCard(card.rowIndex, to)
  }

  if (stages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3">
        <p className="text-sm text-support-400">No stage values found in the selected column</p>
        <p className="text-xs text-support-600">Add data to the stage column to see the pipeline view</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className="flex items-center gap-3 px-6 pb-4">
        <div className="relative">
          <IconSearch size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
          <input
            value={cardSearch}
            onChange={e => setCardSearch(e.target.value)}
            placeholder="Search cards"
            className="h-7 w-32 pl-7 pr-2 text-xs rounded-md border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 focus:w-48 transition-all duration-200"
          />
          {cardSearch && (
            <button className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-support-500 hover:text-support-200 cursor-pointer" onClick={() => setCardSearch("")}>
              <IconX size={11} />
            </button>
          )}
        </div>
        <span className="text-[11px] text-support-600 tabular-nums">
          {filteredCards.length} {filteredCards.length === 1 ? "card" : "cards"}
        </span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
        <div className="flex-1 overflow-x-auto px-6 pb-6">
          <div className="flex gap-4 items-start min-w-max">
            {stages.filter(s => !collapsedCols.has(s)).length === 0 ? null : null}
            {stages.map((stage, i) => (
              <motion.div key={stage} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05, ease: EASE }}>
                <PipelineColumn
                  stage={stage}
                  color={stageColors[stage]}
                  cards={grouped[stage] ?? []}
                  collapsed={collapsedCols.has(stage)}
                  onToggleCollapse={() => setCollapsedCols(prev => {
                    let n = new Set(prev); n.has(stage) ? n.delete(stage) : n.add(stage); return n
                  })}
                  activeId={activeCard ? cardId(activeCard) : null}
                />
              </motion.div>
            ))}
          </div>
        </div>

        <DragOverlay dropAnimation={null}>
          <AnimatePresence>
            {activeCard && (
              <motion.div initial={{ scale: 1 }} animate={{ scale: 1.02 }} exit={{ scale: 0.95, opacity: 0, transition: { duration: 0.1 } }}
                transition={{ type: "spring", stiffness: 300, damping: 25 }}>
                <PipelineCardContent card={activeCard} isOverlay />
              </motion.div>
            )}
          </AnimatePresence>
        </DragOverlay>
      </DndContext>
    </div>
  )
}
