import { API_URL, toError } from "./respondent-api";

const V1 = `${API_URL}/api/v1`;

export interface FirstQuestion {
  title: string;
  type: string;
}

export interface FormSummary {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published";
  description: string | null;
  theme_id: string | null;
  question_count: number;
  response_count: number;
  started_count: number;
  first_question: FirstQuestion | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export type SortField = "updated" | "created" | "title" | "responses";
export type SortOrder = "asc" | "desc";
export type TemplateKey = "contact" | "feedback" | "quiz";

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

export const dashboardApi = {
  listForms: (params: { q?: string; status?: "draft" | "published" | ""; sort?: SortField; order?: SortOrder }) => {
    const sp = new URLSearchParams();
    if (params.q?.trim()) sp.set("q", params.q.trim());
    if (params.status) sp.set("status", params.status);
    if (params.sort) sp.set("sort", params.sort);
    if (params.order) sp.set("order", params.order);
    const qs = sp.toString();
    return req<FormSummary[]>(`/forms${qs ? `?${qs}` : ""}`);
  },
  createForm: (body: { title: string; template?: TemplateKey | null }) =>
    req<{ id: string; title: string }>("/forms", { method: "POST", body: JSON.stringify(body) }),
  duplicateForm: (id: string) =>
    req<{ id: string; title: string }>(`/forms/${id}/duplicate`, { method: "POST" }),
  deleteForm: (id: string) =>
    req<void>(`/forms/${id}`, { method: "DELETE" }),
};
