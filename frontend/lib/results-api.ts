import { API_URL, toError, type QType } from "./respondent-api";

const V1 = `${API_URL}/api/v1`;

export interface OptionStat {
  id: string;
  label: string;
  count: number;
  percentage: number;
}

export interface LatestAnswer {
  response_id: string;
  value: unknown;
  submitted_at: string | null;
}

export interface QuestionSummary {
  question_id: string;
  type: QType;
  title: string;
  answered_count: number;
  options: OptionStat[] | null;
  distribution: OptionStat[] | null;
  average: number | null;
  min: number | null;
  max: number | null;
  latest: LatestAnswer[] | null;
}

export interface FormSummary {
  total_responses: number;
  started_count: number;
  completion_rate: number;
  avg_duration_seconds: number | null;
  questions: QuestionSummary[];
}

export interface ResponseRow {
  id: string;
  status: "in_progress" | "completed";
  started_at: string;
  submitted_at: string | null;
  duration_seconds: number | null;
  answers: Record<string, unknown>;
}

export interface ResponsePage {
  items: ResponseRow[];
  total: number;
  page: number;
  page_size: number;
}

export interface AnswerDetail {
  question_id: string;
  title: string;
  type: QType;
  value: unknown;
}

export interface ResponseDetail extends ResponseRow {
  form_id: string;
  user_agent: string | null;
  items: AnswerDetail[];
  prev_id: string | null;
  next_id: string | null;
}

async function req<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${V1}${path}`, {
    cache: "no-store",
    ...init,
    headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const resultsApi = {
  getSummary: (formId: string) => req<FormSummary>(`/forms/${formId}/summary`),
  listResponses: (
    formId: string,
    params: { page?: number; page_size?: number; status?: "completed" | "in_progress" | "" }
  ) => {
    const sp = new URLSearchParams();
    if (params.page) sp.set("page", String(params.page));
    if (params.page_size) sp.set("page_size", String(params.page_size));
    if (params.status) sp.set("status", params.status);
    const qs = sp.toString();
    return req<ResponsePage>(`/forms/${formId}/responses${qs ? `?${qs}` : ""}`);
  },
  getResponse: (responseId: string) => req<ResponseDetail>(`/responses/${responseId}`),
  deleteResponse: (responseId: string) =>
    req<void>(`/responses/${responseId}`, { method: "DELETE" }),
  csvUrl: (formId: string) => `${V1}/forms/${formId}/responses/export.csv`,
};

export function formatAnswerValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (Array.isArray(val)) return val.length ? val.join(", ") : "—";
  return String(val);
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds === undefined) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}
