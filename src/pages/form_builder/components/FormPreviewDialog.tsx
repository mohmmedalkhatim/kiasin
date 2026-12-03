import { useState, useEffect } from "react";
import type {
  FormDef,
  FormField,
  FormLayout,
  FormResponse,
  FormRow,
} from "../types";
import {
  generateId,
  loadResponses,
  saveResponses,
  isFieldVisible,
} from "../utils";
import { Dialog } from "../../../components/Dialog";
import Button from "../../../components/Button";
import Input from "../../../components/input";
import NativeSelect from "../../../components/native-select";
import NumberInput from "../../../components/number-input";
import DatePicker from "../../../components/datepicker";
import {
  IconForms,
  IconCheck,
  IconSend,
  IconShare,
  IconClipboard,
  IconDownload,
  IconStar,
  IconStarFilled,
  IconFile,
  IconUpload,
} from "@tabler/icons-react";

export function FormPreviewDialog({
  open,
  onClose,
  form,
}: {
  open: boolean;
  onClose: () => void;
  form: FormDef;
}) {
  let [shareOpen, setShareOpen] = useState(false);
  let [copied, setCopied] = useState(false);
  let [values, setValues] = useState<Record<string, any>>({});
  let [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (open) {
      setValues({});
      setSubmitted(false);
    }
  }, [open]);

  let setValue = (fieldId: string, value: any) => {
    setValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  let handleSubmit = async () => {
    let response: FormResponse = {
      id: generateId(),
      formId: form.id,
      data: values,
      submittedAt: new Date().toISOString(),
    };
    let existing = await loadResponses(form.id);
    await saveResponses(form.id, [...existing, response]);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setValues({});
    }, 2000);
  };

  let generateShareHTML = () => {
    let fieldsHTML = form.fields
      .map((f) => {
        let label = f.label || "Untitled";
        let req = f.required ? ' <span style="color:#ef4444">*</span>' : "";
        let input = "";
        switch (f.type) {
          case "textarea":
            input = `<textarea placeholder="${f.placeholder || ""}" style="width:100%;height:80px;padding:8px 12px;font-size:14px;background:#1a1a1c;border:1px solid #333;border-radius:8px;color:#e0e0e0;outline:none;resize:vertical"></textarea>`;
            break;
          case "checkbox":
            input = `<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#e0e0e0;cursor:pointer"><input type="checkbox" style="width:16px;height:16px;accent-color:#6366f1">${label}</label>`;
            return `<div style="grid-column:span ${f.colSpan}">${input}</div>`;
          case "select":
            input = `<select style="width:100%;height:36px;padding:0 12px;font-size:14px;background:#1a1a1c;border:1px solid #333;border-radius:8px;color:#e0e0e0;outline:none"><option value="">Select...</option>${f.options.map((o) => `<option value="${o}">${o}</option>`).join("")}</select>`;
            break;
          case "radio":
            input = `<div style="display:flex;flex-direction:column;gap:6px">${f.options.map((o) => `<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#e0e0e0;cursor:pointer"><input type="radio" name="${f.id}" value="${o}" style="accent-color:#6366f1">${o}</label>`).join("")}</div>`;
            break;
          case "checkbox_group":
            input = `<div style="display:flex;flex-direction:column;gap:6px">${f.options.map((o) => `<label style="display:flex;align-items:center;gap:8px;font-size:14px;color:#e0e0e0;cursor:pointer"><input type="checkbox" value="${o}" style="width:16px;height:16px;accent-color:#6366f1">${o}</label>`).join("")}</div>`;
            break;
          case "rating":
            input = `<div style="display:flex;gap:4px;font-size:24px;cursor:pointer;color:#6366f1">${[1, 2, 3, 4, 5].map((n) => `<span data-value="${n}">☆</span>`).join("")}</div>`;
            break;
          case "file":
            input = `<div style="display:flex;align-items:center;justify-content:center;height:80px;border:2px dashed #333;border-radius:8px;color:#888;font-size:13px;cursor:pointer">Drop file here or click to browse</div>`;
            break;
          case "color":
            input = `<input type="color" value="#6366f1" style="width:48px;height:36px;border:1px solid #333;border-radius:8px;background:transparent;cursor:pointer">`;
            break;
          case "range":
            input = `<input type="range" min="${f.min ?? 0}" max="${f.max ?? 100}" step="${f.step ?? 1}" style="width:100%;accent-color:#6366f1">`;
            break;
          case "number":
            input = `<input type="number" placeholder="${f.placeholder || ""}" style="width:100%;height:36px;padding:0 12px;font-size:14px;background:#1a1a1c;border:1px solid #333;border-radius:8px;color:#e0e0e0;outline:none">`;
            break;
          case "date":
            input = `<input type="date" style="width:100%;height:36px;padding:0 12px;font-size:14px;background:#1a1a1c;border:1px solid #333;border-radius:8px;color:#e0e0e0;outline:none">`;
            break;
          default:
            input = `<input type="${f.type === "email" ? "email" : f.type === "url" ? "url" : f.type === "phone" ? "tel" : "text"}" placeholder="${f.placeholder || ""}" style="width:100%;height:36px;padding:0 12px;font-size:14px;background:#1a1a1c;border:1px solid #333;border-radius:8px;color:#e0e0e0;outline:none">`;
        }
        return `<div style="grid-column:span ${f.colSpan};display:flex;flex-direction:column;gap:6px"><label style="font-size:12px;font-weight:500;color:#999">${label}${req}</label>${input}</div>`;
      })
      .join("\n");

    return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${form.name}</title></head>
<body style="margin:0;min-height:100vh;background:#111113;color:#e0e0e0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;display:flex;align-items:flex-start;justify-content:center;padding:48px 24px">
<div style="width:100%;max-width:640px">
<h1 style="font-size:24px;font-weight:600;margin:0 0 8px">${form.name}</h1>
<p style="font-size:13px;color:#888;margin:0 0 32px">${form.fields.length} field${form.fields.length !== 1 ? "s" : ""}${form.fields.some((f) => f.required) ? " · Fields marked * are required" : ""}</p>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:20px 16px;padding:24px;border:1px solid #333;border-radius:12px;background:#1a1a1c30">
${fieldsHTML}
</div>
<button style="margin-top:24px;width:100%;height:44px;background:#6366f1;color:white;border:none;border-radius:8px;font-size:14px;font-weight:500;cursor:pointer">Submit</button>
</div>
</body>
</html>`;
  };

  let copyHTML = async () => {
    let html = generateShareHTML();
    await navigator.clipboard.writeText(html);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  let downloadHTML = () => {
    let html = generateShareHTML();
    let blob = new Blob([html], { type: "text/html" });
    let url = URL.createObjectURL(blob);
    let a = document.createElement("a");
    a.href = url;
    a.download = `${form.name.toLowerCase().replace(/\s+/g, "-")}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        title={form.name}
        description={`${form.fields.length} field${form.fields.length !== 1 ? "s" : ""}${form.fields.some((f) => f.required) ? " · Fields marked * are required" : ""}`}
        widthClass="w-[40rem]"
        panelClassName="max-h-[min(85vh,48rem)] flex flex-col"
        bodyClassName="!py-0 flex-1 overflow-hidden flex flex-col"
      >
        {form.fields.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 py-12 gap-2">
            <IconForms size={24} className="text-support-600" />
            <p className="text-sm text-support-500">No fields to preview</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {submitted ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <IconCheck size={24} className="text-emerald-400" />
                  </div>
                  <p className="text-sm font-medium text-support-200">
                    Response submitted
                  </p>
                </div>
              ) : (
                <FormLayoutPreview
                  layout={form.layout ?? "basic"}
                  fields={form.fields}
                  rows={form.rows}
                  values={values}
                  onValueChange={setValue}
                />
              )}
            </div>

            {!submitted && (
              <div className="shrink-0 px-6 py-4 border-t border-border-main flex items-center justify-between gap-3">
                <Button
                  variant="outlined"
                  size="sm"
                  icon={<IconShare size={14} />}
                  onClick={() => setShareOpen(true)}
                >
                  Share
                </Button>
                <Button icon={<IconSend size={16} />} onClick={handleSubmit}>
                  Submit
                </Button>
              </div>
            )}
          </>
        )}
      </Dialog>

      <Dialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        title="Share Form"
        widthClass="w-96"
      >
        <div className="px-6 flex flex-col gap-3">
          <p className="text-xs text-support-500">
            Export this form as a self-contained HTML page.
          </p>
          <Button
            className="w-full"
            variant="outlined"
            size="sm"
            icon={
              copied ? <IconCheck size={16} /> : <IconClipboard size={16} />
            }
            onClick={copyHTML}
          >
            {copied ? "Copied!" : "Copy HTML to clipboard"}
          </Button>
          <Button
            className="w-full"
            size="sm"
            icon={<IconDownload size={16} />}
            onClick={downloadHTML}
          >
            Download HTML file
          </Button>
        </div>
      </Dialog>
    </>
  );
}

function FormLayoutPreview({
  layout,
  fields,
  rows,
  values,
  onValueChange,
}: {
  layout: FormLayout;
  fields: FormField[];
  rows?: FormRow[];
  values: Record<string, any>;
  onValueChange: (fieldId: string, value: any) => void;
}) {
  let visibleFields = fields.filter((f) => isFieldVisible(f, values));

  if (rows && rows.length > 0) {
    return (
      <div className="rounded-lg border border-border-main p-5 bg-hover-subtle/30">
        <div className="flex flex-col gap-5">
          {rows.map((row) => {
            let rowFields = row.fields.filter((f) => isFieldVisible(f, values));
            if (rowFields.length === 0) return null;
            return (
              <div
                key={row.id}
                className="grid gap-x-4 gap-y-5"
                style={{
                  gridTemplateColumns: `repeat(${row.columns ?? 2}, minmax(0, 1fr))`,
                }}
              >
                {rowFields.map((field) => (
                  <div
                    key={field.id}
                    style={{
                      gridColumn: `span ${Math.min(field.colSpan, row.columns ?? 2)}`,
                    }}
                  >
                    <FormFieldPreview
                      field={field}
                      value={values[field.id]}
                      onChange={(v) => onValueChange(field.id, v)}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  switch (layout) {
    case "inline":
      return (
        <div className="rounded-lg border border-border-main p-5 bg-hover-subtle/30">
          <div className="flex items-end gap-3 flex-wrap">
            {visibleFields.map((field) => (
              <div key={field.id} className="flex-1 min-w-[8rem]">
                <FormFieldPreview
                  field={field}
                  value={values[field.id]}
                  onChange={(v) => onValueChange(field.id, v)}
                />
              </div>
            ))}
          </div>
        </div>
      );

    case "grid":
      return (
        <div className="rounded-lg border border-border-main p-5 bg-hover-subtle/30">
          <div className="grid grid-cols-2 gap-x-4 gap-y-5">
            {visibleFields.map((field) => (
              <div
                key={field.id}
                style={{ gridColumn: `span ${field.colSpan}` }}
              >
                <FormFieldPreview
                  field={field}
                  value={values[field.id]}
                  onChange={(v) => onValueChange(field.id, v)}
                />
              </div>
            ))}
          </div>
        </div>
      );

    case "block":
      return (
        <div className="flex flex-col gap-4">
          {visibleFields.map((field) => (
            <div
              key={field.id}
              className="rounded-lg border border-border-main p-4 bg-hover-subtle/30"
            >
              <FormFieldPreview
                field={field}
                value={values[field.id]}
                onChange={(v) => onValueChange(field.id, v)}
              />
            </div>
          ))}
        </div>
      );

    case "horizontal":
      return (
        <div className="rounded-lg border border-border-main p-5 bg-hover-subtle/30">
          <div className="flex flex-col gap-4">
            {visibleFields.map((field) => (
              <div key={field.id} className="flex items-center gap-4">
                <label className="w-32 shrink-0 text-xs font-medium text-support-200 text-right">
                  {field.label || "Untitled"}
                  {field.required && (
                    <span className="text-danger-400 ml-0.5">*</span>
                  )}
                </label>
                <div className="flex-1">
                  <FormFieldPreview
                    field={field}
                    hideLabel
                    value={values[field.id]}
                    onChange={(v) => onValueChange(field.id, v)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "nolabel":
      return (
        <div className="rounded-lg border border-border-main p-5 bg-hover-subtle/30">
          <div className="grid grid-cols-2 gap-x-4 gap-y-4">
            {visibleFields.map((field) => (
              <div
                key={field.id}
                style={{ gridColumn: `span ${field.colSpan}` }}
              >
                <FormFieldPreview
                  field={field}
                  hideLabel
                  value={values[field.id]}
                  onChange={(v) => onValueChange(field.id, v)}
                />
              </div>
            ))}
          </div>
        </div>
      );

    case "basic":
    default:
      return (
        <div className="rounded-lg border border-border-main p-5 bg-hover-subtle/30">
          <div className="flex flex-col gap-5">
            {visibleFields.map((field) => (
              <div key={field.id}>
                <FormFieldPreview
                  field={field}
                  value={values[field.id]}
                  onChange={(v) => onValueChange(field.id, v)}
                />
              </div>
            ))}
          </div>
        </div>
      );
  }
}

function PreviewLabel({
  label,
  required,
}: {
  label: string;
  required: boolean;
}) {
  return (
    <label className="block text-xs font-medium text-support-200 mb-1.5">
      {label}
      {required && <span className="text-danger-400 ml-0.5">*</span>}
    </label>
  );
}

function PreviewCheckbox({
  field,
  checked,
  onChange,
}: {
  field: FormField;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const label = field.label || "Untitled";

  return (
    <label className="flex items-center gap-2.5 text-sm text-support-200 cursor-pointer select-none h-10 px-1 rounded-md hover:bg-hover-subtle transition-colors">
      <span
        className={`flex items-center justify-center w-[18px] h-[18px] rounded border transition-colors ${
          checked
            ? "border-primary-600 bg-primary-600"
            : "border-border-strong bg-transparent"
        }`}
      >
        {checked && <IconCheck size={13} className="text-white" />}
      </span>
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
      {field.required && <span className="text-danger-400 text-xs">*</span>}
    </label>
  );
}

function RatingPreview({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  let [hover, setHover] = useState(0);

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className="p-0.5 cursor-pointer transition-transform hover:scale-110"
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n === value ? 0 : n)}
        >
          {n <= (hover || value) ? (
            <IconStarFilled size={20} className="text-yellow-400" />
          ) : (
            <IconStar size={20} className="text-support-600" />
          )}
        </button>
      ))}
    </div>
  );
}

function CheckboxGroupPreview({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  let toggle = (opt: string) => {
    onChange(
      value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt],
    );
  };

  return (
    <div className="flex flex-col gap-1.5">
      {field.options.map((opt) => {
        let checked = value.includes(opt);
        return (
          <label
            key={opt}
            className="flex items-center gap-2.5 text-sm text-support-200 cursor-pointer select-none h-8 px-1 rounded-md hover:bg-hover-subtle transition-colors"
          >
            <span
              className={`flex items-center justify-center w-[16px] h-[16px] rounded border transition-colors ${
                checked
                  ? "border-primary-600 bg-primary-600"
                  : "border-border-strong bg-transparent"
              }`}
            >
              {checked && <IconCheck size={11} className="text-white" />}
            </span>
            <input
              type="checkbox"
              className="sr-only"
              checked={checked}
              onChange={() => toggle(opt)}
            />
            {opt}
          </label>
        );
      })}
    </div>
  );
}

function RadioPreview({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {field.options.map((opt) => (
        <label
          key={opt}
          className="flex items-center gap-2.5 text-sm text-support-200 cursor-pointer select-none h-8 px-1 rounded-md hover:bg-hover-subtle transition-colors"
        >
          <span
            className={`flex items-center justify-center w-[16px] h-[16px] rounded-full border-2 transition-colors ${
              value === opt ? "border-primary-600" : "border-border-strong"
            }`}
          >
            {value === opt && (
              <span className="w-2 h-2 rounded-full bg-primary-600" />
            )}
          </span>
          <input
            type="radio"
            className="sr-only"
            checked={value === opt}
            onChange={() => onChange(opt)}
          />
          {opt}
        </label>
      ))}
    </div>
  );
}

function FilePreview() {
  let [fileName, setFileName] = useState("");

  return (
    <label
      className="flex flex-col items-center justify-center h-20 rounded-lg border-2 border-dashed border-border-main hover:border-primary-600 transition-colors cursor-pointer"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        let file = e.dataTransfer.files[0];
        if (file) setFileName(file.name);
      }}
    >
      {fileName ? (
        <span className="text-xs text-support-200 flex items-center gap-1.5">
          <IconFile size={14} />
          {fileName}
        </span>
      ) : (
        <>
          <IconUpload size={20} className="text-support-500 mb-1" />
          <span className="text-[11px] text-support-500">
            Drop file or click to browse
          </span>
        </>
      )}
      <input
        type="file"
        className="hidden"
        onChange={(e) => {
          let f = e.target.files?.[0];
          if (f) setFileName(f.name);
        }}
      />
    </label>
  );
}

function FormFieldPreview({
  field,
  hideLabel,
  value,
  onChange,
}: {
  field: FormField;
  hideLabel?: boolean;
  value?: any;
  onChange?: (v: any) => void;
}) {
  const label = field.label || "Untitled";
  const labelText = hideLabel
    ? undefined
    : `${label}${field.required ? " *" : ""}`;
  const placeholderText = hideLabel
    ? field.placeholder || label
    : field.placeholder;

  switch (field.type) {
    case "textarea":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <textarea
            className="w-full h-20 px-3 py-2 text-sm bg-transparent border border-border-main rounded-lg outline-none resize-none focus:border-primary-600 transition-colors placeholder:text-support-500"
            placeholder={placeholderText}
            value={value ?? ""}
            onChange={(e) => onChange?.(e.target.value)}
          />
        </div>
      );
    case "checkbox":
      return (
        <PreviewCheckbox
          field={field}
          checked={!!value}
          onChange={(v) => onChange?.(v)}
        />
      );
    case "checkbox_group":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <CheckboxGroupPreview
            field={field}
            value={value ?? []}
            onChange={(v) => onChange?.(v)}
          />
        </div>
      );
    case "radio":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <RadioPreview
            field={field}
            value={value ?? ""}
            onChange={(v) => onChange?.(v)}
          />
        </div>
      );
    case "rating":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <RatingPreview value={value ?? 0} onChange={(v) => onChange?.(v)} />
        </div>
      );
    case "file":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <FilePreview />
        </div>
      );
    case "color":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <input
            type="color"
            value={value || "#6366f1"}
            onChange={(e) => onChange?.(e.target.value)}
            className="w-12 h-9 border border-border-main rounded-lg bg-transparent cursor-pointer"
          />
        </div>
      );
    case "range":
      return (
        <div>
          {!hideLabel && (
            <PreviewLabel label={label} required={field.required} />
          )}
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={field.min ?? 0}
              max={field.max ?? 100}
              step={field.step ?? 1}
              value={value ?? field.min ?? 0}
              onChange={(e) => onChange?.(Number(e.target.value))}
              className="flex-1 accent-primary-600"
            />
            <span className="text-xs text-support-400 tabular-nums w-8 text-right">
              {value ?? field.min ?? 0}
            </span>
          </div>
        </div>
      );
    case "select":
      return (
        <NativeSelect
          size="sm"
          label={labelText}
          placeholder={placeholderText || "Select..."}
          value={value ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
          options={field.options.map((opt) => ({ label: opt, value: opt }))}
        />
      );
    case "number":
      return (
        <NumberInput
          size="sm"
          label={labelText}
          placeholder={placeholderText}
          value={value}
          onChange={(v) => onChange?.(v)}
        />
      );
    case "date":
      return (
        <DatePicker
          size="sm"
          label={labelText}
          placeholder={placeholderText || "Select date"}
          value={value}
          onChange={(val) => onChange?.(val)}
          clearable
        />
      );
    case "email":
    case "url":
    case "phone":
    case "text":
      return (
        <Input
          size="sm"
          label={labelText}
          type={
            field.type === "email"
              ? "email"
              : field.type === "url"
                ? "url"
                : field.type === "phone"
                  ? "tel"
                  : "text"
          }
          placeholder={placeholderText}
          value={value ?? ""}
          onChange={(e) => onChange?.(e.target.value)}
        />
      );
  }
}
