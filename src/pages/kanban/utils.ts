import type { Sheet, SheetDTO } from "../../contexts/sheets/objects"
import type { AppDispatch } from "../../contexts/store"
import { update_sheet } from "../../contexts/sheets/functions/update"
import { Channel, invoke } from "@tauri-apps/api/core"
import * as exceljs from "exceljs"
import { Buffer } from "buffer"
import type { CardRow, SortKey } from "./types"
import { DEFAULT_STATUSES, DEFAULT_STATUS_COLORS, SCHEMA_COLS, PRIORITY_ORDER } from "./constants"

export function colLetterToIndex(letters: string): number {
  let n = 0
  for (const ch of letters.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n
}

export async function fetchSheets(): Promise<Sheet[]> {
  return new Promise((resolve) => {
    let channel = new Channel<Sheet[]>((res) => resolve(res))
    invoke("sheets_control", { payload: { command: "list" }, channel }).catch(() => resolve([]))
  })
}

export async function fetchSheet(id: string): Promise<Sheet | null> {
  return new Promise((resolve) => {
    let channel = new Channel<Sheet[]>((res) => resolve(res[0] ?? null))
    invoke("sheets_control", { payload: { command: "retrieve", id }, channel }).catch(() => resolve(null))
  })
}

export async function readTable(sheet: Sheet): Promise<exceljs.Table | null> {
  if (!sheet.file || !sheet.name) return null
  try {
    let workbook = new exceljs.Workbook()
    // @ts-ignore
    let ws = (await workbook.xlsx.load(sheet.file)).worksheets[0]
    let obj = ws.getTable(sheet.name)
    // @ts-ignore
    let tableDef = obj.table as exceljs.Table
    let numCols = tableDef.columns.length
    let refMatch = (tableDef.ref ?? "A1").match(/([A-Z]+)(\d+)/i)
    let startCol = refMatch ? colLetterToIndex(refMatch[1]) : 1
    let headerRow = refMatch ? parseInt(refMatch[2]) : 1
    let dataStartRow = headerRow + 1
    let rows: any[][] = []
    ws.eachRow((row, rowNumber) => {
      if (rowNumber < dataStartRow) return
      let cells: any[] = []
      for (let i = 0; i < numCols; i++) cells.push(row.getCell(startCol + i).value)
      rows.push(cells)
    })
    return { name: tableDef.name, ref: tableDef.ref ?? "A1", columns: tableDef.columns.map(c => ({ name: c.name, filterButton: c.filterButton })), rows } as exceljs.Table
  } catch { return null }
}

export async function writeTable(sheet: Sheet, table: exceljs.Table, dispatch: AppDispatch) {
  let wb = new exceljs.Workbook()
  let ws = wb.addWorksheet()
  ws.addTable({ name: table.name, ref: table.ref ?? "A1", columns: table.columns.map(c => ({ name: c.name, filterButton: c.filterButton })), rows: (table.rows ?? []).map(r => [...r]) })
  let buffer = await wb.xlsx.writeBuffer()
  await dispatch(update_sheet({ ...sheet, file: Buffer.from(buffer).toString("base64") } as SheetDTO))
}

export function isKanbanSheet(sheet: Sheet): boolean {
  try { return JSON.parse(sheet.description)?.kanban === true } catch { return false }
}

export function getStatuses(sheet: Sheet): string[] {
  try { return JSON.parse(sheet.description)?.statuses ?? DEFAULT_STATUSES } catch { return DEFAULT_STATUSES }
}

export function getColors(sheet: Sheet): Record<string, string> {
  try { return JSON.parse(sheet.description)?.colors ?? {} } catch { return {} }
}

export function resolveColor(colors: Record<string, string>, status: string): string {
  return colors[status] ?? DEFAULT_STATUS_COLORS[status] ?? "bg-support-500"
}

export function kanbanDescription(statuses: string[], colors?: Record<string, string>) {
  return JSON.stringify({ kanban: true, statuses, columns: SCHEMA_COLS, ...(colors && Object.keys(colors).length > 0 ? { colors } : {}) })
}

export function tableToCards(table: exceljs.Table): CardRow[] {
  let colMap: Record<string, number> = {}
  table.columns.forEach((c, i) => { colMap[c.name] = i })
  return (table.rows ?? []).map((row, i) => ({
    rowIndex: i,
    title: String(row[colMap["Title"]] ?? ""),
    status: String(row[colMap["Status"]] ?? ""),
    priority: String(row[colMap["Priority"]] ?? ""),
    assignee: String(row[colMap["Assignee"]] ?? ""),
    dueDate: String(row[colMap["Due Date"]] ?? ""),
    noteId: String(row[colMap["Note ID"] ?? -1] ?? ""),
  })).filter(c => c.title.trim())
}

export function deriveStatuses(cards: CardRow[], storedStatuses: string[]): string[] {
  let seen = new Set<string>(storedStatuses)
  let result = [...storedStatuses]
  for (let card of cards) {
    let s = card.status.trim()
    if (s && !seen.has(s)) {
      seen.add(s)
      result.push(s)
    }
  }
  return result.length > 0 ? result : DEFAULT_STATUSES
}

export function cardsToRows(cards: CardRow[]): any[][] {
  return cards.map(c => [c.title, c.status, c.priority, c.assignee, c.dueDate, c.noteId])
}

export function cardId(card: CardRow) { return `card-${card.rowIndex}` }

export function findContainer(id: string, grouped: Record<string, CardRow[]>, statuses: string[]): string | null {
  if (statuses.includes(id)) return id
  for (let s of statuses) if (grouped[s]?.some(c => cardId(c) === id)) return s
  return null
}

export function sortCards(cards: CardRow[], sortBy: SortKey): CardRow[] {
  if (sortBy === "none") return cards
  let sorted = [...cards]
  sorted.sort((a, b) => {
    if (sortBy === "priority") return (PRIORITY_ORDER[a.priority] ?? 4) - (PRIORITY_ORDER[b.priority] ?? 4)
    if (sortBy === "dueDate") return (a.dueDate || "9999").localeCompare(b.dueDate || "9999")
    if (sortBy === "assignee") return (a.assignee || "zzz").localeCompare(b.assignee || "zzz")
    if (sortBy === "title") return a.title.localeCompare(b.title)
    return 0
  })
  return sorted
}
