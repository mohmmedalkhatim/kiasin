import { useState } from "react"
import { IconSearch, IconSettings } from "@tabler/icons-react"

export function DashLinkHeader({ onSettings, count, search, onSearch, singleRow, label }: {
    onSettings: () => void; count: number; search: string; onSearch: (v: string) => void; singleRow: boolean; label: string
}) {
    const [showSearch, setShowSearch] = useState(false)

    return (
        <div className={`flex items-center justify-between px-3 py-2 border-b border-border-main bg-dark-900 z-10 gap-1 ${singleRow ? "absolute top-0 left-0 right-0" : ""}`}>
            {showSearch ? (
                <div className="flex-1 relative">
                    <IconSearch size={11} className="absolute left-2 top-1/2 -translate-y-1/2 text-support-600 pointer-events-none" />
                    <input
                        autoFocus
                        value={search}
                        onChange={e => onSearch(e.target.value)}
                        onBlur={() => { if (!search.trim()) setShowSearch(false) }}
                        onKeyDown={e => { if (e.key === "Escape") { onSearch(""); setShowSearch(false) } }}
                        placeholder="Filter dashboards..."
                        className="w-full h-6 pl-6 pr-2 text-[11px] rounded border border-border-main bg-transparent text-support-200 placeholder:text-support-500 focus:outline-none focus:border-primary-600/50"
                    />
                </div>
            ) : (
                <span className="text-xs font-medium text-support-400 truncate">{label}</span>
            )}
            <div className="flex items-center gap-0.5 shrink-0">
                {count > 3 && !showSearch && (
                    <button
                        className="p-1 rounded text-support-600 hover:text-support-300 hover:bg-hover-main transition-colors cursor-pointer"
                        onClick={() => setShowSearch(true)}
                        aria-label="Search dashboards"
                    >
                        <IconSearch size={13} />
                    </button>
                )}
                <button
                    className="p-1 rounded text-support-600 hover:text-support-300 hover:bg-hover-main cursor-pointer transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:outline-none"
                    onClick={onSettings}
                    aria-label="Manage linked dashboards"
                >
                    <IconSettings size={14} />
                </button>
            </div>
        </div>
    )
}
