import type { FormField } from "../../types";
import {
  IconCalendar,
  IconChevronDown,
  IconHash,
  IconLink,
  IconMail,
  IconPhone,
  IconStar,
  IconUpload,
} from "@tabler/icons-react";

/**
 * A compact, non-interactive rendering of a field. Used inside the designer
 * canvas so the field looks like the real thing without accepting input.
 */
export function FieldMock({ field }: { field: FormField }) {
  let label = field.label || "Untitled field";
  let placeholder = field.placeholder || " ";

  if (field.type === "checkbox") {
    return (
      <div className="pointer-events-none select-none">
        <div className="flex h-8 items-center gap-2 rounded-md border border-border-main bg-hover-subtle/20 px-2">
          <span className="flex size-3.5 items-center justify-center rounded border border-border-strong bg-transparent" />
          <span className="truncate text-[11px] text-support-300">{label}</span>
          {field.required && <span className="text-danger-400">*</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none select-none">
      <div className="mb-1 flex items-center gap-1 text-[11px] font-medium text-support-300">
        <span className="truncate">{label}</span>
        {field.required && <span className="text-danger-400">*</span>}
      </div>
      {renderControl(field, placeholder)}
    </div>
  );
}

function renderControl(field: FormField, placeholder: string) {
  switch (field.type) {
    case "textarea":
      return (
        <div className="flex h-14 items-start rounded-md border border-border-main bg-hover-subtle/20 px-2 pt-1.5">
          <span className="truncate text-[11px] text-support-600">
            {placeholder}
          </span>
        </div>
      );

    case "select":
      return (
        <div className="flex h-8 items-center gap-2 rounded-md border border-border-main bg-hover-subtle/20 px-2">
          <span className="flex-1 truncate text-[11px] text-support-600">
            {field.options[0] ?? "Select..."}
          </span>
          <IconChevronDown size={12} className="text-support-500" />
        </div>
      );

    case "radio":
      return (
        <div className="flex flex-col gap-1">
          {field.options.slice(0, 3).map((option) => (
            <div key={option} className="flex items-center gap-2 px-0.5">
              <span className="size-3 rounded-full border border-border-strong" />
              <span className="truncate text-[11px] text-support-400">
                {option}
              </span>
            </div>
          ))}
          {field.options.length === 0 && (
            <span className="text-[11px] text-support-600">No options</span>
          )}
        </div>
      );

    case "checkbox_group":
      return (
        <div className="flex flex-col gap-1">
          {field.options.slice(0, 3).map((option) => (
            <div key={option} className="flex items-center gap-2 px-0.5">
              <span className="flex size-3 items-center justify-center rounded border border-border-strong" />
              <span className="truncate text-[11px] text-support-400">
                {option}
              </span>
            </div>
          ))}
          {field.options.length === 0 && (
            <span className="text-[11px] text-support-600">No options</span>
          )}
        </div>
      );

    case "rating":
      return (
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <IconStar key={n} size={14} className="text-support-600" />
          ))}
        </div>
      );

    case "file":
      return (
        <div className="flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border border-dashed border-border-main bg-hover-subtle/10">
          <IconUpload size={14} className="text-support-600" />
          <span className="text-[10px] text-support-600">
            Drop file or browse
          </span>
        </div>
      );

    case "color":
      return (
        <div className="flex items-center gap-2">
          <span className="size-8 rounded-md border border-border-main bg-primary-600/40" />
          <span className="text-[11px] text-support-500">#3791cf</span>
        </div>
      );

    case "range":
      return (
        <div className="flex items-center gap-2">
          <span className="relative h-1 flex-1 rounded-full bg-border-strong">
            <span className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-primary-600" />
            <span className="absolute -top-1 left-1/2 size-3 -translate-x-1/2 rounded-full border-2 border-primary-600 bg-dark-900" />
          </span>
          <span className="w-6 text-right text-[10px] tabular-nums text-support-500">
            {field.max ?? 100}
          </span>
        </div>
      );

    case "date":
      return (
        <MockInput
          placeholder={placeholder}
          icon={<IconCalendar size={12} className="text-support-600" />}
        />
      );

    case "number":
      return (
        <MockInput
          placeholder={placeholder}
          icon={<IconHash size={12} className="text-support-600" />}
        />
      );

    case "email":
      return (
        <MockInput
          placeholder={placeholder}
          icon={<IconMail size={12} className="text-support-600" />}
        />
      );

    case "phone":
      return (
        <MockInput
          placeholder={placeholder}
          icon={<IconPhone size={12} className="text-support-600" />}
        />
      );

    case "url":
      return (
        <MockInput
          placeholder={placeholder}
          icon={<IconLink size={12} className="text-support-600" />}
        />
      );

    case "text":
    default:
      return <MockInput placeholder={placeholder} />;
  }
}

function MockInput({
  placeholder,
  icon,
}: {
  placeholder: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex h-8 items-center gap-1.5 rounded-md border border-border-main bg-hover-subtle/20 px-2">
      {icon}
      <span className="truncate text-[11px] text-support-600">
        {placeholder}
      </span>
    </div>
  );
}
