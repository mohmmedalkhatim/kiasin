import { useState, useEffect } from "react"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { Sheet } from "../../../contexts/sheets/objects"
import { Dialog } from "../../../components/Dialog"
import { parseSheetColumns } from "../utils"
import { IconTable } from "@tabler/icons-react"

export function GenerateFromSheetDialog({
  open,
  onClose,
  onSelect,
}: {
  open: boolean
  onClose: () => void
  onSelect: (sheet: Sheet) => void
}) {
  let [sheets, setSheets] = useState<Sheet[]>([])
  let [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setLoading(true)
    let channel = new Channel<Sheet[]>((res) => {
      setSheets(res)
      setLoading(false)
    })
    invoke("sheets_control", { payload: { command: "list" }, channel }).catch(() => setLoading(false))
  }, [open])

  return (
    <Dialog open={open} onClose={onClose} title="Generate from sheet" widthClass="w-96">
      <div className="px-6 pb-2">
        <p className="text-xs text-support-500 mb-4">
          Pick a sheet to auto-generate a form from its columns.
        </p>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <span className="text-sm text-support-400">Loading sheets...</span>
          </div>
        ) : sheets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2">
            <IconTable size={24} className="text-support-600" />
            <p className="text-sm text-support-500">No sheets found</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1 max-h-72 overflow-y-auto">
            {sheets.map(sheet => (
              <button
                key={sheet.id}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-left hover:bg-hover-subtle transition-colors cursor-pointer group"
                onClick={() => onSelect(sheet)}
              >
                <IconTable size={16} className="text-support-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium block truncate">{sheet.name}</span>
                  <span className="text-[11px] text-support-500">
                    {parseSheetColumns(sheet).length} column{parseSheetColumns(sheet).length !== 1 ? "s" : ""}
                  </span>
                </div>
                <span className="text-xs text-support-600 opacity-0 group-hover:opacity-100 transition-opacity">
                  Generate
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  )
}
