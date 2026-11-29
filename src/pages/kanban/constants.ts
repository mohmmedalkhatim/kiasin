export const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number]

export const SCHEMA_COLS = [
  { name: "Title", type: "string" },
  { name: "Status", type: "string" },
  { name: "Priority", type: "string" },
  { name: "Assignee", type: "string" },
  { name: "Due Date", type: "date" },
  { name: "Note ID", type: "string" },
]

export const DEFAULT_STATUSES = ["To Do", "In Progress", "In Review", "Done"]

export const PRIORITIES = [
  { value: "", label: "None" },
  { value: "Low", label: "Low" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High" },
  { value: "Urgent", label: "Urgent" },
]

export const PRIORITY_COLORS: Record<string, string> = {
  Low: "text-blue-400 bg-blue-500/10",
  Medium: "text-yellow-400 bg-yellow-500/10",
  High: "text-orange-400 bg-orange-500/10",
  Urgent: "text-danger-400 bg-danger-500/10",
}

export const DEFAULT_STATUS_COLORS: Record<string, string> = {
  "To Do": "bg-support-500",
  "In Progress": "bg-blue-500",
  "In Review": "bg-yellow-500",
  "Done": "bg-emerald-500",
}

export const COLUMN_COLOR_PRESETS = [
  { value: "bg-support-500", label: "Gray" },
  { value: "bg-blue-500", label: "Blue" },
  { value: "bg-yellow-500", label: "Yellow" },
  { value: "bg-emerald-500", label: "Green" },
  { value: "bg-primary-500", label: "Primary" },
  { value: "bg-danger-500", label: "Red" },
  { value: "bg-orange-500", label: "Orange" },
  { value: "bg-pink-500", label: "Pink" },
  { value: "bg-violet-500", label: "Violet" },
  { value: "bg-teal-500", label: "Teal" },
  { value: "bg-cyan-500", label: "Cyan" },
  { value: "bg-rose-500", label: "Rose" },
]

export const PRIORITY_ORDER: Record<string, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3, "": 4 }
