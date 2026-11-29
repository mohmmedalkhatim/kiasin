import { useSelector, useDispatch } from "react-redux"
import { AppDispatch, RootState } from "../../../../contexts/store"
import { IconLayersIntersect, IconX } from "@tabler/icons-react"
import { useEffect, useState } from "react"
import { Dialog } from "../../../../components/Dialog"
import { Dashboard } from "../../../../contexts/dashboard"
import { Channel, invoke } from "@tauri-apps/api/core"
import { update_card } from "../../../../contexts/dashboard/functions/card/update"
import { Link } from "react-router-dom"
import { DashLinkHeader } from "./DashLinkHeader"
import { DashboardPicker } from "./DashboardPicker"

function DashboardsLinkList({ id }: { id: string }) {
    const dispatch = useDispatch<AppDispatch>()
    const cards = useSelector((root: RootState) => root.dashboard.active.dashboard.structure.cards)
    const card = cards.find(c => c.id === id)
    const currentDashboardId = useSelector((root: RootState) => root.dashboard.active.dashboard.id)

    const [settingsOpen, setSettingsOpen] = useState(false)
    const [allDashboards, setAllDashboards] = useState<Dashboard[]>([])
    const [search, setSearch] = useState("")

    const linkedIds: string[] = card?.store?.list ?? []

    useEffect(() => {
        let cancelled = false
        const channel = new Channel<Dashboard[]>((items) => {
            if (!cancelled) setAllDashboards(items)
        })
        invoke("areas_control", { payload: { command: "list" }, channel }).catch(console.error)
        return () => { cancelled = true }
    }, [linkedIds.join(",")])

    const lookup = new Map(allDashboards.map(d => [d.id, d]))

    const linked: Dashboard[] = []
    for (const lid of linkedIds) {
        const d = lookup.get(lid)
        if (d) linked.push(d)
    }

    const available = allDashboards.filter(a => a.id !== currentDashboardId && !linkedIds.includes(a.id))

    const updateList = (next: string[]) => {
        if (!card) return
        dispatch(update_card({
            index: id,
            card: { ...card, store: { ...card.store, list: next } },
        }))
    }

    const add = (did: string) => updateList([...linkedIds, did])
    const remove = (did: string) => updateList(linkedIds.filter(i => i !== did))

    if (!card) return null

    if (linkedIds.length === 0) {
        return (
            <div className="p-4 flex flex-col items-center justify-center gap-3 h-full">
                <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Link Dashboards" widthClass="w-80">
                    <DashboardPicker dashboards={available} onAdd={add} />
                </Dialog>
                <IconLayersIntersect size={24} className="text-support-600" />
                <p className="text-xs text-support-500">No dashboards linked</p>
                <button
                    className="text-xs text-primary-400 hover:text-primary-300 rounded cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                    onClick={() => setSettingsOpen(true)}
                >
                    Link dashboards
                </button>
            </div>
        )
    }

    const q = search.trim().toLowerCase()
    const displayed = q ? linked.filter(d => d.name.toLowerCase().includes(q)) : linked

    const singleRow = card.size.rows === 1
    const capacity = card.size.columns * card.size.rows
    const hasOverflow = !q && displayed.length > capacity
    const visible = hasOverflow ? displayed.slice(0, capacity - 1) : displayed
    const overflow = hasOverflow ? displayed.slice(capacity - 1) : []

    const [overflowOpen, setOverflowOpen] = useState(false)

    return (
        <div className="flex flex-col h-full group/card relative">
            <Dialog open={overflowOpen} onClose={() => setOverflowOpen(false)} title={`+${overflow.length} more`} widthClass="w-80">
                <div className="flex flex-col gap-1 px-6">
                    {overflow.map(d => (
                        <div key={d.id} className="flex items-center justify-between px-2 py-1.5 rounded text-sm hover:bg-hover-main transition-colors duration-100">
                            <Link to={`/dashboard/${d.id}`} viewTransition className="truncate flex-1" onClick={() => setOverflowOpen(false)}>
                                {d.name}
                            </Link>
                            <button
                                className="p-2 rounded text-support-600 hover:text-support-300 hover:bg-hover-main shrink-0 ml-2 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                                onClick={() => remove(d.id)}
                            >
                                <IconX size={12} />
                            </button>
                        </div>
                    ))}
                </div>
            </Dialog>

            <Dialog open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Link Dashboards" widthClass="w-80">
                <div className="flex flex-col gap-3 px-6">
                    {linked.length > 0 && (
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] text-support-600 uppercase tracking-wide">Linked</span>
                            {linked.map(d => (
                                <div key={d.id} className="flex items-center justify-between px-2 py-1.5 rounded border border-border-main text-sm">
                                    <span className="truncate">{d.name}</span>
                                    <button
                                        className="p-2 rounded hover:bg-hover-main text-support-500 hover:text-support-300 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                                        onClick={() => remove(d.id)}
                                    >
                                        <IconX size={14} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <DashboardPicker dashboards={available} onAdd={add} />
                </div>
            </Dialog>

            <DashLinkHeader
                onSettings={() => setSettingsOpen(true)}
                count={linked.length}
                search={search}
                onSearch={setSearch}
                singleRow={singleRow}
                label={card.type}
            />

            <div className="flex-1 overflow-hidden p-3 min-h-0">
                <div
                    className="h-full grid gap-2"
                    style={{ gridTemplateColumns: "repeat(auto-fill,minmax(8rem,1fr))", gridTemplateRows: "repeat(auto-fill,minmax(8rem,1fr))" }}
                >
                    {visible.map(d => (
                        <div key={d.id} className="group/tile flex flex-col justify-end rounded-sm border border-border-main text-xs hover:bg-hover-subtle transition-colors duration-100">
                            <Link to={`/dashboard/${d.id}`} viewTransition className="flex-1" />
                            <div className="border-t border-border-main p-2 flex items-center justify-between gap-1">
                                <Link to={`/dashboard/${d.id}`} viewTransition className="truncate">{d.name}</Link>
                                <button
                                    className="p-2 rounded text-support-600 opacity-0 group-hover/tile:opacity-100 focus-visible:opacity-100 transition-opacity duration-150 hover:text-support-300 hover:bg-hover-main shrink-0 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                                    onClick={() => remove(d.id)}
                                >
                                    <IconX size={12} />
                                </button>
                            </div>
                        </div>
                    ))}
                    {hasOverflow && (
                        <button
                            className="w-full h-full flex items-center justify-center rounded-sm border border-border-main text-xs text-support-400 hover:bg-hover-subtle transition-colors duration-100"
                            onClick={() => setOverflowOpen(true)}
                        >
                            +{overflow.length} more
                        </button>
                    )}
                    {q && displayed.length === 0 && (
                        <div className="col-span-full flex items-center justify-center py-4">
                            <p className="text-[11px] text-support-600">No matches</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}

export default DashboardsLinkList
