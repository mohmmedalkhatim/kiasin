import type { FormField } from "../../types";
import { FIELD_TYPE_ICONS } from "../../constants";
import { FieldMock } from "./FieldMock";
import type { DraggableSyntheticListeners } from "@dnd-kit/core";
import { IconCopy, IconGripVertical, IconTrash } from "@tabler/icons-react";

export function DesignerField({
  field,
  selected,
  dragging,
  dropBefore,
  dropAfter,
  dragRef,
  dragListeners,
  onSelect,
  onDuplicate,
  onRemove,
}: {
  field: FormField;
  selected: boolean;
  dragging: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
  dragRef: (node: HTMLElement | null) => void;
  dragListeners?: DraggableSyntheticListeners;
  onSelect: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const TypeIcon = FIELD_TYPE_ICONS[field.type];
  const name = field.label || "Untitled field";

  return (
    <div
      ref={dragRef}
      {...dragListeners}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`Edit ${name}`}
      aria-pressed={selected}
      className={`group relative cursor-grab touch-none rounded-lg border bg-dark-900/60 p-2.5 text-left transition-all duration-150 active:cursor-grabbing ${
        selected
          ? "border-primary-500/60 ring-1 ring-primary-500/20"
          : "border-border-main hover:border-border-strong"
      } ${dragging ? "opacity-40" : ""}`}
    >
      {dropBefore && (
        <span className="pointer-events-none absolute inset-y-2 -left-1.5 w-0.5 rounded-full bg-primary-500" />
      )}
      {dropAfter && (
        <span className="pointer-events-none absolute inset-y-2 -right-1.5 w-0.5 rounded-full bg-primary-500" />
      )}

      <div className="mb-2 flex items-center gap-1.5">
        <IconGripVertical
          size={11}
          className="shrink-0 text-support-700 opacity-0 transition-opacity group-hover:opacity-100"
        />
        <TypeIcon
          size={12}
          className={selected ? "text-primary-400" : "text-support-500"}
        />
        <span className="truncate text-[10px] font-medium uppercase tracking-wider text-support-500">
          {field.type}
        </span>
        {field.required && (
          <span className="text-[10px] font-bold text-danger-400">*</span>
        )}
        {field.colSpan > 1 && (
          <span className="rounded bg-primary-600/10 px-1 text-[8px] font-bold uppercase text-primary-400">
            {field.colSpan}col
          </span>
        )}

        <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            className="cursor-pointer rounded p-1 text-support-500 transition-colors hover:bg-hover-strong hover:text-support-200"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
            aria-label={`Duplicate ${name}`}
            title="Duplicate field"
          >
            <IconCopy size={11} />
          </button>
          <button
            type="button"
            className="cursor-pointer rounded p-1 text-support-500 transition-colors hover:bg-danger-900/20 hover:text-danger-400"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            aria-label={`Delete ${name}`}
            title="Delete field"
          >
            <IconTrash size={11} />
          </button>
        </div>
      </div>

      <FieldMock field={field} />
    </div>
  );
}
