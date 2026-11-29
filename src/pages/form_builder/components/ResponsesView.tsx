import { useState, useEffect } from "react"
import type { FormField, FormResponse } from "../types"
import { loadResponses, saveResponses, formatResponseValue } from "../utils"
import Button from "../../../components/Button"
import { IconTrash, IconTable, IconTableExport, IconSearch } from "@tabler/icons-react"

export function ResponsesView({ formId, fields }: { formId: string; fields: FormField[] }) {
  let [responses, setResponses] = useState<FormResponse[]>([])
  let [loading, setLoading] = useState(true)
  let [search, setSearch] = useState("")
  let [clearConfirm, setClearConfirm] = useState(false)

  useEffect(() => {
    (async () => {
      setLoading(true)
      setResponses(await loadResponses(formId))
      setLoading(false)
    })()
  }, [formId])

  let deleteResponse = async (id: string) => {
    let updated = responses.filter(r => r.id !== id)
    setResponses(updated)
    await saveResponses(formId, updated)
  }

  let clearAll = async () => {
    setResponses([])
    await saveResponses(formId, [])
    setClearConfirm(false)
  }

  let filtered = responses
  if (search.trim()) {
    let q = search.toLowerCase()
    filtered = responses.filter(r =>
      fields.some(f => String(r.data[f.id] ?? "").toLowerCase().includes(q))
    )
  }

  let exportCSV = () => {
    let headers = [...fields.map(f => f.label || f.type), "Submitted"]
    let rows = filtered.map(r => [
      ...fields.map(f => {
        let val = r.data[f.id]
        if (val === undefined || val === null) return ""
        if (Array.isArray(val)) return val.join("; ")
        return String(val)
      }),
      new Date(r.submittedAt).toLocaleString(),
    ])
    let csv = [headers, ...rows].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n")
    let blob = new Blob([csv], { type: "text/csv" })
    let url = URL.createObjectURL(blob)
    let a = document.createElement("a")
    a.href = url
    a.download = `responses-${formId}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <span className="text-sm text-support-400">Loading responses...</span>
      </div>
    )
  }

  if (responses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <div className="p-4 rounded-lg bg-hover-subtle border border-border-main">
          <IconTable size={28} className="text-support-500" />
        </div>
        <div className="text-center">
          <p className="text-sm text-support-300">No responses yet</p>
          <p className="text-xs text-support-500 mt-1">Responses will appear here when the form is submitted</p>
        </div>
      </div>
    )
  }

  return (
    <div className="py-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-semibold text-support-500 uppercase tracking-wider">
            {filtered.length === responses.length
              ? `${responses.length} response${responses.length !== 1 ? "s" : ""}`
              : `${filtered.length} of ${responses.length} responses`
            }
          </span>
          <div className="relative">
            <IconSearch size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search responses"
              className="h-7 w-36 pl-7 pr-2 text-xs rounded-md border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 focus:w-52 transition-all duration-200"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outlined" size="xs" onClick={exportCSV} icon={<IconTableExport size={14} />}>
            Export CSV
          </Button>
          <Button
            variant="danger"
            size="xs"
            onClick={() => {
              if (clearConfirm) clearAll()
              else { setClearConfirm(true); setTimeout(() => setClearConfirm(false), 2000) }
            }}
            icon={<IconTrash size={14} />}
          >
            {clearConfirm ? "Confirm clear?" : "Clear all"}
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border-main overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border-main bg-hover-subtle/50">
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-support-500 uppercase tracking-wider whitespace-nowrap w-8">
                #
              </th>
              {fields.map(f => (
                <th key={f.id} className="px-3 py-2.5 text-left text-[11px] font-semibold text-support-400 uppercase tracking-wider whitespace-nowrap">
                  {f.label || f.type}
                </th>
              ))}
              <th className="px-3 py-2.5 text-left text-[11px] font-semibold text-support-400 uppercase tracking-wider whitespace-nowrap">
                Submitted
              </th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border-main/50">
            {filtered.map((r, i) => (
              <tr key={r.id} className="group hover:bg-hover-subtle/30 transition-colors">
                <td className="px-3 py-2.5 text-[11px] text-support-600 tabular-nums">{i + 1}</td>
                {fields.map(f => (
                  <td key={f.id} className="px-3 py-2.5 text-support-200 whitespace-nowrap max-w-[12rem] truncate">
                    {formatResponseValue(r.data[f.id], f.type)}
                  </td>
                ))}
                <td className="px-3 py-2.5 text-[11px] text-support-500 whitespace-nowrap">
                  {new Date(r.submittedAt).toLocaleString()}
                </td>
                <td className="px-2">
                  <button
                    className="p-1 rounded-md text-support-600 hover:text-danger-400 hover:bg-danger-900/20 transition-colors cursor-pointer opacity-0 group-hover:opacity-100"
                    onClick={() => deleteResponse(r.id)}
                    aria-label="Delete response"
                  >
                    <IconTrash size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
