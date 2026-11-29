import { useSelector, useDispatch } from "react-redux"
import { AppDispatch, RootState } from "../../../../contexts/store"
import { IconLayoutKanban, IconX } from "@tabler/icons-react"
import { useEffect, useState, useMemo } from "react"
import { Dialog } from "../../../../components/Dialog"
import { update_card } from "../../../../contexts/dashboard/functions/card/update"
import { Link } from "react-router-dom"
import { Channel, invoke } from "@tauri-apps/api/core"
import type { Sheet } from "../../../../contexts/sheets/objects"
import { isKanbanSheet } from "./isKanbanSheet"
import { KanbanLinkHeader } from "./KanbanLinkHeader"
import { BoardPicker } from "./BoardPicker"

export default function KanbanLinkCard({ id }: { id: string }) {
    const dispatch = useDispatch<AppDispatch>()
    const cards = useSelector((root: RootState) => root.dashboard.active.dashboard.structure.cards)
    const card = cards.find(c => c.id === id)
    const [open, setOpen] = useState(false)
    const [allBoards, setAllBoards] = useState<Sheet[]>([])
    const [linkedBoards, setLinkedBoards] = useState<Sheet[]>([])

    const linkedIds: string[] = card?.store?.list ?? []

    useEffect(() => {
        let cancelled = false
        const channel = new Channel<Sheet[]>((items) => {
            if (!cancelled) {
                const kanbanSheets = items.filter(isKanbanSheet)
                setAllBoards(kanbanSheets)
                setLinkedBoards(kanbanSheets.filter(s => linkedIds.includes(s.id!)))
            }
        })
        invoke("sheets_control", { payload: { command: "list" }, channel }).catch(console.error)
        return () => { cancelled = true }
    }, [open, linkedIds.join(",")])

    const [kanbanSearch, setKanbanSearch] = useState("")

    const availableBoards = allBoards.filter(b => !linkedIds.includes(b.id!))

    const filteredLinkedBoards = useMemo(() => {
        if (!kanbanSearch.trim()) return linkedBoards
        let q = kanbanSearch.toLowerCase()
        return linkedBoards.filter(b => b.name.toLowerCase().includes(q))
    }, [linkedBoards, kanbanSearch])

    const updateList = (newList: string[]) => {
        if (!card) return
        dispatch(update_card({
            index: id,
            card: { ...card, store: { ...card.store, list: newList } },
        }))
    }

    const addBoard = (boardId: string) => updateList([...linkedIds, boardId])
    const removeBoard = (boardId: string) => updateList(linkedIds.filter(i => i !== boardId))

    if (!card) return null

    const configured = linkedIds.length > 0

    if (!configured) {
        return (
            <div className="p-4 flex flex-col items-center justify-center gap-3 h-full">
                <Dialog open={open} onClose={() => setOpen(false)} title="Link Kanban Boards" widthClass="w-80">
                    <BoardPicker boards={availableBoards} onAdd={addBoard} />
                </Dialog>
                <IconLayoutKanban size={24} className="text-support-600" />
                <p className="text-xs text-support-500">No boards linked</p>
                <button
                    className="text-xs text-primary-400 hover:text-primary-300 rounded focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                    onClick={() => setOpen(true)}
                >
                    Link boards
                </button>
            </div>
        )
    }

    return (
        <div className="flex flex-col h-full group/card relative">
            <Dialog open={open} onClose={() => setOpen(false)} title="Link Kanban Boards" widthClass="w-80">
                <div className="flex flex-col gap-3 px-6">
                    {linkedIds.length > 0 && (
                        <div className="flex flex-col gap-1">
                            <span className="text-[10px] text-support-600 uppercase tracking-wide">Linked</span>
                            {linkedIds.map(bid => {
                                const b = allBoards.find(x => x.id === bid) ?? linkedBoards.find(x => x.id === bid)
                                return (
                                    <div key={bid} className="flex items-center justify-between px-2 py-1.5 rounded border border-border-main text-sm">
                                        <span className="truncate">{b?.name ?? `Board #${bid}`}</span>
                                        <button
                                            className="p-2 rounded hover:bg-hover-main text-support-500 hover:text-support-300 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                                            onClick={() => removeBoard(bid)}
                                            aria-label={`Unlink ${b?.name ?? `Board #${bid}`}`}
                                        >
                                            <IconX size={14} />
                                        </button>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                    <BoardPicker boards={availableBoards} onAdd={addBoard} />
                </div>
            </Dialog>
            <KanbanLinkHeader
                onSettings={() => setOpen(true)}
                count={linkedBoards.length}
                search={kanbanSearch}
                onSearch={setKanbanSearch}
            />
            <div className="flex-1 overflow-y-auto p-2 min-h-0 flex flex-col gap-0.5">
                {filteredLinkedBoards.map(b => (
                    <Link
                        key={b.id}
                        to={`/kanban/${b.id}`}
                        viewTransition
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-support-300 hover:bg-hover-subtle transition-colors duration-100"
                    >
                        <IconLayoutKanban size={14} className="text-support-500 shrink-0" />
                        <span className="truncate">{b.name}</span>
                    </Link>
                ))}
                {kanbanSearch.trim() && filteredLinkedBoards.length === 0 && (
                    <p className="text-[11px] text-support-600 text-center py-3">No matches</p>
                )}
            </div>
        </div>
    )
}
