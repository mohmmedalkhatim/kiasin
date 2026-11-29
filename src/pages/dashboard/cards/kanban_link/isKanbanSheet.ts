import type { Sheet } from "../../../../contexts/sheets/objects"

export function isKanbanSheet(sheet: Sheet): boolean {
    try { return JSON.parse(sheet.description)?.kanban === true } catch { return false }
}
