import type { FieldType } from "../../types";
import { FIELD_TYPES, FIELD_TYPE_ICONS } from "../../constants";
import { useDraggable } from "@dnd-kit/core";
import { IconGripVertical, IconPlus } from "@tabler/icons-react";

const GROUPS: { title: string; types: FieldType[] }[] = [
  {
    title: "Basic",
    types: ["text", "textarea", "number", "email", "phone", "url", "date"],
  },
  {
    title: "Choice",
    types: ["select", "radio", "checkbox", "checkbox_group"],
  },
  {
    title: "Advanced",
    types: ["file", "rating", "color", "range"],
  },
];

const LABELS = Object.fromEntries(
  FIELD_TYPES.map((type) => [type.value, type.label]),
) as Record<FieldType, string>;

export function FieldPalette({ onAdd }: { onAdd: (type: FieldType) => void }) {
  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border-main px-3 py-2.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-support-400">
          Fields
        </span>
        <span className="text-[10px] text-support-600">
          {FIELD_TYPES.length}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <p className="px-1 pb-2 text-[10px] leading-4 text-support-600">
          Drag onto the canvas, or click to add to the last row.
        </p>

        <div className="flex flex-col gap-3">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-1 pb-1 text-[9px] font-semibold uppercase tracking-widest text-support-600">
                {group.title}
              </p>
              <div className="flex flex-col gap-0.5">
                {group.types.map((type) => (
                  <PaletteItem key={type} type={type} onAdd={onAdd} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PaletteItem({
  type,
  onAdd,
}: {
  type: FieldType;
  onAdd: (type: FieldType) => void;
}) {
  const { setNodeRef, listeners, isDragging } = useDraggable({
    id: `palette:${type}`,
    data: { kind: "new", fieldType: type },
  });
  const Icon = FIELD_TYPE_ICONS[type];

  return (
    <button
      ref={setNodeRef}
      {...listeners}
      type="button"
      onClick={() => onAdd(type)}
      className={`group flex w-full cursor-grab touch-none items-center gap-2 rounded-md border px-2 py-1.5 text-left transition-colors active:cursor-grabbing ${
        isDragging
          ? "border-primary-500/40 bg-primary-600/10 opacity-40"
          : "border-transparent hover:border-border-main hover:bg-hover-subtle"
      }`}
      title={`Add ${LABELS[type]}`}
    >
      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-hover-subtle text-support-400 group-hover:text-support-200">
        <Icon size={13} />
      </span>
      <span className="min-w-0 flex-1 truncate text-xs text-support-300 group-hover:text-support-100">
        {LABELS[type]}
      </span>
      <IconPlus
        size={11}
        className="shrink-0 text-support-600 opacity-0 transition-opacity group-hover:opacity-100"
      />
      <IconGripVertical
        size={11}
        className="shrink-0 text-support-600 opacity-0 transition-opacity group-hover:opacity-100"
      />
    </button>
  );
}
