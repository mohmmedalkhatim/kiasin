import type { Sheet } from "../../contexts/sheets/objects"
import type * as exceljs from "exceljs"

export interface CardRow {
  rowIndex: number
  title: string
  status: string
  priority: string
  assignee: string
  dueDate: string
  noteId: string
}

export interface BoardData {
  sheetId: string
  name: string
  statuses: string[]
  colors: Record<string, string>
  cards: CardRow[]
  sheet: Sheet
  table: exceljs.Table
}

export type SortKey = "none" | "priority" | "dueDate" | "assignee" | "title"
