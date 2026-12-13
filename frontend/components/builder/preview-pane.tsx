"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { QuestionInput } from "@/components/respondent/question-input";
import type { FormOut } from "@/lib/builder-api";
import type { Question, ThemeOut } from "@/lib/respondent-api";
import { themeStyle, type UIValue } from "@/lib/respondent-logic";
import { cn } from "@/lib/utils";

function PreviewQuestion({ form, q, index }: { form: FormOut; q: Question; index: number }) {
  const [value, setValue] = useState<UIValue>(undefined);
  // New choices have no id until the first save; give them a temporary one so the preview works.
  const pq: Question = { ...q, choices: q.choices.map((c, i) => ({ ...c, id: c.id || `tmp-${i}` })) };

  return (
    <div className="form-root !min-h-0 overflow-hidden rounded-card border border-border shadow-sm" style={themeStyle(form.theme)}>
      <div className="p-8" style={{ zoom: 0.7 }}>
        <h2 className={cn("form-title", !q.title.trim() && "opacity-40")}>
          {form.settings.show_question_numbers && <span className="mr-3 text-[0.75em] tabular-nums opacity-60">{index + 1}</span>}
          {q.title.trim() || "Your question"}
          {q.required && <span className="ml-1 opacity-60">*</span>}
        </h2>
        {q.description && <p className="form-desc mt-2">{q.description}</p>}
        <div className="mt-8">
          <QuestionInput q={pq} value={value} onChange={(v) => setValue(v)} reduced autoFocus={false} />
        </div>
        <div className="mt-8">
          <span
            className="inline-flex h-11 items-center gap-2 rounded-control px-5 text-[16px] font-medium shadow-sm"
            style={{ background: "var(--form-button-bg)", color: "var(--form-button-text)" }}
          >
            OK <Check size={18} strokeWidth={2.5} />
          </span>
        </div>
      </div>
    </div>
  );
}

interface Props {
  form: FormOut;
  themes: ThemeOut[];
  q: Question | null;
  index: number;
  onTheme: (t: ThemeOut) => void;
}

export function PreviewPane({ form, themes, q, index, onTheme }: Props) {
  return (
    <div className="space-y-5 p-5">
      <div className="space-y-2">
        <h3 className="text-[13px] font-medium text-ink-soft">Theme</h3>
        <div className="flex flex-wrap gap-2">
          {themes.map((t) => {
            const on = form.theme_id === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={t.name}
                aria-label={`${t.name} theme`}
                aria-pressed={on}
                onClick={() => onTheme(t)}
                className={cn(
                  "relative grid h-9 w-9 place-items-center rounded-pill border border-border transition-shadow",
                  on && "ring-2 ring-accent ring-offset-2 ring-offset-bg",
                )}
                style={{ background: t.colors.background }}
              >
                <span className="h-3.5 w-3.5 rounded-pill" style={{ background: t.colors.answer }} />
              </button>
            );
          })}
        </div>
        {form.theme && <p className="text-[12px] text-ink-muted">{form.theme.name}</p>}
      </div>

      <div className="space-y-2">
        <h3 className="text-[13px] font-medium text-ink-soft">Preview</h3>
        {q ? (
          <PreviewQuestion key={`${q.id}-${q.type}-${form.theme_id}`} form={form} q={q} index={index} />
        ) : (
          <p className="rounded-card border border-dashed border-border p-6 text-center text-ink-muted">Add a question to see it here.</p>
        )}
      </div>
    </div>
  );
}
