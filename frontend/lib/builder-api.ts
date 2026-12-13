// Creator-side API (routers/forms.py, questions.py, themes.py). Single default user, no auth header assumed.
import {
  API_URL,
  toError,
  type Question,
  type QLogic,
  type QType,
  type ThankYouScreen,
  type ThemeOut,
  type WelcomeScreen,
} from "./respondent-api";

const V1 = `${API_URL}/api/v1`;

export interface FormOut {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published";
  description: string | null;
  welcome_screen: WelcomeScreen;
  thank_you_screen: ThankYouScreen;
  settings: { show_progress_bar: boolean; show_question_numbers: boolean };
  theme_id: string | null;
  theme: ThemeOut | null;
  questions: Question[];
  published_at: string | null;
}

/** Partial update for one question. `choices` is always the full list; new choices have no id. */
export interface QPatch {
  type?: QType;
  title?: string;
  description?: string | null;
  required?: boolean;
  properties?: Record<string, unknown>;
  choices?: { id?: string; label: string }[];
  logic?: QLogic | null;
}

export interface FormPatch {
  title?: string;
  description?: string | null;
  welcome_screen?: WelcomeScreen;
  thank_you_screen?: ThankYouScreen;
  settings?: { show_progress_bar: boolean; show_question_numbers: boolean };
  theme_id?: string | null;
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

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

function normalize(f: FormOut): FormOut {
  return {
    ...f,
    questions: [...f.questions]
      .sort((a, b) => a.position - b.position)
      .map((q) => ({ ...q, choices: [...q.choices].sort((a, b) => a.position - b.position) })),
  };
}
const normQ = (q: Question): Question => ({ ...q, choices: [...q.choices].sort((a, b) => a.position - b.position) });

export const api = {
  getForm: async (id: string) => normalize(await req<FormOut>(`/forms/${id}`)),
  listThemes: () => req<ThemeOut[]>("/themes"),
  updateForm: (id: string, patch: FormPatch) => req<FormOut>(`/forms/${id}`, json("PATCH", patch)),
  publish: async (id: string) => normalize(await req<FormOut>(`/forms/${id}/publish`, json("POST"))),
  unpublish: async (id: string) => normalize(await req<FormOut>(`/forms/${id}/unpublish`, json("POST"))),

  createQuestion: async (formId: string, body: { type: QType; title: string; position?: number }) =>
    normQ(await req<Question>(`/forms/${formId}/questions`, json("POST", body))),
  updateQuestion: async (id: string, patch: QPatch) =>
    normQ(await req<Question>(`/questions/${id}`, json("PATCH", patch))),
  deleteQuestion: (id: string) => req<void>(`/questions/${id}`, json("DELETE")),
  duplicateQuestion: async (id: string) => normQ(await req<Question>(`/questions/${id}/duplicate`, json("POST"))),
  reorder: (formId: string, orderedIds: string[]) =>
    req<Question[]>(`/forms/${formId}/questions/order`, json("PUT", { ordered_ids: orderedIds })),
};
