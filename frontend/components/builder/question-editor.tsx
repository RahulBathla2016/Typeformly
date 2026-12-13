"use client";

import { useRef, useState } from "react";
import { Copy, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { QPatch } from "@/lib/builder-api";
import { TYPE_META, TYPE_ORDER } from "@/lib/builder-meta";
import type { JumpRule, QType, Question } from "@/lib/respondent-api";
import { OTHER, isChoiceType } from "@/lib/respondent-logic";

const selectCls =
  "h-9 w-full rounded-control border border-border bg-bg px-2 text-ink shadow-sm hover:border-ink-muted " +
  "focus:border-accent focus-visible:outline-none";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[13px] font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="block text-[12px] text-ink-muted">{hint}</span>}
    </label>
  );
}

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="font-medium">{label}</p>
        {hint && <p className="text-[12px] text-ink-muted">{hint}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

const numOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

// ---------- choices ----------
function ChoicesEditor({ q, onEdit }: { q: Question; onEdit: (p: QPatch) => void }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const emit = (next: { id: string; label: string }[]) =>
    onEdit({ choices: next.map((c) => ({ id: c.id || undefined, label: c.label })) });
  const add = (at: number) => {
    const next = [...q.choices];
    next.splice(at, 0, { id: "", label: "", position: at });
    emit(next);
    setTimeout(() => refs.current[at]?.focus(), 40);
  };
  return (
    <div className="space-y-2">
      <span className="text-[13px] font-medium text-ink-soft">Choices</span>
      {q.choices.map((c, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input
            ref={(el) => {
              refs.current[i] = el;
            }}
            value={c.label}
            placeholder={`Choice ${i + 1}`}
            aria-label={`Choice ${i + 1}`}
            onChange={(e) => emit(q.choices.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(i + 1);
              }
            }}
          />
          <Button
            variant="ghost"
            size="sm"
            aria-label={`Remove choice ${i + 1}`}
            disabled={q.choices.length <= 1}
            onClick={() => emit(q.choices.filter((_, j) => j !== i))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button variant="ghost" size="sm" iconLeft={<Plus className="h-4 w-4" />} onClick={() => add(q.choices.length)}>
        Add choice
      </Button>
    </div>
  );
}

// ---------- logic ----------
const OPS = {
  eq: [
    { v: "equals", l: "is" },
    { v: "not_equals", l: "is not" },
  ],
  num: [
    { v: "equals", l: "is" },
    { v: "not_equals", l: "is not" },
    { v: "gt", l: "is greater than" },
    { v: "lt", l: "is less than" },
  ],
} as const;

function defaultRule(q: Question, target: string): JumpRule | null {
  if (isChoiceType(q)) {
    const c = q.choices.find((x) => x.id);
    return c ? { op: "equals", value: c.id, jump_to: target } : null;
  }
  if (q.type === "yes_no") return { op: "equals", value: true, jump_to: target };
  if (q.type === "rating") return { op: "lt", value: Math.min(3, Number(q.properties?.steps) || 5), jump_to: target };
  return { op: "equals", value: 0, jump_to: target };
}

function RuleValue({ q, rule, onChange }: { q: Question; rule: JumpRule; onChange: (v: unknown) => void }) {
  if (isChoiceType(q)) {
    return (
      <select className={selectCls} value={String(rule.value ?? "")} onChange={(e) => onChange(e.target.value)} aria-label="Choice">
        {q.choices.filter((c) => c.id).map((c) => (
          <option key={c.id} value={c.id}>
            {c.label || "(empty)"}
          </option>
        ))}
        {q.properties?.allow_other && <option value={OTHER}>Other</option>}
      </select>
    );
  }
  if (q.type === "yes_no") {
    return (
      <select className={selectCls} value={String(rule.value)} onChange={(e) => onChange(e.target.value === "true")} aria-label="Answer">
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  }
  if (q.type === "rating") {
    const steps = Number(q.properties?.steps) || 5;
    return (
      <select className={selectCls} value={String(rule.value)} onChange={(e) => onChange(Number(e.target.value))} aria-label="Rating">
        {Array.from({ length: steps }, (_, i) => i + 1).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
      </select>
    );
  }
  return <Input type="number" value={String(rule.value ?? "")} onChange={(e) => onChange(Number(e.target.value))} aria-label="Number" />;
}

function LogicEditor({ q, index, all, onEdit }: { q: Question; index: number; all: Question[]; onEdit: (p: QPatch) => void }) {
  const later = all.slice(index + 1);
  const supported = isChoiceType(q) || ["yes_no", "rating", "number"].includes(q.type);
  if (!later.length || !supported) return null;

  const rules = q.logic?.rules ?? [];
  const otherwise = q.logic?.otherwise ?? "";
  const laterIds = new Set(later.map((x) => x.id));
  const ops = q.type === "rating" || q.type === "number" ? OPS.num : OPS.eq;
  const emit = (r: JumpRule[], o: string | null) => onEdit({ logic: r.length || o ? { rules: r, otherwise: o || null } : null });
  const label = (x: Question, i: number) => `${index + 2 + i}. ${x.title.trim() || "Untitled question"}`;
  const firstUsable = isChoiceType(q) ? q.choices.some((c) => c.id) : true;

  const TargetSelect = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
    <select className={selectCls} value={laterIds.has(value) ? value : ""} onChange={(e) => onChange(e.target.value)} aria-label="Jump to">
      <option value="" disabled={placeholder !== "Next question"}>
        {placeholder}
      </option>
      {later.map((x, i) => (
        <option key={x.id} value={x.id}>
          {label(x, i)}
        </option>
      ))}
    </select>
  );

  return (
    <section className="space-y-3 rounded-card border border-border bg-bg p-4">
      <div>
        <h3 className="font-semibold">Logic</h3>
        <p className="text-[12px] text-ink-muted">Skip ahead depending on the answer. Jumps only go forward.</p>
      </div>

      {rules.map((r, i) => (
        <div key={i} className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-2 rounded-control bg-bg-subtle p-3">
          <span className="text-ink-soft">If answer</span>
          <div className="grid grid-cols-2 gap-2">
            <select
              className={selectCls}
              value={r.op}
              onChange={(e) => emit(rules.map((x, j) => (j === i ? { ...x, op: e.target.value as JumpRule["op"] } : x)), otherwise || null)}
              aria-label="Condition"
            >
              {ops.map((o) => (
                <option key={o.v} value={o.v}>
                  {o.l}
                </option>
              ))}
            </select>
            <RuleValue q={q} rule={r} onChange={(v) => emit(rules.map((x, j) => (j === i ? { ...x, value: v } : x)), otherwise || null)} />
          </div>
          <span className="text-ink-soft">Jump to</span>
          <div className="flex items-center gap-2">
            <TargetSelect
              value={r.jump_to}
              placeholder="Pick a later question"
              onChange={(v) => emit(rules.map((x, j) => (j === i ? { ...x, jump_to: v } : x)), otherwise || null)}
            />
            <Button variant="ghost" size="sm" aria-label="Remove rule" onClick={() => emit(rules.filter((_, j) => j !== i), otherwise || null)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          {!laterIds.has(r.jump_to) && (
            <p className="col-span-2 text-[12px] text-danger">This jump points at a question that is no longer after this one. Pick a new target.</p>
          )}
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          size="sm"
          iconLeft={<Plus className="h-4 w-4" />}
          disabled={!firstUsable}
          onClick={() => {
            const r = defaultRule(q, later[0].id);
            if (r) emit([...rules, r], otherwise || null);
          }}
        >
          Add rule
        </Button>
        {!firstUsable && <span className="text-[12px] text-ink-muted">Fill in your choices first.</span>}
      </div>

      {rules.length > 0 && (
        <Field label="Otherwise">
          <TargetSelect value={otherwise} placeholder="Next question" onChange={(v) => emit(rules, v || null)} />
        </Field>
      )}
    </section>
  );
}

// ---------- editor ----------
interface Props {
  q: Question;
  index: number;
  all: Question[];
  error?: string;
  onEdit: (patch: QPatch, immediate?: boolean) => void;
  onDelete: () => void;
  onDuplicate: () => void;
}

export function QuestionEditor({ q, index, all, error, onEdit, onDelete, onDuplicate }: Props) {
  const p = q.properties ?? {};
  const [confirm, setConfirm] = useState(false);
  const setProp = (k: string, v: unknown) => onEdit({ properties: { [k]: v } });
  const hasPlaceholder = ["short_text", "long_text", "email", "number", "dropdown"].includes(q.type);

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-16">
      <div className="flex items-center gap-2">
        <select
          className={`${selectCls} max-w-[200px]`}
          value={q.type}
          onChange={(e) => onEdit({ type: e.target.value as QType }, true)}
          aria-label="Question type"
        >
          {TYPE_ORDER.map((t) => (
            <option key={t} value={t}>
              {TYPE_META[t].label}
            </option>
          ))}
        </select>
        <div className="ml-auto flex gap-1">
          <Button variant="ghost" size="sm" iconLeft={<Copy className="h-4 w-4" />} onClick={onDuplicate}>
            Duplicate
          </Button>
          <Button variant="ghost" size="sm" iconLeft={<Trash2 className="h-4 w-4" />} onClick={() => setConfirm(true)}>
            Delete
          </Button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-control px-3 py-2 text-[13px] font-medium"
          style={{ background: "color-mix(in srgb, var(--danger) 12%, transparent)", color: "var(--danger)" }}
        >
          {error}
        </p>
      )}

      <Field label="Question">
        <Input className="h-11 text-[16px]" value={q.title} placeholder="Type your question" onChange={(e) => onEdit({ title: e.target.value })} />
      </Field>
      <Field label="Description (optional)">
        <Textarea className="min-h-[64px]" value={q.description ?? ""} placeholder="Add a little more context" onChange={(e) => onEdit({ description: e.target.value })} />
      </Field>

      <ToggleRow label="Required" hint="Respondents can't skip this question." checked={q.required} onChange={(v) => onEdit({ required: v })} />

      {isChoiceType(q) && <ChoicesEditor q={q} onEdit={onEdit} />}

      {q.type === "multiple_choice" && (
        <div className="space-y-4 rounded-card border border-border bg-bg p-4">
          <ToggleRow label="Allow multiple answers" checked={!!p.allow_multiple} onChange={(v) => setProp("allow_multiple", v)} />
          {p.allow_multiple && (
            <Field label="Maximum choices (optional)">
              <Input type="number" min={1} className="max-w-[120px]" value={p.max_choices ?? ""} onChange={(e) => setProp("max_choices", numOrNull(e.target.value))} />
            </Field>
          )}
          <ToggleRow label='Add an "Other" option' hint="Respondents can type their own answer." checked={!!p.allow_other} onChange={(v) => setProp("allow_other", v)} />
        </div>
      )}

      {q.type === "rating" && (
        <div className="grid grid-cols-2 gap-4 rounded-card border border-border bg-bg p-4">
          <Field label="Scale">
            <select className={selectCls} value={Number(p.steps) || 5} onChange={(e) => setProp("steps", Number(e.target.value))}>
              {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <option key={n} value={n}>
                  1 to {n}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Style">
            <select className={selectCls} value={p.shape === "number" ? "number" : "star"} onChange={(e) => setProp("shape", e.target.value)}>
              <option value="star">Stars</option>
              <option value="number">Numbers</option>
            </select>
          </Field>
        </div>
      )}

      {q.type === "number" && (
        <div className="grid grid-cols-2 gap-4 rounded-card border border-border bg-bg p-4">
          <Field label="Minimum">
            <Input type="number" value={p.min ?? ""} onChange={(e) => setProp("min", numOrNull(e.target.value))} />
          </Field>
          <Field label="Maximum">
            <Input type="number" value={p.max ?? ""} onChange={(e) => setProp("max", numOrNull(e.target.value))} />
          </Field>
        </div>
      )}

      {hasPlaceholder && (
        <Field label="Placeholder">
          <Input value={p.placeholder ?? ""} onChange={(e) => setProp("placeholder", e.target.value)} />
        </Field>
      )}

      {(q.type === "short_text" || q.type === "long_text") && (
        <Field label="Maximum length (optional)">
          <Input type="number" min={1} className="max-w-[160px]" value={p.max_length ?? ""} onChange={(e) => setProp("max_length", numOrNull(e.target.value))} />
        </Field>
      )}

      <LogicEditor q={q} index={index} all={all} onEdit={onEdit} />

      <Dialog open={confirm} onOpenChange={setConfirm} title="Delete this question?" description="Answers already collected for it will be removed too.">
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setConfirm(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              setConfirm(false);
              onDelete();
            }}
          >
            Delete question
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
