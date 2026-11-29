import { IconPlus } from "@tabler/icons-react"
import type { Sheet } from "../../../../contexts/sheets/objects"

export function BoardPicker({ boards, onAdd }: { boards: Sheet[]; onAdd: (id: string) => void }) {
    if (boards.length === 0) {
        return <p className="text-xs text-support-500 px-2">No more boards available to link.</p>
    }
    return (
        <div className="flex flex-col gap-1">
            <span className="text-[10px] text-support-600 uppercase tracking-wide">Available</span>
            {boards.map(b => (
                <button
                    key={b.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-left hover:bg-hover-main transition-colors duration-100"
                    onClick={() => onAdd(b.id!)}
                >
                    <IconPlus size={14} className="text-support-500 shrink-0" />
                    <span className="truncate">{b.name}</span>
                </button>
            ))}
        </div>
    )
}
