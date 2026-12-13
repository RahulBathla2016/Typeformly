"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api, type FormOut, type FormPatch, type QPatch } from "@/lib/builder-api";
import { ApiError, type QProps, type QType, type Question, type ThemeOut } from "@/lib/respondent-api";

export type SaveState = "idle" | "saving" | "saved" | "error";

const norm = (qs: Question[]) => qs.map((q, i) => ({ ...q, position: i }));
const msg = (e: unknown) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");

function mergePatch(a: QPatch, b: QPatch): QPatch {
  return { ...a, ...b, properties: a.properties || b.properties ? { ...a.properties, ...b.properties } : undefined };
}

function applyLocal(q: Question, p: QPatch): Question {
  return {
    ...q,
    ...(p.type !== undefined ? { type: p.type } : {}),
    ...(p.title !== undefined ? { title: p.title } : {}),
    ...(p.description !== undefined ? { description: p.description } : {}),
    ...(p.required !== undefined ? { required: p.required } : {}),
    ...(p.properties ? { properties: { ...q.properties, ...p.properties } as QProps } : {}),
    ...(p.choices ? { choices: p.choices.map((c, i) => ({ id: c.id ?? "", label: c.label, position: i })) } : {}),
    ...(p.logic !== undefined ? { logic: p.logic } : {}),
  };
}

function scrub(q: Question, deletedId: string): Question {
  if (!q.logic) return q;
  const rules = (q.logic.rules ?? []).filter((r) => r.jump_to !== deletedId);
  const otherwise = q.logic.otherwise === deletedId ? null : (q.logic.otherwise ?? null);
  return { ...q, logic: rules.length || otherwise ? { ...q.logic, rules, otherwise } : null };
}

export function useBuilder(initial: FormOut) {
  const [form, setForm] = useState<FormOut>(() => ({ ...initial, questions: norm(initial.questions) }));
  const [selectedId, setSelectedId] = useState<string | null>(initial.questions[0]?.id ?? null);
  const [save, setSave] = useState<SaveState>("idle");
  const [publishing, setPublishing] = useState(false);
  const [questionErrors, setQuestionErrors] = useState<Record<string, string>>({});

  const formRef = useRef(form);
  formRef.current = form;
  const pending = useRef(new Map<string, QPatch>());
  const formPending = useRef<FormPatch>({});
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const running = useRef<Promise<void> | null>(null);
  const again = useRef(false);

  const hasPending = () => pending.current.size > 0 || Object.keys(formPending.current).length > 0;

  const applyServer = useCallback((id: string, sent: QPatch, out: Question) => {
    setForm((f) => ({
      ...f,
      questions: f.questions.map((q) => {
        if (q.id !== id) return q;
        if (sent.type) return { ...out, position: q.position };
        if (sent.choices && q.choices.length === out.choices.length) {
          return { ...q, choices: q.choices.map((c, i) => ({ ...c, id: out.choices[i].id })) };
        }
        return q;
      }),
    }));
  }, []);

  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current);
    if (running.current) {
      again.current = true;
      return running.current;
    }
    const job = (async () => {
      try {
        do {
          again.current = false;
          const qs = [...pending.current];
          pending.current.clear();
          const fp = formPending.current;
          formPending.current = {};
          setSave("saving");
          let i = 0;
          try {
            for (; i < qs.length; i++) {
              const [id, patch] = qs[i];
              applyServer(id, patch, await api.updateQuestion(id, patch));
            }
            if (Object.keys(fp).length) await api.updateForm(formRef.current.id, fp);
          } catch (e) {
            for (let j = i; j < qs.length; j++) {
              const [id, patch] = qs[j];
              pending.current.set(id, mergePatch(patch, pending.current.get(id) ?? {}));
            }
            formPending.current = { ...fp, ...formPending.current };
            setSave("error");
            toast.error(msg(e));
            return;
          }
        } while (again.current || hasPending());
        setSave("saved");
      } finally {
        running.current = null;
      }
    })();
    running.current = job;
    return job;
  }, [applyServer]);

  const schedule = useCallback(() => {
    setSave("saving");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 700);
  }, [flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (hasPending() || running.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const editQuestion = useCallback(
    (id: string, patch: QPatch, immediate = false) => {
      setForm((f) => ({ ...f, questions: f.questions.map((q) => (q.id === id ? applyLocal(q, patch) : q)) }));
      pending.current.set(id, mergePatch(pending.current.get(id) ?? {}, patch));
      setQuestionErrors((e) => {
        if (!e[id]) return e;
        const { [id]: _drop, ...rest } = e;
        return rest;
      });
      if (immediate) void flush();
      else schedule();
    },
    [flush, schedule],
  );

  const editForm = useCallback(
    (patch: FormPatch) => {
      setForm((f) => ({ ...f, ...patch }));
      formPending.current = { ...formPending.current, ...patch };
      schedule();
    },
    [schedule],
  );

  const setTitle = (title: string) => {
    setForm((f) => ({ ...f, title }));
    if (title.trim()) {
      formPending.current.title = title.trim();
      schedule();
    }
  };

  const setTheme = (t: ThemeOut | null) => {
    setForm((f) => ({ ...f, theme: t, theme_id: t?.id ?? null }));
    formPending.current.theme_id = t?.id ?? null;
    schedule();
  };

  const addQuestion = async (type: QType) => {
    const f = formRef.current;
    const at = selectedId ? f.questions.findIndex((q) => q.id === selectedId) + 1 : f.questions.length;
    try {
      const q = await api.createQuestion(f.id, { type, title: "New question", position: at });
      setForm((cur) => {
        const qs = [...cur.questions];
        qs.splice(at, 0, q);
        return { ...cur, questions: norm(qs) };
      });
      setSelectedId(q.id);
    } catch (e) {
      toast.error(msg(e));
    }
  };

  const duplicateQuestion = async (id: string) => {
    try {
      const copy = await api.duplicateQuestion(id);
      setForm((cur) => {
        const qs = [...cur.questions];
        qs.splice(qs.findIndex((q) => q.id === id) + 1, 0, copy);
        return { ...cur, questions: norm(qs) };
      });
      setSelectedId(copy.id);
    } catch (e) {
      toast.error(msg(e));
    }
  };

  const deleteQuestion = async (id: string) => {
    const qs = formRef.current.questions;
    const idx = qs.findIndex((q) => q.id === id);
    try {
      pending.current.delete(id);
      await api.deleteQuestion(id);
      const rest = qs.filter((q) => q.id !== id).map((q) => scrub(q, id));
      setForm((f) => ({ ...f, questions: norm(rest) }));
      setSelectedId((rest[idx] ?? rest[idx - 1])?.id ?? null);
    } catch (e) {
      toast.error(msg(e));
    }
  };

  const reorder = async (ids: string[]) => {
    const before = formRef.current.questions;
    const byId = new Map(before.map((q) => [q.id, q]));
    setForm((f) => ({ ...f, questions: norm(ids.map((i) => byId.get(i)!)) }));
    try {
      await api.reorder(formRef.current.id, ids);
    } catch (e) {
      setForm((f) => ({ ...f, questions: norm(before) }));
      toast.error(msg(e));
    }
  };

  const setPublished = async (publish: boolean) => {
    await flush();
    if (hasPending()) return void toast.error("Fix the save error first, then try again.");
    setPublishing(true);
    try {
      const out = publish ? await api.publish(form.id) : await api.unpublish(form.id);
      setForm((f) => ({ ...f, status: out.status, published_at: out.published_at }));
      setQuestionErrors({});
      toast.success(publish ? "Published" : "Unpublished");
    } catch (e) {
      if (e instanceof ApiError) {
        setQuestionErrors(e.fieldErrors);
        const first = Object.keys(e.fieldErrors).find((k) => formRef.current.questions.some((q) => q.id === k));
        if (first) setSelectedId(first);
        toast.error(e.fieldErrors.questions ?? e.message);
      } else toast.error(msg(e));
    } finally {
      setPublishing(false);
    }
  };

  const selected = form.questions.find((q) => q.id === selectedId) ?? null;

  return {
    form,
    selected,
    select: setSelectedId,
    save,
    publishing,
    questionErrors,
    flush,
    setTitle,
    setTheme,
    editForm,
    editQuestion,
    addQuestion,
    duplicateQuestion,
    deleteQuestion,
    reorder,
    publish: () => setPublished(true),
    unpublish: () => setPublished(false),
  };
}
