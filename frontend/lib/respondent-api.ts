// Types mirror backend/app/schemas.py (PublicFormOut etc.).

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000")
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");
const BASE = `${API_URL}/api/v1/public`;

export type QType =
  | "short_text"
  | "long_text"
  | "email"
  | "number"
  | "yes_no"
  | "rating"
  | "multiple_choice"
  | "dropdown";

export interface Choice {
  id: string;
  label: string;
  position: number;
}

export interface JumpRule {
  op: "equals" | "not_equals" | "gt" | "lt";
  value: unknown;
  jump_to: string;
}

export interface QLogic {
  rules?: JumpRule[];
  otherwise?: string | null;
}

export interface QProps {
  placeholder?: string;
  max_length?: number;
  min?: number;
  max?: number;
  steps?: number;
  shape?: string;
  allow_multiple?: boolean;
  allow_other?: boolean;
  max_choices?: number;
}

export interface Question {
  id: string;
  position: number;
  type: QType;
  title: string;
  description: string | null;
  required: boolean;
  properties: QProps;
  logic: QLogic | null;
  choices: Choice[];
}

export interface ThemeOut {
  id: string;
  name: string;
  colors: Record<string, string>; // background, question, answer, button_bg, button_text
  font: string;
  background: { type?: string; value?: string };
  is_preset: boolean;
}

export interface WelcomeScreen {
  enabled: boolean;
  title: string;
  description: string;
  button_text: string;
}

export interface ThankYouScreen {
  title: string;
  message: string;
  button_text: string | null;
  button_url: string | null;
}

export interface PublicForm {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  welcome_screen: WelcomeScreen;
  thank_you_screen: ThankYouScreen;
  settings: { show_progress_bar: boolean; show_question_numbers: boolean };
  theme: ThemeOut | null;
  questions: Question[];
}

/** What the backend accepts per question (see services/validation.py). */
export type RawAnswer =
  | string
  | number
  | boolean
  | { other: string }
  | (string | { other: string })[];

export class ApiError extends Error {
  status: number;
  code?: string;
  fieldErrors: Record<string, string>;
  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}, code?: string) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.code = code;
  }
}

export async function toError(res: Response): Promise<ApiError> {
  const body: any = await res.json().catch(() => null);
  const err = body?.error ?? body;
  let message: string =
    (typeof err?.message === "string" && err.message) ||
    (typeof body?.detail === "string" && body.detail) ||
    "Something went wrong. Please try again.";
  if (res.status === 429) message = "Too many attempts. Wait a minute and try again.";

  // Tolerant of a few shapes for per-question errors: {details|errors|detail: {question_id: "msg"}}
  const cand =
    err?.fields ?? err?.details ?? err?.errors ?? body?.errors ?? (body?.detail && typeof body.detail === "object" ? body.detail : null);
  const fieldErrors: Record<string, string> = {};
  if (cand && typeof cand === "object" && !Array.isArray(cand)) {
    for (const [k, v] of Object.entries(cand)) if (typeof v === "string") fieldErrors[k] = v;
  }
  return new ApiError(res.status, message, fieldErrors, typeof err?.code === "string" ? err.code : undefined);
}

/** Returns null for 404 (unknown slug or form not published). */
export async function fetchPublicForm(slug: string): Promise<PublicForm | null> {
  const res = await fetch(`${BASE}/forms/${encodeURIComponent(slug)}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw await toError(res);
  const form = (await res.json()) as PublicForm;
  form.questions = [...form.questions]
    .sort((a, b) => a.position - b.position)
    .map((q) => ({ ...q, choices: [...q.choices].sort((a, b) => a.position - b.position) }));
  return form;
}

export async function startResponse(slug: string): Promise<{ id: string }> {
  const res = await fetch(`${BASE}/forms/${encodeURIComponent(slug)}/responses/start`, { method: "POST" });
  if (!res.ok) throw await toError(res);
  return res.json();
}

export async function submitResponse(
  slug: string,
  answers: Record<string, RawAnswer>,
  responseId: string | null,
): Promise<{ id: string; status: string; thank_you_screen: ThankYouScreen }> {
  const res = await fetch(`${BASE}/forms/${encodeURIComponent(slug)}/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ answers, response_id: responseId }),
  });
  if (!res.ok) throw await toError(res);
  return res.json();
}
