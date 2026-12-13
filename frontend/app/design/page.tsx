"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Check, ChevronDown, ChevronUp, MoreHorizontal, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Pill, Kbd } from "@/components/ui/pill";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/menus";
import { useMotion } from "@/hooks/use-motion";
import { choiceStagger, enter, enterDelay, errorPill, pop, shake } from "@/lib/motion";
import { PRESET_THEMES, themeVars } from "@/lib/themes";

const TOKENS = ["ink", "ink-soft", "ink-muted", "bg", "bg-subtle", "bg-hover", "border", "accent", "accent-soft", "success", "danger", "warning"];
const PASTELS = ["#F5E6D3", "#D9E8E4", "#E3DDF3", "#F8DAD3", "#DCE8F5"];
const STEPS = [
  { q: "What's your name?", d: "We'll use it to personalise your results.", kind: "text" },
  { q: "How did you hear about us?", d: "Choose as many as you like.", kind: "choice" },
  { q: "What's your email?", d: "Try submitting this one empty.", kind: "error" },
];
const CHOICES = ["Search", "Friend or colleague", "Social media", "Advertisement"];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-4"><h2 className="text-[16px] font-semibold">{title}</h2>{children}</section>;
}

function FormDemo() {
  const { reduced, questionVariants } = useMotion();
  const [themeIdx, setThemeIdx] = useState(0);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [sel, setSel] = useState<number[]>([]);
  const [err, setErr] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const go = (d: 1 | -1) => {
    const n = i + d;
    if (n < 0 || n >= STEPS.length) return;
    if (d === 1 && STEPS[i].kind === "error") { setErr(true); setShakeKey((k) => k + 1); return; }
    setErr(false); setDir(d); setI(n);
  };
  const step = STEPS[i];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PRESET_THEMES.map((t, n) => (
          <button key={t.name} onClick={() => setThemeIdx(n)} aria-pressed={n === themeIdx}
            className={`rounded-pill border px-3 py-1 text-[12px] ${n === themeIdx ? "border-accent bg-accent-soft text-accent" : "border-border bg-bg"}`}>{t.name}</button>
        ))}
      </div>
      <div className="form-root relative h-[420px] overflow-hidden rounded-card border border-border" style={{ ...themeVars(PRESET_THEMES[themeIdx]), minHeight: 0 }}>
        <div className="absolute inset-x-0 top-0 h-1 bg-[color-mix(in_srgb,var(--form-answer)_15%,transparent)]">
          <motion.div className="h-full bg-form-answer" animate={{ width: `${((i + 1) / STEPS.length) * 100}%` }} transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />
        </div>
        <div className="grid h-full place-items-center px-8">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div key={i} custom={dir} variants={questionVariants} initial="initial" animate="animate" exit="exit" className="w-full max-w-[560px]">
              <motion.div key={shakeKey} animate={shakeKey ? shake : undefined}>
                <motion.div {...enter(enterDelay.title, reduced)} className="form-title"><span className="mr-2 text-[18px] text-form-answer">{i + 1} →</span>{step.q}</motion.div>
                <motion.div {...enter(enterDelay.description, reduced)} className="form-desc mt-1 !text-[16px]">{step.d}</motion.div>
                <motion.div {...enter(enterDelay.input, reduced)} className="mt-6">
                  {step.kind === "choice" ? (
                    <div className="space-y-2">
                      {CHOICES.map((c, n) => (
                        <motion.button key={c} data-selected={sel.includes(n)} className="form-choice" initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0, transition: { delay: 0.12 + n * choiceStagger } }} whileTap={{ scale: 0.98 }}
                          onClick={() => setSel((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]))}>
                          <span className="form-keycap">{String.fromCharCode(65 + n)}</span><span className="flex-1">{c}</span>
                          <AnimatePresence>{sel.includes(n) && <motion.span variants={pop} initial="initial" animate="animate" exit="exit" className="grid h-5 w-5 place-items-center rounded-pill bg-form-answer text-form-bg"><Check className="h-3 w-3" /></motion.span>}</AnimatePresence>
                        </motion.button>
                      ))}
                    </div>
                  ) : <input className="form-input" placeholder={step.kind === "error" ? "name@example.com" : "Type your answer here…"} aria-label={step.q} />}
                  <AnimatePresence>{err && step.kind === "error" && (
                    <motion.div variants={errorPill} initial="initial" animate="animate" exit="exit" role="alert" className="overflow-hidden">
                      <span className="mt-3 inline-block rounded-pill bg-danger px-3 py-1 text-[14px] text-white">Hmm… that email doesn’t look right.</span>
                    </motion.div>)}</AnimatePresence>
                </motion.div>
                <motion.div {...enter(enterDelay.actions, reduced)} className="mt-6 flex items-center gap-3">
                  <Button variant="form" size="lg" onClick={() => go(1)} iconRight={<Check className="h-5 w-5" />}>{i === STEPS.length - 1 ? "Submit" : "OK"}</Button>
                  <span className="text-[13px] opacity-70">press <b>Enter ↵</b></span>
                </motion.div>
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="absolute bottom-4 right-4 flex overflow-hidden rounded-control bg-form-button text-form-button-text">
          <button aria-label="Previous" onClick={() => go(-1)} className="p-2 hover:brightness-90"><ChevronUp className="h-5 w-5" /></button>
          <button aria-label="Next" onClick={() => go(1)} className="p-2 hover:brightness-90"><ChevronDown className="h-5 w-5" /></button>
        </div>
      </div>
    </div>
  );
}

export default function DesignPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(true);
  return (
    <main className="mx-auto max-w-4xl space-y-12 px-6 py-12">
      <header className="flex items-center justify-between">
        <div><h1>Design system</h1><p className="mt-1 text-ink-soft">Tokens, type, motion and base components for Typeformly.</p></div>
        <Button variant="secondary" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} iconLeft={resolvedTheme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}>
          {resolvedTheme === "dark" ? "Light" : "Dark"} mode
        </Button>
      </header>

      <Section title="Color tokens">
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {TOKENS.map((t) => (<div key={t}><div className="h-12 rounded-control border border-border shadow-sm" style={{ background: `var(--${t})` }} /><p className="mt-1 text-[12px] text-ink-soft">--{t}</p></div>))}
        </div>
        <div className="flex gap-3">{PASTELS.map((p) => <div key={p} className="h-12 w-20 rounded-card" style={{ background: p }} title={p} />)}</div>
      </Section>

      <Section title="Elevation & radius">
        <div className="flex flex-wrap gap-4">
          {(["sm", "md", "lg"] as const).map((s) => <div key={s} className={`grid h-20 w-28 place-items-center rounded-card bg-bg shadow-${s}`}>shadow-{s}</div>)}
          <div className="grid h-20 w-28 place-items-center rounded-control border border-border bg-bg">8px</div>
          <div className="grid h-20 w-28 place-items-center rounded-card border border-border bg-bg">12px</div>
          <div className="grid h-20 w-28 place-items-center rounded-modal border border-border bg-bg">16px</div>
          <div className="grid h-20 w-28 place-items-center rounded-pill border border-border bg-bg">pill</div>
        </div>
      </Section>

      <Section title="Buttons, inputs, pills">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button>
          <Button variant="danger">Delete</Button><Button loading>Saving</Button><Button size="sm">Small</Button><Button disabled>Disabled</Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2"><Input placeholder="Search forms…" aria-label="Search" /><Textarea placeholder="Description" aria-label="Description" /></div>
        <div className="flex flex-wrap items-center gap-3">
          <Pill dot>Draft</Pill><Pill tone="green" dot>Published</Pill><Pill tone="blue">Beta</Pill><Pill tone="red">Error</Pill>
          <label className="flex items-center gap-2"><Switch checked={on} onCheckedChange={setOn} aria-label="Required" />Required</label>
          <span className="flex items-center gap-1 text-ink-soft"><Kbd>⌘</Kbd><Kbd>S</Kbd> save</span>
        </div>
      </Section>

      <Section title="Overlays & toasts">
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setOpen(true)}>Open dialog</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="secondary" iconLeft={<MoreHorizontal className="h-4 w-4" />}>Menu</Button></DropdownMenuTrigger>
            <DropdownMenuContent><DropdownMenuItem>Rename</DropdownMenuItem><DropdownMenuItem>Duplicate</DropdownMenuItem><DropdownMenuSeparator /><DropdownMenuItem danger>Delete</DropdownMenuItem></DropdownMenuContent>
          </DropdownMenu>
          <Popover><PopoverTrigger asChild><Button variant="secondary">Popover</Button></PopoverTrigger><PopoverContent className="w-64 p-3">Scales 0.96 → 1 with a fade.</PopoverContent></Popover>
          <Button variant="secondary" onClick={() => toast("Question deleted", { action: { label: "Undo", onClick: () => toast("Restored") } })}>Toast with undo</Button>
        </div>
      </Section>

      <Section title="Respondent theme & motion (live demo)">
        <p className="text-ink-soft">Question slide + stagger, choice states, shake + error pill, themes. Try “OK” on the last step with an empty email.</p>
        <FormDemo />
      </Section>

      <Dialog open={open} onOpenChange={setOpen} title="Delete form?" description="This hides the form and its link. Responses are kept.">
        <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button variant="danger" onClick={() => setOpen(false)}>Delete</Button></div>
      </Dialog>
    </main>
  );
}
