import type { FieldType, FormLayout, ConditionOperator } from "./types"
import {
  IconTextSize,
  IconHash,
  IconMail,
  IconCalendar,
  IconSelector,
  IconAlignLeft,
  IconCheckbox,
  IconFile,
  IconStar,
  IconListDetails,
  IconCircleDot,
  IconLink,
  IconPhone,
  IconColorSwatch,
  IconAdjustmentsHorizontal,
} from "@tabler/icons-react"

export const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number]

export const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "number", label: "Number" },
  { value: "email", label: "Email" },
  { value: "url", label: "URL" },
  { value: "phone", label: "Phone" },
  { value: "date", label: "Date" },
  { value: "select", label: "Select" },
  { value: "radio", label: "Radio" },
  { value: "textarea", label: "Textarea" },
  { value: "checkbox", label: "Checkbox" },
  { value: "checkbox_group", label: "Checkbox Group" },
  { value: "file", label: "File Upload" },
  { value: "rating", label: "Rating" },
  { value: "color", label: "Color" },
  { value: "range", label: "Range" },
]

export const FORM_LAYOUTS: { value: FormLayout; label: string }[] = [
  { value: "basic", label: "Basic" },
  { value: "inline", label: "Inline" },
  { value: "grid", label: "Grid" },
  { value: "block", label: "Block" },
  { value: "horizontal", label: "Horizontal" },
  { value: "nolabel", label: "No Labels" },
]

export const FIELD_TYPE_ICONS: Record<FieldType, typeof IconTextSize> = {
  text: IconTextSize,
  number: IconHash,
  email: IconMail,
  date: IconCalendar,
  select: IconSelector,
  textarea: IconAlignLeft,
  checkbox: IconCheckbox,
  file: IconFile,
  rating: IconStar,
  checkbox_group: IconListDetails,
  radio: IconCircleDot,
  url: IconLink,
  phone: IconPhone,
  color: IconColorSwatch,
  range: IconAdjustmentsHorizontal,
}

export const CONDITION_OPERATORS: { value: ConditionOperator; label: string }[] = [
  { value: "equals", label: "Equals" },
  { value: "not_equals", label: "Not equals" },
  { value: "contains", label: "Contains" },
  { value: "is_empty", label: "Is empty" },
  { value: "is_not_empty", label: "Is not empty" },
]
