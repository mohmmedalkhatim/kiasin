export default function PropertyRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center py-2.5 px-3 gap-3 hover:bg-hover-subtle/20 transition-colors">
      <div className="w-24 shrink-0 flex items-center gap-2 text-[11px] text-support-500 font-medium">
        <span className="text-support-600">{icon}</span>
        {label}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  )
}
