import type { CSSProperties } from "react";
import type { Question, RawAnswer, ThemeOut } from "./respondent-api";

/** Mirrors services/validation.py so most errors are caught before the network call. */

export const OTHER = "__other__";
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export interface ChoiceValue {
  ids: string[]; // choice ids, may include OTHER
  other: string;
}
/** UI state per question: text/number → string, yes_no → boolean, rating → number, choices → ChoiceValue. */
export type UIValue = string | boolean | number | ChoiceValue | undefined;

export const isChoiceType = (q: Question) => q.type === "multiple_choice" || q.type === "dropdown";
export const isMulti = (q: Question) => q.type === "multiple_choice" && !!q.properties?.allow_multiple;

export function isEmpty(q: Question, v: UIValue): boolean {
  if (isChoiceType(q)) {
    const c = v as ChoiceValue | undefined;
    if (!c) return true;
    const real = c.ids.filter((i) => i !== OTHER);
    return real.length === 0 && !(c.ids.includes(OTHER) && c.other.trim() !== "");
  }
  if (q.type === "yes_no") return typeof v !== "boolean";
  if (q.type === "rating") return typeof v !== "number";
  return typeof v !== "string" || v.trim() === "";
}

export function validateAnswer(q: Question, v: UIValue): string | null {
  if (isEmpty(q, v)) return q.required ? "This question is required." : null;
  const p = q.properties ?? {};
  switch (q.type) {
    case "short_text":
    case "long_text": {
      const limit = Math.min(Number(p.max_length) || (q.type === "long_text" ? 10000 : 255), 10000);
      if ((v as string).trim().length > limit) return `Please keep this under ${limit} characters.`;
      return null;
    }
    case "email":
      return EMAIL_RE.test((v as string).trim()) ? null : "Hmm… that email doesn't look right.";
    case "number": {
      const n = Number((v as string).trim());
      if (!Number.isFinite(n)) return "Please enter a valid number.";
      if (p.min != null && n < Number(p.min)) return `Must be ${p.min} or more.`;
      if (p.max != null && n > Number(p.max)) return `Must be ${p.max} or less.`;
      return null;
    }
    case "multiple_choice": {
      if (isMulti(q) && p.max_choices) {
        const c = v as ChoiceValue;
        const n = c.ids.filter((i) => i !== OTHER).length + (c.ids.includes(OTHER) && c.other.trim() ? 1 : 0);
        if (n > Number(p.max_choices)) return `Please choose at most ${p.max_choices}.`;
      }
      return null;
    }
    default:
      return null;
  }
}

/** Convert UI state to the raw value the API expects. Returns undefined when empty. */
export function serialize(q: Question, v: UIValue): RawAnswer | undefined {
  if (isEmpty(q, v)) return undefined;
  if (isChoiceType(q)) {
    const c = v as ChoiceValue;
    const items: (string | { other: string })[] = c.ids.filter((i) => i !== OTHER);
    if (c.ids.includes(OTHER) && c.other.trim()) items.push({ other: c.other.trim() });
    return isMulti(q) ? items : items[0];
  }
  if (q.type === "number") return Number((v as string).trim());
  if (q.type === "yes_no" || q.type === "rating") return v as boolean | number;
  return (v as string).trim();
}

/** Selecting/toggling a choice. `advance` = single-pick questions move on automatically. */
export function toggleChoice(q: Question, cur: ChoiceValue | undefined, id: string) {
  const ids = cur?.ids ?? [];
  const multi = isMulti(q);
  const next = multi ? (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]) : [id];
  const other = next.includes(OTHER) ? (cur?.other ?? "") : "";
  return { value: { ids: next, other } as ChoiceValue, advance: !multi && id !== OTHER };
}

// ---------- logic jumps (forward only, same rules as next_index() in the backend) ----------
function comparable(q: Question, v: UIValue): Set<string> | boolean | number | string | null {
  if (isEmpty(q, v)) return null;
  if (isChoiceType(q)) {
    const c = v as ChoiceValue;
    const s = new Set(c.ids.filter((i) => i !== OTHER));
    if (c.ids.includes(OTHER) && c.other.trim()) s.add(OTHER);
    return s;
  }
  if (q.type === "number") return Number(v);
  return v as boolean | number | string;
}

function matches(op: string, expected: unknown, actual: ReturnType<typeof comparable>): boolean {
  if (actual === null) return false;
  if (actual instanceof Set) {
    const hit = actual.has(expected as string);
    return op === "equals" ? hit : op === "not_equals" ? !hit : false;
  }
  switch (op) {
    case "equals":
      return actual === expected;
    case "not_equals":
      return actual !== expected;
    case "gt":
      return Number(actual) > Number(expected);
    case "lt":
      return Number(actual) < Number(expected);
    default:
      return false;
  }
}

/** Index shown after questions[idx]. A value >= questions.length means "submit". */
export function nextIndex(questions: Question[], idx: number, v: UIValue): number {
  const q = questions[idx];
  const logic = q.logic;
  if (logic) {
    const actual = comparable(q, v);
    const hit = logic.rules?.find((r) => matches(r.op, r.value, actual));
    const target = hit?.jump_to ?? logic.otherwise;
    const pos = target ? questions.findIndex((x) => x.id === target) : -1;
    if (pos > idx) return pos;
  }
  return idx + 1;
}

// ---------- theme ----------
export function themeStyle(t: ThemeOut | null): CSSProperties {
  if (!t) return {};
  const c = t.colors ?? {};
  const s: Record<string, string> = {};
  if (c.background) s["--form-bg"] = c.background;
  if (c.question) s["--form-question"] = c.question;
  if (c.answer) s["--form-answer"] = c.answer;
  if (c.button_bg) s["--form-button-bg"] = c.button_bg;
  if (c.button_text) s["--form-button-text"] = c.button_text;
  if (t.font) s["--form-font"] = `"${t.font}", var(--font-form)`;
  const bg = t.background;
  if (bg?.value) {
    if (bg.type === "gradient") s.background = bg.value;
    else if (bg.type === "image") s.background = `url("${bg.value}") center / cover fixed`;
  }
  return s as CSSProperties;
}
