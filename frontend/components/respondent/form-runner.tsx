"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { enter, enterDelay, errorPill, fadeVariants, pop, press, questionVariants, shake, spring } from "@/lib/motion";
import {
  ApiError,
  startResponse,
  submitResponse,
  type PublicForm,
  type RawAnswer,
  type ThankYouScreen,
} from "@/lib/respondent-api";
import {
  OTHER,
  nextIndex,
  serialize,
  themeStyle,
  toggleChoice,
  validateAnswer,
  type ChoiceValue,
  type UIValue,
} from "@/lib/respondent-logic";
import { QuestionInput } from "./question-input";

type Phase = "welcome" | "questions" | "done";

const btn =
  "inline-flex h-11 items-center gap-2 rounded-control px-5 text-[16px] font-medium shadow-sm disabled:opacity-60";
const btnStyle = { background: "var(--form-button-bg)", color: "var(--form-button-text)" } as const;

export function FormRunner({ form }: { form: PublicForm }) {
  const questions = form.questions;
  const reduced = !!useReducedMotion();
  const shakeControls = useAnimationControls();

  const [phase, setPhase] = useState<Phase>(form.welcome_screen.enabled ? "welcome" : "questions");
  const [path, setPath] = useState<number[]>([0]); // visited question indices (supports logic jumps + back)
  const [dir, setDir] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<Record<string, UIValue>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [thankYou, setThankYou] = useState<ThankYouScreen>(form.thank_you_screen);

  const idx = path[path.length - 1];
  const q = questions[idx];
  const isLast = q ? nextIndex(questions, idx, answers[q.id]) >= questions.length : false;

  const responseId = useRef<string | null>(null);
  const startPromise = useRef<Promise<void> | null>(null);
  const autoTimer = useRef<ReturnType<typeof setTimeout>>();
  const advanceRef = useRef<() => void>(() => {});

  // Record that the respondent started (feeds completion rate). Failure is non-fatal.
  useEffect(() => {
    if (phase === "questions" && !startPromise.current && questions.length) {
      startPromise.current = startResponse(form.slug)
        .then((r) => {
          responseId.current = r.id;
        })
        .catch(() => {});
    }
  }, [phase, form.slug, questions.length]);

  useEffect(() => () => clearTimeout(autoTimer.current), []);
  useEffect(() => clearTimeout(autoTimer.current), [idx]);

  const setAnswer = (question: (typeof questions)[number], v: UIValue, advance = false) => {
    setAnswers((a) => ({ ...a, [question.id]: v }));
    setErrors((e) => {
      if (!e[question.id]) return e;
      const { [question.id]: _drop, ...rest } = e;
      return rest;
    });
    setSubmitError(null);
    clearTimeout(autoTimer.current);
    if (advance) autoTimer.current = setTimeout(() => advanceRef.current(), 380);
  };

  const fail = (id: string, message: string) => {
    setErrors({ [id]: message });
    shakeControls.start(shake);
  };

  const advance = () => {
    if (!q || submitting) return;
    const err = validateAnswer(q, answers[q.id]);
    if (err) return fail(q.id, err);
    setErrors({});
    const nxt = nextIndex(questions, idx, answers[q.id]);
    if (nxt >= questions.length) return void submit();
    setDir(1);
    setPath((p) => [...p, nxt]);
  };
  advanceRef.current = advance;

  const back = () => {
    if (submitting) return;
    setErrors({});
    setDir(-1);
    if (path.length > 1) setPath((p) => p.slice(0, -1));
    else if (form.welcome_screen.enabled) setPhase("welcome");
  };

  const submit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    const payload: Record<string, RawAnswer> = {};
    for (const i of path) {
      const raw = serialize(questions[i], answers[questions[i].id]);
      if (raw !== undefined) payload[questions[i].id] = raw;
    }
    await startPromise.current;
    try {
      const res = await submitResponse(form.slug, payload, responseId.current);
      setThankYou(res.thank_you_screen);
      setPhase("done");
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setPhase("done"); // already submitted: treat as done
      } else if (e instanceof ApiError) {
        // Server rejected a specific answer: take the respondent back to it.
        const badId = Object.keys(e.fieldErrors).find((id) => questions.some((x) => x.id === id));
        if (badId) {
          const at = path.findIndex((i) => questions[i].id === badId);
          if (at >= 0) {
            setDir(-1);
            setPath((p) => p.slice(0, at + 1));
          }
          fail(badId, e.fieldErrors[badId]);
        } else {
          setSubmitError(e.message);
        }
      } else {
        setSubmitError("Couldn't reach the server. Check your connection and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- keyboard ----------
  useEffect(() => {
    if (phase === "welcome") {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
          e.preventDefault();
          setPhase("questions");
        }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }
    if (phase !== "questions" || !q) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      const tag = t.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      const p = q.properties ?? {};

      if (e.key === "Enter") {
        if (tag === "TEXTAREA" && e.shiftKey) return;
        if (tag === "BUTTON") {
          // choice button: first Enter selects (native click), Enter on a selected one moves on
          if (t.dataset.choice === undefined || t.dataset.selected !== "true") return;
        }
        e.preventDefault();
        advance();
        return;
      }
      if (e.key === "Backspace" && !typing) return void (e.preventDefault(), back());
      if (e.key === "ArrowUp" && tag !== "SELECT" && tag !== "TEXTAREA") return void (e.preventDefault(), back());
      if (e.key === "ArrowDown" && tag !== "SELECT" && tag !== "TEXTAREA") return void (e.preventDefault(), advance());
      if (typing || e.key.length !== 1) return;

      const k = e.key.toUpperCase();
      if (q.type === "yes_no" && (k === "Y" || k === "N")) {
        e.preventDefault();
        setAnswer(q, k === "Y", true);
      } else if (q.type === "rating" && /^[0-9]$/.test(k)) {
        const steps = Math.min(Math.max(Number(p.steps) || 5, 1), 10);
        const n = k === "0" ? 10 : Number(k);
        if (n >= 1 && n <= steps) {
          e.preventDefault();
          setAnswer(q, n, true);
        }
      } else if (q.type === "multiple_choice") {
        const i = k.charCodeAt(0) - 65;
        const count = q.choices.length + (p.allow_other ? 1 : 0);
        if (i >= 0 && i < count) {
          e.preventDefault();
          const id = i < q.choices.length ? q.choices[i].id : OTHER;
          const r = toggleChoice(q, answers[q.id] as ChoiceValue | undefined, id);
          setAnswer(q, r.value, r.advance);
          if (id === OTHER) {
            setTimeout(() => document.querySelector<HTMLInputElement>("[data-other-input]")?.focus(), 60);
          }
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ---------- render ----------
  const pct =
    phase === "done" ? 100 : phase === "welcome" || !questions.length ? 0 : Math.round((idx / questions.length) * 100);
  const variants = reduced ? fadeVariants : questionVariants;

  return (
    <main className="form-root relative overflow-hidden" style={themeStyle(form.theme)}>
      {form.settings.show_progress_bar && (
        <div
          className="fixed inset-x-0 top-0 z-10 h-1"
          style={{ background: "color-mix(in srgb, var(--form-answer) 15%, transparent)" }}
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <motion.div
            className="h-full"
            style={{ background: "var(--form-answer)" }}
            animate={{ width: `${pct}%` }}
            transition={reduced ? { duration: 0 } : spring}
          />
        </div>
      )}

      <div className="flex min-h-[100dvh] items-center justify-center px-6 py-24">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait" custom={dir}>
            {phase === "welcome" && (
              <motion.section
                key="welcome"
                custom={dir}
                variants={variants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <h1 className="form-title !text-[30px] !leading-9 md:!text-[40px] md:!leading-[48px]">
                  {form.welcome_screen.title || form.title}
                </h1>
                {(form.welcome_screen.description || form.description) && (
                  <p className="form-desc mt-3">{form.welcome_screen.description || form.description}</p>
                )}
                <div className="mt-8 flex items-center gap-4">
                  <motion.button {...press} className={btn} style={btnStyle} onClick={() => setPhase("questions")}>
                    {form.welcome_screen.button_text || "Start"}
                  </motion.button>
                  <span className="hidden text-sm opacity-60 md:inline">
                    press <b>Enter</b> ↵
                  </span>
                </div>
              </motion.section>
            )}

            {phase === "questions" && !q && (
              <motion.p key="empty" variants={fadeVariants} initial="initial" animate="animate" className="form-desc">
                This form doesn&apos;t have any questions yet.
              </motion.p>
            )}

            {phase === "questions" && q && (
              <motion.section
                key={q.id}
                custom={dir}
                variants={variants}
                initial="initial"
                animate="animate"
                exit="exit"
              >
                <motion.h1 {...enter(enterDelay.title, reduced)} className="form-title">
                  {form.settings.show_question_numbers && (
                    <span className="mr-3 text-[0.75em] tabular-nums opacity-60">{idx + 1}</span>
                  )}
                  {q.title}
                  {q.required && <span className="ml-1 opacity-60">*</span>}
                </motion.h1>
                {q.description && (
                  <motion.p {...enter(enterDelay.description, reduced)} className="form-desc mt-2">
                    {q.description}
                  </motion.p>
                )}

                <div className="mt-8">
                  <motion.div animate={shakeControls}>
                    <QuestionInput
                      q={q}
                      value={answers[q.id]}
                      onChange={(v, adv) => setAnswer(q, v, adv)}
                      reduced={reduced}
                    />
                  </motion.div>

                  <AnimatePresence>
                    {(errors[q.id] || submitError) && (
                      <motion.p
                        key="err"
                        variants={errorPill}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        role="alert"
                        className="mt-4 inline-block overflow-hidden rounded-control px-3 py-1.5 text-[15px] font-medium"
                        style={{
                          background: "color-mix(in srgb, #D6403F 14%, var(--form-bg))",
                          color: "#B42318",
                        }}
                      >
                        {errors[q.id] || submitError}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <motion.div {...enter(enterDelay.actions, reduced)} className="mt-8 flex items-center gap-4">
                  <motion.button {...press} className={btn} style={btnStyle} onClick={advance} disabled={submitting}>
                    {submitting ? "Submitting…" : isLast ? "Submit" : "OK"}
                    {!submitting && <Check size={18} strokeWidth={2.5} />}
                  </motion.button>
                  <span className="hidden text-sm opacity-60 md:inline">
                    press <b>Enter</b> ↵
                  </span>
                </motion.div>
              </motion.section>
            )}

            {phase === "done" && (
              <motion.section
                key="done"
                variants={fadeVariants}
                initial="initial"
                animate="animate"
                className="text-center md:text-left"
              >
                <motion.div
                  variants={pop}
                  initial="initial"
                  animate="animate"
                  className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-pill md:mx-0"
                  style={btnStyle}
                >
                  <Check size={28} strokeWidth={3} />
                </motion.div>
                <motion.h1 {...enter(0.1, reduced)} className="form-title">
                  {thankYou.title}
                </motion.h1>
                {thankYou.message && (
                  <motion.p {...enter(0.18, reduced)} className="form-desc mt-2">
                    {thankYou.message}
                  </motion.p>
                )}
                {thankYou.button_text && thankYou.button_url && (
                  <motion.a
                    {...enter(0.26, reduced)}
                    href={thankYou.button_url}
                    className={`${btn} mt-8`}
                    style={btnStyle}
                  >
                    {thankYou.button_text}
                  </motion.a>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>

      {phase === "questions" && q && (
        <div className="fixed bottom-6 right-6 flex overflow-hidden rounded-control shadow-md" style={btnStyle}>
          <button
            type="button"
            aria-label="Previous question"
            className="grid h-10 w-10 place-items-center disabled:opacity-40"
            onClick={back}
            disabled={path.length === 1 && !form.welcome_screen.enabled}
          >
            <ChevronUp size={20} />
          </button>
          <button
            type="button"
            aria-label="Next question"
            className="grid h-10 w-10 place-items-center border-l border-white/25 disabled:opacity-40"
            onClick={advance}
            disabled={submitting}
          >
            <ChevronDown size={20} />
          </button>
        </div>
      )}
    </main>
  );
}
