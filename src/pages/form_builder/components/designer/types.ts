import type { FieldType } from "../../types";

export type DragPayload =
  | { kind: "new"; fieldType: FieldType }
  | { kind: "move"; fieldId: string; rowId: string };

export type DropTarget = {
  rowId: string;
  index: number;
};
