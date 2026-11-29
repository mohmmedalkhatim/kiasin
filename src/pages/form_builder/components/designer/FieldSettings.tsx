import type { FieldType, FormDef, FormField } from "../../types";
import { FIELD_TYPES, FIELD_TYPE_ICONS, FORM_LAYOUTS } from "../../constants";
import { needsOptions } from "../../utils";
import Input from "../../../../components/input";
import NativeSelect from "../../../../components/native-select";
import NumberInput from "../../../../components/number-input";
import Button from "../../../../components/Button";
import { OptionsTagInput } from "../OptionsTagInput";
import { ConditionsEditor } from "../ConditionsEditor";
import {
  IconColumns2,
  IconCopy,
  IconForms,
  IconTrash,
  IconX,
} from "@tabler/icons-react";

export function FieldSettings({
  form,
  field,
  allFields,
  onUpdateField,
  onRemoveField,
  onDuplicateField,
  onUpdateForm,
  onClearSelection,
}: {
  form: FormDef;
  field: FormField | null;
  allFields: FormField[];
  onUpdateField: (patch: Partial<FormField>) => void;
  onRemoveField: () => void;
  onDuplicateField: () => void;
  onUpdateForm: (updater: (form: FormDef) => FormDef) => void;
  onClearSelection: () => void;
}) {
  if (!field) {
    return (
      <div className="flex min-h-0 flex-col">
        <div className="border-b border-border-main px-3 py-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-support-400">
            Form settings
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border-main px-3 py-6 text-center">
            <IconForms size={18} className="text-support-600" />
            <p className="text-[11px] leading-4 text-support-500">
              Select a field on the canvas to edit its settings.
            </p>
          </div>

          <div className="mt-5">
            <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-support-500">
              Layout
            </p>
            <div className="grid grid-cols-2 gap-1">
              {FORM_LAYOUTS.map((layout) => {
                const active = (form.layout ?? "basic") === layout.value;
                return (
                  <button
                    key={layout.value}
                    type="button"
                    onClick={() =>
                      onUpdateForm((current) => ({
                        ...current,
                        layout: layout.value,
                      }))
                    }
                    className={`cursor-pointer rounded-md border px-2 py-1.5 text-[11px] transition-colors ${
                      active
                        ? "border-primary-500/40 bg-primary-600/10 text-primary-300"
                        : "border-border-main text-support-500 hover:bg-hover-subtle hover:text-support-200"
                    }`}
                  >
                    {layout.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[10px] leading-4 text-support-600">
              Used by dashboard form cards. The designer canvas is row-based.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-border-main px-2.5 py-2">
              <p className="text-[9px] uppercase tracking-wider text-support-600">
                Rows
              </p>
              <p className="text-sm font-medium tabular-nums text-support-200">
                {form.rows?.length ?? 0}
              </p>
            </div>
            <div className="rounded-lg border border-border-main px-2.5 py-2">
              <p className="text-[9px] uppercase tracking-wider text-support-600">
                Fields
              </p>
              <p className="text-sm font-medium tabular-nums text-support-200">
                {form.fields.length}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const TypeIcon = FIELD_TYPE_ICONS[field.type];
  const supportsOptions = needsOptions(field.type);

  const changeType = (type: FieldType) => {
    const patch: Partial<FormField> = { type };
    if (needsOptions(type) && field.options.length === 0) {
      patch.options = ["Option 1", "Option 2", "Option 3"];
    }
    if (type === "range") {
      patch.min = field.min ?? 0;
      patch.max = field.max ?? 100;
      patch.step = field.step ?? 1;
    }
    onUpdateField(patch);
  };

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center gap-2 border-b border-border-main px-3 py-2.5">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-hover-subtle text-primary-400">
          <TypeIcon size={13} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[11px] font-semibold text-support-200">
            {field.label || "Untitled field"}
          </p>
          <p className="text-[9px] uppercase tracking-wider text-support-600">
            {field.type}
          </p>
        </div>
        <button
          type="button"
          onClick={onClearSelection}
          className="cursor-pointer rounded p-1 text-support-600 transition-colors hover:bg-hover-strong hover:text-support-200"
          aria-label="Close field settings"
          title="Close"
        >
          <IconX size={12} />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        <NativeSelect
          size="sm"
          label="Type"
          value={field.type}
          onChange={(e) => changeType(e.target.value as FieldType)}
          options={FIELD_TYPES}
        />

        <Input
          size="sm"
          label="Label"
          placeholder="Field label"
          value={field.label}
          onChange={(e) => onUpdateField({ label: e.target.value })}
        />

        <Input
          size="sm"
          label="Placeholder"
          placeholder="Placeholder text"
          value={field.placeholder}
          onChange={(e) => onUpdateField({ placeholder: e.target.value })}
        />

        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-support-300">Required</p>
            <p className="text-[10px] text-support-600">
              Mark this field as mandatory.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={field.required}
            onClick={() => onUpdateField({ required: !field.required })}
            className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
              field.required ? "bg-primary-600" : "bg-border-strong"
            }`}
            aria-label="Toggle required"
          >
            <span
              className={`absolute top-0.5 size-4 rounded-full bg-white shadow-sm transition-transform ${
                field.required ? "translate-x-[1.125rem]" : "translate-x-0.5"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-support-300">
              <IconColumns2 size={11} />
              Width
            </p>
            <p className="text-[10px] text-support-600">
              Half or full canvas width.
            </p>
          </div>
          <div className="flex items-center gap-0.5 rounded-lg bg-hover-subtle/50 p-0.5">
            <button
              type="button"
              onClick={() => onUpdateField({ colSpan: 1 })}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-medium transition-colors ${
                field.colSpan === 1
                  ? "bg-dark-900 text-support-100 shadow-sm"
                  : "text-support-500 hover:text-support-300"
              }`}
            >
              Half
            </button>
            <button
              type="button"
              onClick={() => onUpdateField({ colSpan: 2 })}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[10px] font-medium transition-colors ${
                field.colSpan === 2
                  ? "bg-dark-900 text-support-100 shadow-sm"
                  : "text-support-500 hover:text-support-300"
              }`}
            >
              Full
            </button>
          </div>
        </div>

        {supportsOptions && (
          <OptionsTagInput
            options={field.options}
            onChange={(options) => onUpdateField({ options })}
          />
        )}

        {field.type === "range" && (
          <div className="grid grid-cols-3 gap-2">
            <NumberInput
              size="sm"
              label="Min"
              value={field.min ?? 0}
              onChange={(value) =>
                onUpdateField({ min: value === "" ? 0 : value })
              }
            />
            <NumberInput
              size="sm"
              label="Max"
              value={field.max ?? 100}
              onChange={(value) =>
                onUpdateField({ max: value === "" ? 100 : value })
              }
            />
            <NumberInput
              size="sm"
              label="Step"
              value={field.step ?? 1}
              onChange={(value) =>
                onUpdateField({ step: value === "" ? 1 : value })
              }
            />
          </div>
        )}

        <div className="border-t border-border-main pt-4">
          <ConditionsEditor
            field={field}
            allFields={allFields}
            onUpdate={(conditions) => onUpdateField({ conditions })}
          />
        </div>

        <div className="flex items-center gap-2 border-t border-border-main pt-3">
          <Button
            variant="outlined"
            size="xs"
            icon={<IconCopy size={13} />}
            onClick={onDuplicateField}
            className="flex-1"
          >
            Duplicate
          </Button>
          <Button
            variant="danger"
            size="xs"
            icon={<IconTrash size={13} />}
            onClick={onRemoveField}
            className="flex-1"
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
