import { AlignLeft, ChevronDown, Hash, ListChecks, Mail, Star, ToggleLeft, Type, type LucideIcon } from "lucide-react";
import type { QType } from "./respondent-api";

export const TYPE_META: Record<QType, { label: string; icon: LucideIcon }> = {
  short_text: { label: "Short text", icon: Type },
  long_text: { label: "Long text", icon: AlignLeft },
  email: { label: "Email", icon: Mail },
  number: { label: "Number", icon: Hash },
  multiple_choice: { label: "Multiple choice", icon: ListChecks },
  dropdown: { label: "Dropdown", icon: ChevronDown },
  yes_no: { label: "Yes / No", icon: ToggleLeft },
  rating: { label: "Rating", icon: Star },
};

export const TYPE_ORDER: QType[] = [
  "short_text",
  "long_text",
  "email",
  "number",
  "multiple_choice",
  "dropdown",
  "yes_no",
  "rating",
];
