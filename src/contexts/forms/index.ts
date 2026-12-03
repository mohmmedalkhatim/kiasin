import { createSlice } from "@reduxjs/toolkit";
import { create_form_thunk_builder } from "./functions/create";
import { list_forms_thunk_builder } from "./functions/list";
import { update_form_thunk_builder } from "./functions/update";
import { delete_form_thunk_builder } from "./functions/delete";
import { retrieve_form_thunk_builder } from "./functions/retrieve";

export type FieldType =
  | "text"
  | "number"
  | "email"
  | "date"
  | "select"
  | "textarea"
  | "checkbox"
  | "file"
  | "rating"
  | "checkbox_group"
  | "radio"
  | "url"
  | "phone"
  | "color"
  | "range";

export type ColSpan = 1 | 2 | 3 | 4;

export type FormLayout =
  "basic" | "inline" | "grid" | "block" | "horizontal" | "nolabel";

export type ConditionOperator =
  "equals" | "not_equals" | "contains" | "is_empty" | "is_not_empty";

export interface FieldCondition {
  fieldId: string;
  operator: ConditionOperator;
  value: string;
}

export interface FormField {
  id: string;
  label: string;
  type: FieldType;
  placeholder: string;
  required: boolean;
  options: string[];
  colSpan: ColSpan;
  conditions?: FieldCondition[];
  min?: number;
  max?: number;
  step?: number;
}

export interface FormRow {
  id: string;
  columns: 1 | 2 | 3 | 4;
  fields: FormField[];
}

export interface FormDef {
  id: string;
  name: string;
  layout: FormLayout;
  fields: FormField[];
  rows?: FormRow[];
  createdAt: string;
}

export interface FormResponse {
  id: string;
  formId: string;
  data: Record<string, any>;
  submittedAt: string;
}

export interface FormsStorage {
  loading: boolean;
  error: string | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  active: FormDef | null;
  list: FormDef[];
}

export let init: FormsStorage = {
  loading: false,
  error: null,
  status: "idle",
  active: null,
  list: [],
};

export let forms = createSlice({
  name: "forms",
  initialState: init,
  reducers: (_) => ({
    set_active(state, action) {
      state.active = action.payload;
    },
    clear_active(state) {
      state.active = null;
    },
  }),
  extraReducers: (builder) => {
    create_form_thunk_builder(builder);
    list_forms_thunk_builder(builder);
    update_form_thunk_builder(builder);
    delete_form_thunk_builder(builder);
    retrieve_form_thunk_builder(builder);
  },
});

export default forms.reducer;
