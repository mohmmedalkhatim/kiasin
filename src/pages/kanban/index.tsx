import { useState, useCallback, useEffect, useMemo } from "react"
import { useDispatch } from "react-redux"
import { useParams, useNavigate } from "react-router-dom"
import type { AppDispatch } from "../../contexts/store"
import { create_sheet } from "../../contexts/sheets/functions/create"
import { Channel, invoke } from "@tauri-apps/api/core"
import Header from "../../components/header"
import Button from "../../components/Button"
import Input from "../../components/input"
import { Dialog } from "../../components/Dialog"
import * as exceljs from "exceljs"
import { Buffer } from "buffer"
import * as motion from "motion/react-client"
import {
  IconPlus,
  IconTrash,
  IconCheck,
  IconLayoutKanban,
  IconFilter,
  IconX,
  IconSearch,
} from "@tabler/icons-react"
import type { BoardData, CardRow } from "./types"
import {
  EASE,
  SCHEMA_COLS,
  DEFAULT_STATUSES,
  DEFAULT_STATUS_COLORS,
} from "./constants"
import {
  fetchSheets,
  fetchSheet,
  readTable,
  writeTable,
  isKanbanSheet,
  getStatuses,
  getColors,
  kanbanDescription,
  tableToCards,
  deriveStatuses,
  cardsToRows,
} from "./utils"
import BoardView from "./components/BoardView"

export default function KanbanPage() {
  let dispatch = useDispatch<AppDispatch>()
  let navigate = useNavigate()
  let { id: routeBoardId } = useParams<{ id: string }>()
  let [boards, setBoards] = useState<{ sheetId: string; name: string; statuses: string[]; colors: Record<string, string>; cardCount: number }[]>([])
  let [activeBoard, setActiveBoard] = useState<BoardData | null>(null)
  let [createOpen, setCreateOpen] = useState(false)
  let [boardName, setBoardName] = useState("")
  let [loading, setLoading] = useState(true)
  let [searchBoards, setSearchBoards] = useState("")
  let [statusFilter, setStatusFilter] = useState<string | null>(null)

  let loadList = useCallback(async () => {
    setLoading(true)
    let sheets = await fetchSheets()
    let list = sheets.filter(isKanbanSheet).map(s => ({ sheetId: s.id!, name: s.name, statuses: getStatuses(s), colors: getColors(s), cardCount: 0 }))
    setBoards(list)
    setLoading(false)
    return list
  }, [])

  useEffect(() => {
    loadList().then(list => {
      if (routeBoardId && !activeBoard) {
        if (list.some(b => b.sheetId === routeBoardId)) openBoard(routeBoardId)
      }
    })
  }, [routeBoardId])

  let openBoard = useCallback(async (sheetId: string) => {
    let sheet = await fetchSheet(sheetId)
    if (!sheet) return
    let table = await readTable(sheet)
    if (!table) return
    let cards = tableToCards(table)
    let statuses = deriveStatuses(cards, getStatuses(sheet))
    let colors = getColors(sheet)
    setActiveBoard({ sheetId, name: sheet.name, statuses, colors, cards, sheet, table })
  }, [])

  let createBoard = async () => {
    if (!boardName.trim()) return
    let name = boardName.trim()
    let wb = new exceljs.Workbook()
    let ws = wb.addWorksheet()
    ws.addTable({ name, ref: "A1", columns: SCHEMA_COLS.map(c => ({ name: c.name, filterButton: true })), rows: [], totalsRow: false })
    let buffer = await wb.xlsx.writeBuffer()
    await dispatch(create_sheet({ name, description: kanbanDescription(DEFAULT_STATUSES), file: Buffer.from(buffer).toString("base64"), rows_info: SCHEMA_COLS.map((c, i) => ({ id: i, name: c.name, type: c.type })) }))
    setBoardName("")
    setCreateOpen(false)
    await loadList()
  }

  let deleteBoard = async (sheetId: string) => {
    try { let channel = new Channel(); await invoke("sheets_control", { payload: { command: "delete", id: sheetId }, channel }) } catch {}
    if (activeBoard?.sheetId === sheetId) setActiveBoard(null)
    setBoards(prev => prev.filter(b => b.sheetId !== sheetId))
  }

  let persistBoard = useCallback(async (board: BoardData) => {
    await writeTable(board.sheet, { ...board.table, rows: cardsToRows(board.cards) } as exceljs.Table, dispatch)
  }, [dispatch])

  let updateCards = useCallback((updater: (cards: CardRow[]) => CardRow[]) => {
    setActiveBoard(prev => {
      if (!prev) return prev
      let next = { ...prev, cards: updater(prev.cards) }
      persistBoard(next)
      return next
    })
  }, [persistBoard])

  let addCard = useCallback((status: string, title: string) => {
    updateCards(cards => [...cards, { rowIndex: cards.length, title, status, priority: "", assignee: "", dueDate: "", noteId: "" }])
  }, [updateCards])

  let updateCard = useCallback((rowIndex: number, patch: Partial<CardRow>) => {
    updateCards(cards => cards.map(c => c.rowIndex === rowIndex ? { ...c, ...patch } : c))
  }, [updateCards])

  let deleteCard = useCallback((rowIndex: number) => {
    updateCards(cards => cards.filter(c => c.rowIndex !== rowIndex).map((c, i) => ({ ...c, rowIndex: i })))
  }, [updateCards])

  let duplicateCard = useCallback((rowIndex: number) => {
    updateCards(cards => {
      let src = cards.find(c => c.rowIndex === rowIndex)
      if (!src) return cards
      return [...cards, { ...src, rowIndex: cards.length, title: src.title + " (copy)" }]
    })
  }, [updateCards])

  let moveCard = useCallback((rowIndex: number, newStatus: string) => {
    updateCards(cards => cards.map(c => c.rowIndex === rowIndex ? { ...c, status: newStatus } : c))
  }, [updateCards])

  let addColumn = useCallback(async (colName: string) => {
    if (!activeBoard) return
    let newStatuses = [...activeBoard.statuses, colName]
    let newDesc = kanbanDescription(newStatuses, activeBoard.colors)
    let updatedSheet = { ...activeBoard.sheet, description: newDesc }
    let updatedTable = { ...activeBoard.table, rows: cardsToRows(activeBoard.cards) }
    await writeTable(updatedSheet, updatedTable as exceljs.Table, dispatch)
    setActiveBoard(prev => prev ? { ...prev, statuses: newStatuses, sheet: updatedSheet } : prev)
  }, [activeBoard, dispatch])

  let renameColumn = useCallback(async (oldName: string, newName: string) => {
    if (!activeBoard || !newName.trim() || oldName === newName) return
    let name = newName.trim()
    if (activeBoard.statuses.includes(name)) return
    let newStatuses = activeBoard.statuses.map(s => s === oldName ? name : s)
    let newCards = activeBoard.cards.map(c => c.status === oldName ? { ...c, status: name } : c)
    let newColors = { ...activeBoard.colors }
    if (newColors[oldName]) { newColors[name] = newColors[oldName]; delete newColors[oldName] }
    let newDesc = kanbanDescription(newStatuses, newColors)
    let updatedSheet = { ...activeBoard.sheet, description: newDesc }
    let updatedTable = { ...activeBoard.table, rows: cardsToRows(newCards) }
    await writeTable(updatedSheet, updatedTable as exceljs.Table, dispatch)
    setActiveBoard(prev => prev ? { ...prev, statuses: newStatuses, colors: newColors, cards: newCards, sheet: updatedSheet } : prev)
  }, [activeBoard, dispatch])

  let deleteColumn = useCallback(async (colName: string) => {
    if (!activeBoard || activeBoard.statuses.length <= 1) return
    let fallback = activeBoard.statuses.find(s => s !== colName) ?? activeBoard.statuses[0]
    let newStatuses = activeBoard.statuses.filter(s => s !== colName)
    let newCards = activeBoard.cards.map(c => c.status === colName ? { ...c, status: fallback } : c)
    let newColors = { ...activeBoard.colors }
    delete newColors[colName]
    let newDesc = kanbanDescription(newStatuses, newColors)
    let updatedSheet = { ...activeBoard.sheet, description: newDesc }
    let updatedTable = { ...activeBoard.table, rows: cardsToRows(newCards) }
    await writeTable(updatedSheet, updatedTable as exceljs.Table, dispatch)
    setActiveBoard(prev => prev ? { ...prev, statuses: newStatuses, colors: newColors, cards: newCards, sheet: updatedSheet } : prev)
  }, [activeBoard, dispatch])

  let updateColumnColor = useCallback(async (status: string, color: string) => {
    if (!activeBoard) return
    let newColors = { ...activeBoard.colors, [status]: color }
    let newDesc = kanbanDescription(activeBoard.statuses, newColors)
    let updatedSheet = { ...activeBoard.sheet, description: newDesc }
    let updatedTable = { ...activeBoard.table, rows: cardsToRows(activeBoard.cards) }
    await writeTable(updatedSheet, updatedTable as exceljs.Table, dispatch)
    setActiveBoard(prev => prev ? { ...prev, colors: newColors, sheet: updatedSheet } : prev)
  }, [activeBoard, dispatch])

  let allStatuses = useMemo(() => {
    let set = new Set<string>()
    boards.forEach(b => b.statuses.forEach(s => set.add(s)))
    return Array.from(set).sort()
  }, [boards])

  let filteredBoards = useMemo(() => {
    let result = boards
    if (searchBoards.trim()) {
      let q = searchBoards.toLowerCase()
      result = result.filter(b => b.name.toLowerCase().includes(q))
    }
    if (statusFilter) {
      result = result.filter(b => b.statuses.includes(statusFilter!))
    }
    return result
  }, [boards, searchBoards, statusFilter])

  let isFiltering = searchBoards.trim() || statusFilter

  if (activeBoard) {
    return (
      <BoardView
        board={activeBoard}
        onBack={() => { setActiveBoard(null); navigate("/kanban"); loadList() }}
        onAddCard={addCard}
        onAddColumn={addColumn}
        onUpdateCard={updateCard}
        onDeleteCard={deleteCard}
        onDuplicateCard={duplicateCard}
        onMoveCard={moveCard}
        onDeleteColumn={deleteColumn}
        onChangeColumnColor={updateColumnColor}
        onRenameColumn={renameColumn}
      />
    )
  }

  return (
    <div>
      <Header>
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-medium">Kanban</h1>
          {boards.length > 0 && (
            <span className="text-[11px] text-support-500">{boards.length}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {boards.length > 0 && (
            <div className="relative">
              <IconSearch size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
              <input
                value={searchBoards}
                onChange={e => setSearchBoards(e.target.value)}
                placeholder="Search boards"
                className="h-8 w-36 pl-7 pr-2 text-xs rounded-md border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 focus:w-48 transition-all duration-200"
              />
            </div>
          )}
          <Button size="sm" icon={<IconPlus size={16} />} onClick={() => setCreateOpen(true)}>New board</Button>
        </div>
      </Header>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} title="New Board" widthClass="w-80">
        <div className="flex flex-col gap-3 px-6">
          <Input label="Board name" value={boardName} onChange={(e) => setBoardName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) createBoard() }} />
          <Button className="w-full" icon={<IconCheck size={18} />} onClick={createBoard} disabled={!boardName.trim()}>Create</Button>
        </div>
      </Dialog>

      <div className="px-8 pt-[112px] pb-12 max-w-[1400px]">
        {loading ? (
          <div className="flex items-center justify-center py-32"><span className="text-sm text-support-400">Loading...</span></div>
        ) : boards.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-32 gap-4">
            <div className="p-4 rounded-lg bg-hover-subtle border border-border-main"><IconLayoutKanban size={28} className="text-support-500" /></div>
            <div className="text-center">
              <p className="text-sm text-support-300">No boards yet</p>
              <p className="text-xs text-support-500 mt-1">Create a board to start organizing tasks</p>
            </div>
            <Button size="sm" icon={<IconPlus size={16} />} onClick={() => setCreateOpen(true)}>Create board</Button>
          </div>
        ) : (
          <>
            {allStatuses.length > 1 && (
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[11px] font-semibold text-support-500 uppercase tracking-wider mr-1">
                  <IconFilter size={12} className="inline -mt-0.5" /> Filter
                </span>
                <div className="flex items-center gap-0.5 bg-hover-subtle/50 rounded-lg p-0.5">
                  <button
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer ${
                      !statusFilter
                        ? "bg-dark-900 text-support-100 shadow-sm"
                        : "text-support-500 hover:text-support-300"
                    }`}
                    onClick={() => setStatusFilter(null)}
                  >
                    All
                  </button>
                  {allStatuses.map(s => (
                    <button
                      key={s}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-150 cursor-pointer flex items-center gap-1.5 ${
                        statusFilter === s
                          ? "bg-dark-900 text-support-100 shadow-sm"
                          : "text-support-500 hover:text-support-300"
                      }`}
                      onClick={() => setStatusFilter(statusFilter === s ? null : s)}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${DEFAULT_STATUS_COLORS[s] ?? "bg-support-500"}`} />
                      {s}
                    </button>
                  ))}
                </div>
                {isFiltering && (
                  <button
                    className="text-[11px] text-support-500 hover:text-support-300 cursor-pointer ml-1 flex items-center gap-1"
                    onClick={() => { setSearchBoards(""); setStatusFilter(null) }}
                  >
                    <IconX size={11} />
                    Clear
                  </button>
                )}
              </div>
            )}

            {filteredBoards.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <IconSearch size={24} className="text-support-600" />
                <p className="text-sm text-support-400">No boards match filters</p>
                <button
                  className="text-xs text-primary-400 hover:text-primary-300 cursor-pointer"
                  onClick={() => { setSearchBoards(""); setStatusFilter(null) }}
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(18rem,1fr))] gap-4">
                {filteredBoards.map((board, i) => (
                  <motion.div key={board.sheetId} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, delay: i * 0.05, ease: EASE }}
                    className="group border border-border-main rounded-lg p-5 flex flex-col gap-3 hover:border-border-strong hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/15 transition-all duration-200 cursor-pointer"
                    onClick={() => openBoard(board.sheetId)}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary-600/10 flex items-center justify-center shrink-0"><IconLayoutKanban size={16} className="text-primary-400" /></div>
                        <span className="text-sm font-semibold text-support-100 truncate">{board.name}</span>
                      </div>
                      <button className="p-1.5 rounded-md text-support-500 hover:text-danger-400 hover:bg-danger-900/20 transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                        onClick={(e) => { e.stopPropagation(); deleteBoard(board.sheetId) }} aria-label={`Delete ${board.name}`}><IconTrash size={14} /></button>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {board.statuses.map(s => (
                        <span key={s} className="inline-flex items-center gap-1 text-[10px] text-support-500 px-1.5 py-0.5 rounded-md bg-hover-subtle border border-border-main/50">
                          <span className={`w-1.5 h-1.5 rounded-full ${board.colors[s] ?? DEFAULT_STATUS_COLORS[s] ?? "bg-support-500"}`} />
                          {s}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
