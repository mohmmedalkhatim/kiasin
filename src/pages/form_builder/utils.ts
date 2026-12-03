import type {
  FieldType,
  FormDef,
  FormField,
  FormRow,
  FieldCondition,
  FormResponse,
} from "./types";
import type { Sheet } from "../../contexts/sheets/objects";
import { storage } from "../../main";

export function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

export function sheetTypeToFieldType(type: string): FieldType {
  switch (type) {
    case "number":
      return "number";
    case "boolean":
      return "checkbox";
    case "date":
      return "date";
    default:
      return "text";
  }
}

export function parseSheetColumns(
  sheet: Sheet,
): { name: string; type: string }[] {
  if (sheet.description) {
    try {
      let parsed = JSON.parse(sheet.description);
      if (Array.isArray(parsed)) return parsed;
      if (parsed?.columns && Array.isArray(parsed.columns))
        return parsed.columns;
    } catch {}
  }
  return [];
}

export function sheetToFormFields(sheet: Sheet): FormField[] {
  return parseSheetColumns(sheet).map((col) => ({
    id: generateId(),
    label: col.name,
    type: sheetTypeToFieldType(col.type),
    placeholder: `Enter ${col.name.toLowerCase()}`,
    required: false,
    options: [],
    colSpan: 1,
  }));
}

export function needsOptions(type: FieldType) {
  return type === "select" || type === "checkbox_group" || type === "radio";
}

export function defaultFieldLabel(type: FieldType): string {
  let labels: Record<FieldType, string> = {
    text: "Text field",
    number: "Number field",
    email: "Email field",
    url: "URL field",
    phone: "Phone field",
    date: "Date field",
    select: "Select field",
    radio: "Radio group",
    textarea: "Long text",
    checkbox: "Checkbox",
    checkbox_group: "Checkbox group",
    file: "File upload",
    rating: "Rating",
    color: "Color",
    range: "Range",
  };
  return labels[type];
}

export function newField(type: FieldType = "text", label = ""): FormField {
  return {
    id: generateId(),
    label,
    type,
    placeholder: "",
    required: false,
    options: needsOptions(type) ? ["Option 1", "Option 2", "Option 3"] : [],
    colSpan: 1,
    ...(type === "range" ? { min: 0, max: 100, step: 1 } : {}),
  };
}

export function newRow(fields: FormField[] = [], columns: 1 | 2 | 3 | 4 = 2): FormRow {
  return { id: generateId(), columns, fields };
}

export function flattenRows(rows: FormRow[]): FormField[] {
  return rows.flatMap((row) => row.fields);
}

/**
 * Old forms only have a flat `fields` array. Group those into rows so the
 * designer can edit them without a separate migration step.
 */
export function getRows(form: FormDef): FormRow[] {
  if (form.rows && form.rows.length > 0) return form.rows;

  let layout = form.layout ?? "basic";
  if (layout === "grid" || layout === "nolabel" || layout === "inline") {
    return [newRow(form.fields)];
  }

  return form.fields.length > 0
    ? form.fields.map((field) => newRow([field]))
    : [newRow()];
}

export function applyRows(form: FormDef, rows: FormRow[]): FormDef {
  return { ...form, rows, fields: flattenRows(rows) };
}

export function normalizeForm(form: FormDef): FormDef {
  return applyRows(form, getRows(form));
}

export function responsesKey(formId: string) {
  return `form_responses_${formId}`;
}

export async function loadResponses(formId: string): Promise<FormResponse[]> {
  return (await storage.get<FormResponse[]>(responsesKey(formId))) ?? [];
}

export async function saveResponses(formId: string, responses: FormResponse[]) {
  await storage.set(responsesKey(formId), responses);
  await storage.save();
}

export function evaluateCondition(
  condition: FieldCondition,
  values: Record<string, any>,
): boolean {
  let val = String(values[condition.fieldId] ?? "");
  switch (condition.operator) {
    case "equals":
      return val === condition.value;
    case "not_equals":
      return val !== condition.value;
    case "contains":
      return val.toLowerCase().includes(condition.value.toLowerCase());
    case "is_empty":
      return val === "";
    case "is_not_empty":
      return val !== "";
    default:
      return true;
  }
}

export function isFieldVisible(
  field: FormField,
  values: Record<string, any>,
): boolean {
  if (!field.conditions || field.conditions.length === 0) return true;
  return field.conditions.every((c) => evaluateCondition(c, values));
}

export function formatResponseValue(val: any, type: FieldType): string {
  if (val === undefined || val === null || val === "") return "—";
  if (type === "checkbox") return val ? "Yes" : "No";
  if (type === "rating")
    return `${"★".repeat(Number(val))}${"☆".repeat(5 - Number(val))}`;
  if (type === "checkbox_group" && Array.isArray(val)) return val.join(", ");
  if (type === "color") return String(val);
  return String(val);
}
