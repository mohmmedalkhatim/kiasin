import { useCallback, useMemo, useState } from "react";
import type { FieldType, FormDef, FormField, FormRow } from "../../types";
import {
  applyRows,
  defaultFieldLabel,
  flattenRows,
  generateId,
  getRows,
  newField,
  newRow,
} from "../../utils";
import { FIELD_TYPES, FIELD_TYPE_ICONS } from "../../constants";
import { FieldPalette } from "./FieldPalette";
import { FormCanvas } from "./FormCanvas";
import { FieldSettings } from "./FieldSettings";
import { FieldMock } from "./FieldMock";
import type { DragPayload, DropTarget } from "./types";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragOverEvent,
  type DragStartEvent,
  type Over,
} from "@dnd-kit/core";

const collisionDetection: CollisionDetection = (args) => {
  const collisions = pointerWithin(args);
  const slot = collisions.find((collision) =>
    String(collision.id).startsWith("slot:"),
  );
  if (slot) return [slot];

  const row = collisions.find((collision) =>
    String(collision.id).startsWith("row:"),
  );
  return row ? [row] : [];
};

function pointerX(event: DragMoveEvent | DragEndEvent) {
  const activator = event.activatorEvent as MouseEvent | PointerEvent;
  if (activator && typeof activator.clientX === "number") {
    return activator.clientX + event.delta.x;
  }
  const rect = event.active.rect.current.translated;
  return rect ? rect.left + rect.width / 2 : 0;
}

function computeDrop(over: Over, x: number): DropTarget | null {
  const data = over.data.current as
    | { kind: "row"; rowId: string }
    | { kind: "slot"; rowId: string; index: number }
    | undefined;

  if (!data) return null;

  if (data.kind === "slot") {
    const rect = over.rect;
    const after = x > rect.left + rect.width / 2;
    return { rowId: data.rowId, index: data.index + (after ? 1 : 0) };
  }

  if (data.kind === "row") {
    const slots = document.querySelectorAll<HTMLElement>(
      `[data-slot-row="${data.rowId}"]`,
    );
    let index = slots.length;
    for (let i = 0; i < slots.length; i++) {
      const rect = slots[i].getBoundingClientRect();
      if (x < rect.left + rect.width / 2) {
        index = i;
        break;
      }
    }
    return { rowId: data.rowId, index };
  }

  return null;
}

export function FormDesigner({
  form,
  onUpdate,
}: {
  form: FormDef;
  onUpdate: (updater: (form: FormDef) => FormDef) => void;
}) {
  const rows = useMemo(() => getRows(form), [form]);
  const fields = useMemo(() => flattenRows(rows), [rows]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragPayload | null>(null);
  const [drop, setDrop] = useState<DropTarget | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  );

  const selectedField = fields.find((field) => field.id === selectedId) ?? null;

  const updateRows = useCallback(
    (nextRows: FormRow[]) => {
      onUpdate((current) => applyRows(current, nextRows));
    },
    [onUpdate],
  );

  const addField = (rowId: string, index: number, type: FieldType) => {
    const field = newField(type, defaultFieldLabel(type));
    const next = rows.map((row) => {
      if (row.id !== rowId) return row;
      const nextFields = [...row.fields];
      nextFields.splice(
        Math.max(0, Math.min(index, nextFields.length)),
        0,
        field,
      );
      return { ...row, fields: nextFields };
    });
    updateRows(next);
    setSelectedId(field.id);
  };

  const addFieldToLastRow = (type: FieldType) => {
    const lastRow = rows[rows.length - 1];
    if (!lastRow) {
      const field = newField(type, defaultFieldLabel(type));
      updateRows([newRow([field])]);
      setSelectedId(field.id);
      return;
    }
    addField(lastRow.id, lastRow.fields.length, type);
  };

  const moveField = (
    fieldId: string,
    fromRowId: string,
    toRowId: string,
    toIndex: number,
  ) => {
    const source = rows.find((row) => row.id === fromRowId);
    const field = source?.fields.find((item) => item.id === fieldId);
    if (!source || !field) return;

    const fromIndex = source.fields.findIndex((item) => item.id === fieldId);
    const next = rows.map((row) => ({
      ...row,
      fields: row.fields.filter((item) => item.id !== fieldId),
    }));
    const target = next.find((row) => row.id === toRowId);
    if (!target) return;

    let index = toIndex;
    if (fromRowId === toRowId && fromIndex < toIndex) index -= 1;
    index = Math.max(0, Math.min(index, target.fields.length));
    target.fields.splice(index, 0, field);
    updateRows(next);
  };

  const updateField = (patch: Partial<FormField>) => {
    if (!selectedField) return;
    const next = rows.map((row) => ({
      ...row,
      fields: row.fields.map((field) =>
        field.id === selectedField.id ? { ...field, ...patch } : field,
      ),
    }));
    updateRows(next);
  };

  const removeField = (fieldId: string) => {
    const next = rows.map((row) => ({
      ...row,
      fields: row.fields
        .filter((field) => field.id !== fieldId)
        .map((field) =>
          field.conditions?.length
            ? {
                ...field,
                conditions: field.conditions.filter(
                  (condition) => condition.fieldId !== fieldId,
                ),
              }
            : field,
        ),
    }));
    updateRows(next);
    if (selectedId === fieldId) setSelectedId(null);
  };

  const duplicateField = (fieldId: string) => {
    let copyId: string | null = null;
    const next = rows.map((row) => {
      const index = row.fields.findIndex((field) => field.id === fieldId);
      if (index === -1) return row;

      const original = row.fields[index];
      const copy: FormField = {
        ...original,
        id: generateId(),
        label: original.label ? `${original.label} copy` : original.label,
      };
      copyId = copy.id;

      const nextFields = [...row.fields];
      nextFields.splice(index + 1, 0, copy);
      return { ...row, fields: nextFields };
    });

    updateRows(next);
    if (copyId) setSelectedId(copyId);
  };

  const addRow = () => {
    updateRows([...rows, newRow()]);
  };

  const removeRow = (rowId: string) => {
    const removed = rows.find((row) => row.id === rowId);
    if (!removed) return;

    if (rows.length <= 1) {
      updateRows(
        rows.map((row) => (row.id === rowId ? { ...row, fields: [] } : row)),
      );
      setSelectedId(null);
      return;
    }

    const removedIds = new Set(removed.fields.map((field) => field.id));
    const next = rows
      .filter((row) => row.id !== rowId)
      .map((row) => ({
        ...row,
        fields: row.fields.map((field) =>
          field.conditions?.length
            ? {
                ...field,
                conditions: field.conditions.filter(
                  (condition) => !removedIds.has(condition.fieldId),
                ),
              }
            : field,
        ),
      }));

    updateRows(next);
    if (removed.fields.some((field) => field.id === selectedId)) {
      setSelectedId(null);
    }
  };

  const changeRowColumns = (rowId: string, columns: 1 | 2 | 3 | 4) => {
    const next = rows.map((row) =>
      row.id === rowId ? { ...row, columns } : row,
    );
    updateRows(next);
  };

  const moveRow = (rowId: string, direction: -1 | 1) => {
    const index = rows.findIndex((row) => row.id === rowId);
    const target = index + direction;
    if (index === -1 || target < 0 || target >= rows.length) return;

    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    updateRows(next);
  };

  const handleDragStart = (event: DragStartEvent) => {
    const payload = event.active.data.current as DragPayload | undefined;
    setDrag(payload ?? null);
    setDrop(null);
  };

  const handleDragMove = (event: DragMoveEvent) => {
    setDrop(event.over ? computeDrop(event.over, pointerX(event)) : null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    setDrop(event.over ? computeDrop(event.over, pointerX(event)) : null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const payload = event.active.data.current as DragPayload | undefined;
    if (payload && event.over) {
      const target = computeDrop(event.over, pointerX(event));
      if (target) {
        if (payload.kind === "new") {
          addField(target.rowId, target.index, payload.fieldType);
        } else {
          moveField(payload.fieldId, payload.rowId, target.rowId, target.index);
        }
      }
    }
    setDrag(null);
    setDrop(null);
  };

  const handleDragCancel = () => {
    setDrag(null);
    setDrop(null);
  };

  const dragField =
    drag?.kind === "move"
      ? (fields.find((field) => field.id === drag.fieldId) ?? null)
      : null;
  const newFieldType = drag?.kind === "new" ? drag.fieldType : null;
  const NewFieldIcon = newFieldType ? FIELD_TYPE_ICONS[newFieldType] : null;
  const newFieldLabel = newFieldType
    ? FIELD_TYPES.find((type) => type.value === newFieldType)?.label
    : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragMove={handleDragMove}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="flex  h-[calc(100vh-2.5rem)] min-h-0 gap-3 overflow-x-auto px-4 pb-4 pt-22">
        <aside className="flex w-52 shrink-0 flex-col overflow-hidden rounded-xl border border-border-main bg-dark-900/50">
          <FieldPalette onAdd={addFieldToLastRow} />
        </aside>

        <section className="flex min-w-[22rem] flex-1 flex-col overflow-hidden rounded-xl border border-border-main bg-dark-900/30">
          <FormCanvas
            rows={rows}
            selectedId={selectedId}
            drag={drag}
            drop={drop}
            onSelect={setSelectedId}
            onAddRow={addRow}
            onRemoveRow={removeRow}
            onMoveRow={moveRow}
            onChangeRowColumns={changeRowColumns}
            onDuplicateField={duplicateField}
            onRemoveField={removeField}
          />
        </section>

        <aside className="flex w-72 shrink-0 flex-col overflow-hidden rounded-xl border border-border-main bg-dark-900">
          <FieldSettings
            form={form}
            field={selectedField}
            allFields={fields}
            rows={rows}
            onUpdateField={updateField}
            onRemoveField={() => {
              if (selectedField) removeField(selectedField.id);
            }}
            onDuplicateField={() => {
              if (selectedField) duplicateField(selectedField.id);
            }}
            onUpdateForm={onUpdate}
            onClearSelection={() => setSelectedId(null)}
          />
        </aside>
      </div>

      <DragOverlay dropAnimation={null}>
        {newFieldType && NewFieldIcon && (
          <div className="flex items-center gap-2 rounded-md border border-primary-500/50 bg-dark-900 px-2.5 py-1.5 shadow-xl shadow-black/40">
            <span className="flex size-6 items-center justify-center rounded-md bg-hover-subtle text-primary-400">
              <NewFieldIcon size={13} />
            </span>
            <span className="text-xs text-support-200">{newFieldLabel}</span>
          </div>
        )}
        {dragField && (
          <div className="w-56 rounded-lg border border-primary-500/60 bg-dark-900 p-2.5 shadow-xl shadow-black/40">
            <FieldMock field={dragField} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
