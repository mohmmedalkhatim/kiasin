import { useState, useEffect, useMemo } from "react"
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
import * as motion from "motion/react-client"
import { AnimatePresence } from "motion/react"
import {
  IconPlus,
  IconCheck,
  IconLayoutKanban,
  IconSearch,
} from "@tabler/icons-react"
import Header from "../../../components/header"
import Button from "../../../components/Button"
import Input from "../../../components/input"
import NativeSelect from "../../../components/native-select"
import { Dialog } from "../../../components/Dialog"
import type { BoardData, CardRow, SortKey } from "../types"
import { EASE } from "../constants"
import { cardId, findContainer, resolveColor, sortCards } from "../utils"
import DropColumn from "./DropColumn"
import FilterPopover from "./FilterPopover"
import CardContent from "./CardContent"
import SidePeek from "./SidePeek"

export default function BoardView({
  board, onBack, onAddCard, onAddColumn, onUpdateCard, onDeleteCard, onDuplicateCard, onMoveCard, onDeleteColumn, onChangeColumnColor, onRenameColumn,
}: {
  board: BoardData
  onBack: () => void
  onAddCard: (status: string, title: string) => void
  onAddColumn: (name: string) => void
  onUpdateCard: (rowIndex: number, patch: Partial<CardRow>) => void
  onDeleteCard: (rowIndex: number) => void
  onDuplicateCard: (rowIndex: number) => void
  onMoveCard: (rowIndex: number, newStatus: string) => void
  onDeleteColumn: (colName: string) => void
  onChangeColumnColor: (status: string, color: string) => void
  onRenameColumn: (oldName: string, newName: string) => void
}) {
  let [peekCard, setPeekCard] = useState<CardRow | null>(null)
  let [activeCard, setActiveCard] = useState<CardRow | null>(null)
  let [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set())
  let [collapsedCols, setCollapsedCols] = useState<Set<string>>(new Set())
  let [filterPriority, setFilterPriority] = useState("")
  let [filterAssignee, setFilterAssignee] = useState("")
  let [sortBy, setSortBy] = useState<SortKey>("none")
  let [showFilter, setShowFilter] = useState(false)
  let [cardSearch, setCardSearch] = useState("")
  let [addColOpen, setAddColOpen] = useState(false)
  let [newColName, setNewColName] = useState("")

  let sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }))

  useEffect(() => {
    let handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (peekCard) { setPeekCard(null); return }
        if (showFilter) { setShowFilter(false); return }
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [peekCard, showFilter])

  let allAssignees = useMemo(() => {
    let set = new Set<string>()
    board.cards.forEach(c => { if (c.assignee) set.add(c.assignee) })
    return Array.from(set).sort()
  }, [board.cards])

  let filteredCards = useMemo(() => {
    let cards = board.cards
    if (filterPriority) cards = cards.filter(c => c.priority === filterPriority)
    if (filterAssignee) cards = cards.filter(c => c.assignee === filterAssignee)
    if (cardSearch.trim()) {
      let q = cardSearch.toLowerCase()
      cards = cards.filter(c => c.title.toLowerCase().includes(q) || c.assignee.toLowerCase().includes(q))
    }
    return cards
  }, [board.cards, filterPriority, filterAssignee, cardSearch])

  let grouped = useMemo(() => {
    let map: Record<string, CardRow[]> = {}
    for (let s of board.statuses) map[s] = []
    for (let card of filteredCards) {
      let status = board.statuses.includes(card.status) ? card.status : board.statuses[0]
      ;(map[status] ??= []).push(card)
    }
    if (sortBy !== "none") {
      for (let s of board.statuses) map[s] = sortCards(map[s], sortBy)
    }
    return map
  }, [filteredCards, board.statuses, sortBy])

  let visibleStatuses = board.statuses.filter(s => !hiddenCols.has(s))
  let hiddenStatuses = board.statuses.filter(s => hiddenCols.has(s))
  let hasActiveFilter = filterPriority || filterAssignee || cardSearch.trim()

  let handleDragStart = (e: DragStartEvent) => {
    setActiveCard(board.cards.find(c => cardId(c) === String(e.active.id)) ?? null)
  }

  let handleDragOver = (e: DragOverEvent) => {
    if (!e.over) return
    let from = findContainer(String(e.active.id), grouped, board.statuses)
    let to = findContainer(String(e.over.id), grouped, board.statuses)
    if (from && to && from !== to) {
      let card = board.cards.find(c => cardId(c) === String(e.active.id))
      if (card) onMoveCard(card.rowIndex, to)
    }
  }

  let handleDragEnd = (e: DragEndEvent) => {
    setActiveCard(null)
    if (!e.over) return
    let to = findContainer(String(e.over.id), grouped, board.statuses)
    if (!to) return
    let card = board.cards.find(c => cardId(c) === String(e.active.id))
    if (card && card.status !== to) onMoveCard(card.rowIndex, to)
  }

  return (
    <div className="flex h-screen">
      <div className={`flex flex-col flex-1 min-w-0 transition-all duration-300`}>
        <Header>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-1.5 text-sm text-support-400 hover:text-support-200 transition-colors cursor-pointer" onClick={onBack}>
              <IconLayoutKanban size={16} />Boards
            </button>
            <span className="text-support-600">/</span>
            <h1 className="text-sm font-medium">{board.name}</h1>
            <span className="text-[10px] text-support-600 tabular-nums">{board.cards.length} cards</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="relative mr-1">
              <IconSearch size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
              <input
                value={cardSearch}
                onChange={e => setCardSearch(e.target.value)}
                placeholder="Search cards"
                className="h-7 w-32 pl-7 pr-2 text-xs rounded-md border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 focus:w-48 transition-all duration-200"
              />
            </div>
            {hiddenStatuses.map(s => (
              <button key={s} className="flex items-center gap-1 text-[10px] text-support-400 px-2 py-1 rounded-md bg-hover-subtle hover:bg-hover-strong transition-colors cursor-pointer"
                onClick={() => setHiddenCols(prev => { let n = new Set(prev); n.delete(s); return n })}>
                <span className={`w-1.5 h-1.5 rounded-full ${resolveColor(board.colors, s)}`} />{s}
              </button>
            ))}
            <FilterPopover
              showFilter={showFilter}
              setShowFilter={setShowFilter}
              hasActiveFilter={!!hasActiveFilter}
              filterPriority={filterPriority}
              setFilterPriority={setFilterPriority}
              filterAssignee={filterAssignee}
              setFilterAssignee={setFilterAssignee}
              allAssignees={allAssignees}
            />
            <NativeSelect
              size="sm"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              options={[
                { value: "none", label: "No sort" },
                { value: "priority", label: "Priority" },
                { value: "dueDate", label: "Due date" },
                { value: "assignee", label: "Assignee" },
                { value: "title", label: "Title" },
              ]}
            />
          </div>
        </Header>

        <Dialog open={addColOpen} onClose={() => setAddColOpen(false)} title="New Column" widthClass="w-72">
          <div className="flex flex-col gap-3 px-6">
            <Input label="Column name" value={newColName} onChange={(e) => setNewColName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing && newColName.trim()) { onAddColumn(newColName.trim()); setNewColName(""); setAddColOpen(false) } }} />
            <Button className="w-full" icon={<IconCheck size={16} />} disabled={!newColName.trim()}
              onClick={() => { if (newColName.trim()) { onAddColumn(newColName.trim()); setNewColName(""); setAddColOpen(false) } }}>Add</Button>
          </div>
        </Dialog>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
          <div className="flex-1 overflow-x-auto px-6 pb-6 pt-20">
            <div className="flex gap-4 items-start min-w-max">
              {visibleStatuses.map((status, i) => (
                <motion.div key={status} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.05, ease: EASE }} className="flex">
                  <DropColumn
                    status={status}
                    color={resolveColor(board.colors, status)}
                    cards={grouped[status] ?? []}
                    collapsed={collapsedCols.has(status)}
                    onToggleCollapse={() => setCollapsedCols(prev => {
                      let n = new Set(prev); n.has(status) ? n.delete(status) : n.add(status); return n
                    })}
                    onAddCard={(title) => onAddCard(status, title)}
                    onClickCard={setPeekCard}
                    onHide={() => setHiddenCols(prev => new Set(prev).add(status))}
                    onDelete={() => onDeleteColumn(status)}
                    onChangeColor={(c) => onChangeColumnColor(status, c)}
                    onRename={(name) => onRenameColumn(status, name)}
                    activeId={activeCard ? cardId(activeCard) : null}
                  />
                </motion.div>
              ))}

              <button className="flex items-center gap-2 px-4 py-2.5 h-fit rounded-lg text-xs text-support-500 hover:text-support-300 hover:bg-hover-subtle transition-colors cursor-pointer shrink-0"
                onClick={() => setAddColOpen(true)}>
                <IconPlus size={14} />Add column
              </button>
            </div>
          </div>

          <DragOverlay dropAnimation={null}>
            <AnimatePresence>
              {activeCard && (
                <motion.div initial={{ scale: 1 }} animate={{ scale: 1.02 }} exit={{ scale: 0.95, opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}>
                  <CardContent card={activeCard} isOverlay />
                </motion.div>
              )}
            </AnimatePresence>
          </DragOverlay>
        </DndContext>
      </div>

      <AnimatePresence>
        {peekCard && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40"
              onClick={() => setPeekCard(null)}
            />
            <SidePeek
              card={peekCard}
            statuses={board.statuses}
            colors={board.colors}
            onClose={() => setPeekCard(null)}
            onUpdate={(patch) => {
              onUpdateCard(peekCard.rowIndex, patch)
              setPeekCard(prev => prev ? { ...prev, ...patch } : null)
            }}
            onDelete={() => { onDeleteCard(peekCard.rowIndex); setPeekCard(null) }}
            onDuplicate={() => { onDuplicateCard(peekCard.rowIndex) }}
          />
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
