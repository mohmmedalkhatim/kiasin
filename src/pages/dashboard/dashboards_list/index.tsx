import { Channel, invoke } from "@tauri-apps/api/core"
import { useMemo, useState } from "react"
import { useAsync } from "react-use"
import { Dashboard } from "../../../contexts/dashboard"
import DashboardLink from "./dashboard_link"
import "./index.css"
import { AppDispatch } from "../../../contexts/store"
import { useDispatch } from "react-redux"
import { list as List } from "../../../contexts/dashboard/functions/list"
import { IconSearch } from "@tabler/icons-react"


function DashboardsList({ list, reload }: { list?: number[], reload: boolean }) {
  const [dashboards, setDashboards] = useState<Dashboard[]>([])
  const dispatch = useDispatch<AppDispatch>()
  const [refresh, setRefresh] = useState(false)
  const [search, setSearch] = useState("")

  useAsync(async () => {
    try {
      if (list) {
        let channel = new Channel<Dashboard[]>((item) => {
          setDashboards(item)
        })
        await invoke("areas_control", { payload: { command: "find_by_ids", ids: list }, channel })
      } else {
        dispatch(List(setDashboards))
      }
    } catch (err) {
      console.error(err)
    }
  }, [reload, refresh])

  const filtered = useMemo(() => {
    if (!search.trim()) return dashboards
    const q = search.toLowerCase()
    return dashboards.filter(d => d.name.toLowerCase().includes(q))
  }, [dashboards, search])

  return (
    <div className="p-4 pt-[112px]">
      {dashboards.length > 3 && (
        <div className="relative mb-4 max-w-xs">
          <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search dashboards..."
            className="h-8 w-full pl-8 pr-3 text-xs rounded-lg border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50 transition-colors"
          />
        </div>
      )}
      <div className="dashboard_list">
        {filtered.map(d => <DashboardLink Refresh={setRefresh} key={d.id} dashboard={d} />)}
      </div>
      {filtered.length === 0 && dashboards.length > 0 && (
        <p className="text-xs text-support-500 text-center py-8">No matching dashboards</p>
      )}
    </div>
  )
}
export default DashboardsList
