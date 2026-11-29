import { IconPlus } from "@tabler/icons-react"
import type { Dashboard } from "../../../../contexts/dashboard"

export function DashboardPicker({ dashboards, onAdd }: { dashboards: Dashboard[]; onAdd: (id: string) => void }) {
    if (dashboards.length === 0) {
        return <p className="text-xs text-support-500 px-2">No more dashboards available to link.</p>
    }
    return (
        <div className="flex flex-col gap-1">
            <span className="text-[10px] text-support-600 uppercase tracking-wide">Available</span>
            {dashboards.map(a => (
                <button
                    key={a.id}
                    className="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-left hover:bg-hover-main transition-colors duration-100"
                    onClick={() => onAdd(a.id)}
                >
                    <IconPlus size={14} className="text-support-500 shrink-0" />
                    <span className="truncate">{a.name}</span>
                </button>
            ))}
        </div>
    )
}
