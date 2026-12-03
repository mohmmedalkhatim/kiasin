import type { FormField, FormRow } from "../../types";
import type { DragPayload, DropTarget } from "./types";
import { DesignerField } from "./DesignerField";
import { useDraggable, useDroppable } from "@dnd-kit/core";
import {
  IconArrowDown,
  IconArrowUp,
  IconColumns,
  IconLayoutRows,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";

export function FormCanvas({
  rows,
  selectedId,
  drag,
  drop,
  onSelect,
  onAddRow,
  onRemoveRow,
  onMoveRow,
  onChangeRowColumns,
  onDuplicateField,
  onRemoveField,
}: {
  rows: FormRow[];
  selectedId: string | null;
  drag: DragPayload | null;
  drop: DropTarget | null;
  onSelect: (fieldId: string) => void;
  onAddRow: () => void;
  onRemoveRow: (rowId: string) => void;
  onMoveRow: (rowId: string, direction: -1 | 1) => void;
  onChangeRowColumns: (rowId: string, columns: 1 | 2 | 3 | 4) => void;
  onDuplicateField: (fieldId: string) => void;
  onRemoveField: (fieldId: string) => void;
}) {
  const totalFields = rows.reduce((count, row) => count + row.fields.length, 0);

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border-main px-3 py-2.5">
        <div className="flex items-center gap-2">
          <IconLayoutRows size={13} className="text-support-500" />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-support-400">
            Canvas
          </span>
          <span className="text-[10px] text-support-600">
            {rows.length} row{rows.length !== 1 ? "s" : ""} · {totalFields}{" "}
            field
            {totalFields !== 1 ? "s" : ""}
          </span>
        </div>
        <span className="hidden text-[10px] text-support-600 sm:block">
          Drag to reorder · Click a field to edit
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
          {rows.map((row, rowIndex) => (
            <CanvasRow
              key={row.id}
              row={row}
              rowIndex={rowIndex}
              rowsCount={rows.length}
              selectedId={selectedId}
              drag={drag}
              drop={drop}
              onSelect={onSelect}
              onRemoveRow={onRemoveRow}
              onMoveRow={onMoveRow}
              onChangeRowColumns={onChangeRowColumns}
              onDuplicateField={onDuplicateField}
              onRemoveField={onRemoveField}
            />
          ))}

          <button
            type="button"
            onClick={onAddRow}
            className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-main text-[11px] text-support-500 transition-colors hover:border-primary-500/40 hover:bg-primary-600/5 hover:text-primary-400"
          >
            <IconPlus size={13} />
            Add row
          </button>
        </div>
      </div>
    </div>
  );
}

const COLUMN_OPTIONS = [1, 2, 3, 4] as const;

function CanvasRow({
  row,
  rowIndex,
  rowsCount,
  selectedId,
  drag,
  drop,
  onSelect,
  onRemoveRow,
  onMoveRow,
  onChangeRowColumns,
  onDuplicateField,
  onRemoveField,
}: {
  row: FormRow;
  rowIndex: number;
  rowsCount: number;
  selectedId: string | null;
  drag: DragPayload | null;
  drop: DropTarget | null;
  onSelect: (fieldId: string) => void;
  onRemoveRow: (rowId: string) => void;
  onMoveRow: (rowId: string, direction: -1 | 1) => void;
  onChangeRowColumns: (rowId: string, columns: 1 | 2 | 3 | 4) => void;
  onDuplicateField: (fieldId: string) => void;
  onRemoveField: (fieldId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `row:${row.id}`,
    data: { kind: "row", rowId: row.id },
  });
  const isDropRow = drop?.rowId === row.id;

  return (
    <div
      ref={setNodeRef}
      className={`group/row rounded-xl border p-2.5 transition-colors ${
        isOver || isDropRow
          ? "border-primary-500/50 bg-primary-600/5"
          : "border-border-main/70 bg-hover-subtle/10"
      }`}
    >
      <div className="mb-2 flex items-center gap-2 px-0.5">
        <span className="text-[9px] font-semibold uppercase tracking-widest text-support-600">
          Row {rowIndex + 1}
        </span>
        <span className="text-[9px] text-support-700">
          {row.fields.length} field{row.fields.length !== 1 ? "s" : ""}
        </span>
        <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100">
          <div className="flex items-center gap-0.5 rounded-md bg-hover-subtle/50 p-0.5" title="Columns">
            <IconColumns size={10} className="mx-0.5 text-support-600" />
            {COLUMN_OPTIONS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => onChangeRowColumns(row.id, col)}
                className={`cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-medium transition-colors ${
                  (row.columns ?? 2) === col
                    ? "bg-dark-900 text-support-100 shadow-sm"
                    : "text-support-600 hover:text-support-300"
                }`}
                aria-label={`Set row to ${col} column${col !== 1 ? "s" : ""}`}
              >
                {col}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="cursor-pointer rounded p-1 text-support-600 transition-colors hover:bg-hover-strong hover:text-support-200 disabled:pointer-events-none disabled:opacity-20"
            onClick={() => onMoveRow(row.id, -1)}
            disabled={rowIndex === 0}
            aria-label={`Move row ${rowIndex + 1} up`}
            title="Move row up"
          >
            <IconArrowUp size={11} />
          </button>
          <button
            type="button"
            className="cursor-pointer rounded p-1 text-support-600 transition-colors hover:bg-hover-strong hover:text-support-200 disabled:pointer-events-none disabled:opacity-20"
            onClick={() => onMoveRow(row.id, 1)}
            disabled={rowIndex === rowsCount - 1}
            aria-label={`Move row ${rowIndex + 1} down`}
            title="Move row down"
          >
            <IconArrowDown size={11} />
          </button>
          <button
            type="button"
            className="cursor-pointer rounded p-1 text-support-600 transition-colors hover:bg-danger-900/20 hover:text-danger-400"
            onClick={() => onRemoveRow(row.id)}
            aria-label={`Delete row ${rowIndex + 1}`}
            title={rowsCount === 1 ? "Clear row" : "Delete row"}
          >
            <IconTrash size={11} />
          </button>
        </div>
      </div>

      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns: `repeat(${row.columns ?? 2}, minmax(0, 1fr))`,
        }}
      >
        {row.fields.map((field, fieldIndex) => (
          <FieldSlot
            key={field.id}
            field={field}
            row={row}
            fieldIndex={fieldIndex}
            selectedId={selectedId}
            drag={drag}
            drop={drop}
            onSelect={onSelect}
            onDuplicateField={onDuplicateField}
            onRemoveField={onRemoveField}
          />
        ))}

        {row.fields.length === 0 && (
          <div
            className={`col-span-full flex h-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed transition-colors ${
              isOver || drag
                ? "border-primary-500/60 bg-primary-600/5 text-primary-400"
                : "border-border-main text-support-600"
            }`}
          >
            <IconPlus size={16} />
            <span className="text-[11px]">Drag a field here</span>
          </div>
        )}
      </div>
    </div>
  );
}

function FieldSlot({
  field,
  row,
  fieldIndex,
  selectedId,
  drag,
  drop,
  onSelect,
  onDuplicateField,
  onRemoveField,
}: {
  field: FormField;
  row: FormRow;
  fieldIndex: number;
  selectedId: string | null;
  drag: DragPayload | null;
  drop: DropTarget | null;
  onSelect: (fieldId: string) => void;
  onDuplicateField: (fieldId: string) => void;
  onRemoveField: (fieldId: string) => void;
}) {
  const { setNodeRef } = useDroppable({
    id: `slot:${field.id}`,
    data: {
      kind: "slot",
      rowId: row.id,
      fieldId: field.id,
      index: fieldIndex,
    },
  });
  const dropBefore = drop?.rowId === row.id && drop.index === fieldIndex;
  const dropAfter =
    drop?.rowId === row.id &&
    drop.index === row.fields.length &&
    fieldIndex === row.fields.length - 1;

  return (
    <div
      ref={setNodeRef}
      data-slot-row={row.id}
      style={field.colSpan > 1 ? { gridColumn: `span ${Math.min(field.colSpan, row.columns ?? 2)}` } : undefined}
    >
      <DraggableField
        field={field}
        rowId={row.id}
        selected={selectedId === field.id}
        dropBefore={dropBefore}
        dropAfter={dropAfter}
        dragging={drag?.kind === "move" && drag.fieldId === field.id}
        onSelect={() => onSelect(field.id)}
        onDuplicate={() => onDuplicateField(field.id)}
        onRemove={() => onRemoveField(field.id)}
      />
    </div>
  );
}

function DraggableField({
  field,
  rowId,
  selected,
  dragging,
  dropBefore,
  dropAfter,
  onSelect,
  onDuplicate,
  onRemove,
}: {
  field: FormField;
  rowId: string;
  selected: boolean;
  dragging: boolean;
  dropBefore: boolean;
  dropAfter: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  const { setNodeRef, listeners } = useDraggable({
    id: `field:${field.id}`,
    data: { kind: "move", fieldId: field.id, rowId },
  });

  return (
    <DesignerField
      field={field}
      selected={selected}
      dragging={dragging}
      dropBefore={dropBefore}
      dropAfter={dropAfter}
      dragRef={setNodeRef}
      dragListeners={listeners}
      onSelect={onSelect}
      onDuplicate={onDuplicate}
      onRemove={onRemove}
    />
  );
}
