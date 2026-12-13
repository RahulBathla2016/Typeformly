"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FilePlus2, MessageSquare, HelpCircle, Mail } from "lucide-react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dashboardApi, type TemplateKey } from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";

const TEMPLATES: { key: TemplateKey | null; label: string; desc: string; icon: React.ReactNode; pastel: string }[] = [
  { key: null, label: "Blank form", desc: "Start from scratch with an empty canvas", icon: <FilePlus2 className="h-5 w-5" />, pastel: "bg-[var(--pastel-5)]" },
  { key: "feedback", label: "Customer feedback", desc: "Rating, satisfaction & open comments", icon: <MessageSquare className="h-5 w-5" />, pastel: "bg-[var(--pastel-2)]" },
  { key: "contact", label: "Contact form", desc: "Name, email & message intake", icon: <Mail className="h-5 w-5" />, pastel: "bg-[var(--pastel-1)]" },
  { key: "quiz", label: "Quiz", desc: "Scored questions with multiple choice", icon: <HelpCircle className="h-5 w-5" />, pastel: "bg-[var(--pastel-3)]" },
];

export function CreateFormModal({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [title, setTitle] = useState("Untitled form");
  const [template, setTemplate] = useState<TemplateKey | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const created = await dashboardApi.createForm({
        title: title.trim() || "Untitled form",
        template,
      });
      onOpenChange(false);
      router.push(`/forms/${created.id}/edit`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not create form");
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!submitting) {
          onOpenChange(o);
          if (o) {
            setTitle("Untitled form");
            setTemplate(null);
          }
        }
      }}
      title="Create a new form"
      description="Pick a starting template or begin with a blank form."
      className="max-w-lg"
    >
      <form onSubmit={handleCreate} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">Form title</label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled form"
            autoFocus
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[13px] font-medium text-ink-soft">Start with</label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {TEMPLATES.map((t) => {
              const active = template === t.key;
              return (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setTemplate(t.key);
                    if (title === "Untitled form" || TEMPLATES.some((x) => x.label === title)) {
                      setTitle(t.key ? t.label : "Untitled form");
                    }
                  }}
                  className={cn(
                    "flex items-start gap-3 rounded-card border p-3 text-left transition-all",
                    active
                      ? "border-accent bg-accent-soft/40 ring-1 ring-accent"
                      : "border-border bg-bg hover:bg-bg-hover"
                  )}
                >
                  <div className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-control text-[#262627]", t.pastel)}>
                    {t.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-ink">{t.label}</div>
                    <div className="mt-0.5 text-[12px] leading-4 text-ink-soft">{t.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Create form
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
