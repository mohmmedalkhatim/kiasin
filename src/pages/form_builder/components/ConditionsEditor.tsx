import type { FormField, FieldCondition, ConditionOperator } from "../types"
import { CONDITION_OPERATORS } from "../constants"
import { IconFilter, IconX } from "@tabler/icons-react"

export function ConditionsEditor({
  field,
  allFields,
  onUpdate,
}: {
  field: FormField
  allFields: FormField[]
  onUpdate: (conditions: FieldCondition[]) => void
}) {
  let conditions = field.conditions ?? []
  let otherFields = allFields.filter(f => f.id !== field.id)

  let addCondition = () => {
    if (otherFields.length === 0) return
    onUpdate([...conditions, { fieldId: otherFields[0].id, operator: "equals", value: "" }])
  }

  let updateCondition = (idx: number, patch: Partial<FieldCondition>) => {
    onUpdate(conditions.map((c, i) => i === idx ? { ...c, ...patch } : c))
  }

  let removeCondition = (idx: number) => {
    onUpdate(conditions.filter((_, i) => i !== idx))
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-semibold text-support-500 uppercase tracking-wider flex items-center gap-1.5">
          <IconFilter size={11} />
          Conditions {conditions.length > 0 && `(${conditions.length})`}
        </span>
        <button
          className="text-[10px] text-primary-400 hover:text-primary-300 cursor-pointer disabled:opacity-30 disabled:cursor-default"
          onClick={addCondition}
          disabled={otherFields.length === 0}
        >
          + Add condition
        </button>
      </div>

      {conditions.length > 0 && (
        <div className="flex flex-col gap-2">
          {conditions.map((cond, idx) => {
            let needsValue = cond.operator !== "is_empty" && cond.operator !== "is_not_empty"
            return (
              <div key={idx} className="flex items-center gap-2 p-2 rounded-md bg-hover-subtle/50 border border-border-main/50">
                <span className="text-[10px] text-support-500 shrink-0">Show if</span>
                <select
                  className="h-7 px-2 text-[11px] bg-dark-900 border border-border-main rounded-md outline-none text-support-200"
                  value={cond.fieldId}
                  onChange={(e) => updateCondition(idx, { fieldId: e.target.value })}
                >
                  {otherFields.map(f => (
                    <option key={f.id} value={f.id}>{f.label || f.type}</option>
                  ))}
                </select>
                <select
                  className="h-7 px-2 text-[11px] bg-dark-900 border border-border-main rounded-md outline-none text-support-200"
                  value={cond.operator}
                  onChange={(e) => updateCondition(idx, { operator: e.target.value as ConditionOperator })}
                >
                  {CONDITION_OPERATORS.map(op => (
                    <option key={op.value} value={op.value}>{op.label}</option>
                  ))}
                </select>
                {needsValue && (
                  <input
                    className="h-7 px-2 text-[11px] bg-dark-900 border border-border-main rounded-md outline-none text-support-200 flex-1 min-w-[4rem]"
                    placeholder="Value"
                    value={cond.value}
                    onChange={(e) => updateCondition(idx, { value: e.target.value })}
                  />
                )}
                <button
                  className="p-1 rounded-md text-support-600 hover:text-danger-400 hover:bg-danger-900/20 transition-colors cursor-pointer shrink-0"
                  onClick={() => removeCondition(idx)}
                >
                  <IconX size={12} />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
