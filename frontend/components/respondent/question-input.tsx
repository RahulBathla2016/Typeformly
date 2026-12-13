"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Star } from "lucide-react";
import { choiceStagger, enter, enterDelay } from "@/lib/motion";
import type { Question } from "@/lib/respondent-api";
import { OTHER, toggleChoice, type ChoiceValue, type UIValue } from "@/lib/respondent-logic";

interface Props {
  q: Question;
  value: UIValue;
  onChange: (v: UIValue, advance?: boolean) => void;
  reduced: boolean;
  autoFocus?: boolean; // false inside the builder preview so it never steals focus
}

const letter = (i: number) => String.fromCharCode(65 + i);

function Keycap({ selected, children }: { selected: boolean; children: React.ReactNode }) {
  return <span className="form-keycap">{selected ? <Check size={14} strokeWidth={3} /> : children}</span>;
}

export function QuestionInput({ q, value, onChange, reduced, autoFocus = true }: Props) {
  const p = q.properties ?? {};
  const base = enterDelay.input;

  switch (q.type) {
    case "short_text":
    case "email":
    case "number":
      return (
        <input
          className="form-input"
          autoFocus={autoFocus}
          autoComplete="off"
          type={q.type === "email" ? "email" : "text"}
          inputMode={q.type === "number" ? "decimal" : q.type === "email" ? "email" : "text"}
          placeholder={p.placeholder || "Type your answer here…"}
          maxLength={q.type === "number" ? 32 : Number(p.max_length) || 255}
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          aria-label={q.title}
        />
      );

    case "long_text":
      return (
        <div>
          <textarea
            className="form-input"
            autoFocus={autoFocus}
            rows={3}
            placeholder={p.placeholder || "Type your answer here…"}
            maxLength={Math.min(Number(p.max_length) || 10000, 10000)}
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
            aria-label={q.title}
          />
          <p className="mt-2 hidden text-sm opacity-60 md:block">
            <b>Shift + Enter</b> for a new line
          </p>
        </div>
      );

    case "yes_no":
      return (
        <div className="flex max-w-xs flex-col gap-2" role="group" aria-label={q.title}>
          {[
            { label: "Yes", key: "Y", v: true },
            { label: "No", key: "N", v: false },
          ].map((o, i) => (
            <motion.button
              key={o.label}
              type="button"
              data-choice
              data-selected={value === o.v}
              aria-pressed={value === o.v}
              className="form-choice"
              onClick={() => onChange(o.v, true)}
              {...enter(base + i * choiceStagger, reduced)}
            >
              <Keycap selected={value === o.v}>{o.key}</Keycap>
              <span>{o.label}</span>
            </motion.button>
          ))}
        </div>
      );

    case "rating":
      return <Rating q={q} value={value as number | undefined} onChange={onChange} reduced={reduced} />;

    case "dropdown": {
      const c = value as ChoiceValue | undefined;
      return (
        <select
          className="form-input"
          autoFocus={autoFocus}
          aria-label={q.title}
          value={c?.ids[0] ?? ""}
          onChange={(e) => onChange({ ids: e.target.value ? [e.target.value] : [], other: "" })}
        >
          <option value="" disabled hidden>
            Select an option
          </option>
          {q.choices.map((ch) => (
            <option key={ch.id} value={ch.id} style={{ color: "#262627", background: "#fff" }}>
              {ch.label}
            </option>
          ))}
        </select>
      );
    }

    case "multiple_choice": {
      const c = value as ChoiceValue | undefined;
      const multi = !!p.allow_multiple;
      const otherSelected = !!c?.ids.includes(OTHER);
      const pick = (id: string) => {
        const r = toggleChoice(q, c, id);
        onChange(r.value, r.advance);
      };
      return (
        <div className="flex max-w-md flex-col gap-2" role="group" aria-label={q.title}>
          {q.choices.map((ch, i) => {
            const sel = !!c?.ids.includes(ch.id);
            return (
              <motion.button
                key={ch.id}
                type="button"
                data-choice
                data-selected={sel}
                aria-pressed={sel}
                className="form-choice"
                onClick={() => pick(ch.id)}
                {...enter(base + i * choiceStagger, reduced)}
              >
                <Keycap selected={sel}>{letter(i)}</Keycap>
                <span>{ch.label}</span>
              </motion.button>
            );
          })}
          {p.allow_other && (
            <motion.div {...enter(base + q.choices.length * choiceStagger, reduced)}>
              <button
                type="button"
                data-choice
                data-selected={otherSelected}
                aria-pressed={otherSelected}
                className="form-choice"
                onClick={() => pick(OTHER)}
              >
                <Keycap selected={otherSelected}>{letter(q.choices.length)}</Keycap>
                <span>Other</span>
              </button>
              {otherSelected && (
                <input
                  data-other-input
                  className="form-input mt-3 !text-[20px] !leading-7"
                  autoComplete="off"
                  maxLength={255}
                  placeholder="Type your answer"
                  value={c?.other ?? ""}
                  onChange={(e) => onChange({ ids: c!.ids, other: e.target.value })}
                  aria-label="Other"
                />
              )}
            </motion.div>
          )}
          {multi && (
            <p className="mt-1 text-sm opacity-60">
              {p.max_choices ? `Choose up to ${p.max_choices}` : "Choose as many as you like"}
            </p>
          )}
        </div>
      );
    }
  }
}

function Rating({
  q,
  value,
  onChange,
  reduced,
}: {
  q: Question;
  value: number | undefined;
  onChange: Props["onChange"];
  reduced: boolean;
}) {
  const steps = Math.min(Math.max(Number(q.properties?.steps) || 5, 1), 10);
  const star = q.properties?.shape === "star";
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={q.title} onMouseLeave={() => setHover(null)}>
      {Array.from({ length: steps }, (_, i) => i + 1).map((n) => {
        const sel = value === n;
        return star ? (
          <motion.button
            key={n}
            type="button"
            data-choice
            data-selected={sel}
            aria-label={`${n} of ${steps}`}
            className="rounded-control p-1"
            style={{ color: "var(--form-answer)" }}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n, true)}
            whileTap={reduced ? undefined : { scale: 0.9 }}
            {...enter(enterDelay.input + n * 0.03, reduced)}
          >
            <Star size={40} strokeWidth={1.5} fill={n <= shown ? "currentColor" : "none"} />
          </motion.button>
        ) : (
          <motion.button
            key={n}
            type="button"
            data-choice
            data-selected={sel}
            aria-pressed={sel}
            className="form-choice !h-14 !min-h-0 !w-14 justify-center !p-0 !text-[20px]"
            onClick={() => onChange(n, true)}
            {...enter(enterDelay.input + n * 0.03, reduced)}
          >
            {n}
          </motion.button>
        );
      })}
    </div>
  );
}
