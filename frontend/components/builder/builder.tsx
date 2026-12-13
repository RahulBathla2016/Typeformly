"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, BarChart3, ExternalLink, Link2, Plus, Settings2, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Pill } from "@/components/ui/pill";
import { useBuilder } from "@/hooks/use-builder";
import type { FormOut } from "@/lib/builder-api";
import type { ThemeOut } from "@/lib/respondent-api";
import { PreviewPane } from "./preview-pane";
import { QuestionEditor } from "./question-editor";
import { QuestionList } from "./question-list";
import { FormSettingsEditor } from "./form-settings-editor";
import { cn } from "@/lib/utils";

export function Builder({ initial, themes }: { initial: FormOut; themes: ThemeOut[] }) {
  const b = useBuilder(initial);
  const { form, selected } = b;
  const [pane, setPane] = useState<"questions" | "settings">("questions");
  const index = selected ? form.questions.findIndex((q) => q.id === selected.id) : -1;
  const published = form.status === "published";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/f/${form.slug}`);
      toast.success("Link copied");
    } catch {
      toast.error("Couldn't copy. Open the form and copy the address instead.");
    }
  };

  return (
    <div className="flex h-dvh flex-col bg-bg-subtle">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-bg px-4">
        <Link href="/dashboard" aria-label="Back to forms" className="grid h-9 w-9 place-items-center rounded-control text-ink-soft hover:bg-bg-hover">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Input
          aria-label="Form title"
          value={form.title}
          onChange={(e) => b.setTitle(e.target.value)}
          onBlur={() => !form.title.trim() && b.setTitle("Untitled form")}
          className="max-w-xs border-transparent font-medium shadow-none"
        />

        <div className="hidden items-center gap-1 rounded-control border border-border bg-bg-subtle p-0.5 sm:flex">
          <button
            type="button"
            onClick={() => setPane("questions")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-control px-2.5 py-1 text-[12px] font-medium transition-colors",
              pane === "questions" ? "bg-bg text-ink shadow-xs" : "text-ink-soft hover:text-ink"
            )}
          >
            <ListChecks className="h-3.5 w-3.5" /> Questions
          </button>
          <button
            type="button"
            onClick={() => setPane("settings")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-control px-2.5 py-1 text-[12px] font-medium transition-colors",
              pane === "settings" ? "bg-bg text-ink shadow-xs" : "text-ink-soft hover:text-ink"
            )}
          >
            <Settings2 className="h-3.5 w-3.5" /> Screens & Settings
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2.5">
          <span className="text-[13px] text-ink-muted" aria-live="polite">
            {b.save === "saving" && "Saving…"}
            {b.save === "saved" && "Saved"}
            {b.save === "error" && (
              <button type="button" className="text-danger underline" onClick={() => void b.flush()}>
                Couldn&apos;t save. Retry
              </button>
            )}
          </span>
          <Link href={`/forms/${form.id}/results`}>
            <Button variant="ghost" size="sm" iconLeft={<BarChart3 className="h-4 w-4" />}>
              Results
            </Button>
          </Link>
          {published ? (
            <>
              <Pill tone="green" dot>
                Published
              </Pill>
              <a
                href={`/f/${form.slug}`}
                target="_blank"
                rel="noreferrer"
                aria-label="Open published form"
                className="grid h-9 w-9 place-items-center rounded-control text-ink-soft hover:bg-bg-hover"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
              <Button variant="secondary" iconLeft={<Link2 className="h-4 w-4" />} onClick={copyLink}>
                Copy link
              </Button>
              <Button variant="ghost" loading={b.publishing} onClick={b.unpublish}>
                Unpublish
              </Button>
            </>
          ) : (
            <>
              <Pill>Draft</Pill>
              <Button loading={b.publishing} onClick={b.publish}>
                Publish
              </Button>
            </>
          )}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_420px]">
        <aside className="min-h-0 overflow-y-auto border-r border-border bg-bg p-3" aria-label="Questions">
          <QuestionList
            questions={form.questions}
            selectedId={pane === "questions" ? (selected?.id ?? null) : null}
            errors={b.questionErrors}
            onSelect={(id) => {
              setPane("questions");
              b.select(id);
            }}
            onReorder={b.reorder}
            onAdd={(t) => {
              setPane("questions");
              void b.addQuestion(t);
            }}
          />

          <div className="mt-4 border-t border-border pt-3 sm:hidden">
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              iconLeft={<Settings2 className="h-4 w-4" />}
              onClick={() => setPane(pane === "settings" ? "questions" : "settings")}
            >
              {pane === "settings" ? "Back to questions" : "Screens & Settings"}
            </Button>
          </div>
        </aside>

        <main className="min-h-0 overflow-y-auto p-6">
          {pane === "settings" ? (
            <FormSettingsEditor form={form} onEditForm={b.editForm} />
          ) : selected ? (
            <QuestionEditor
              key={selected.id}
              q={selected}
              index={index}
              all={form.questions}
              error={b.questionErrors[selected.id]}
              onEdit={(patch, immediate) => b.editQuestion(selected.id, patch, immediate)}
              onDelete={() => b.deleteQuestion(selected.id)}
              onDuplicate={() => b.duplicateQuestion(selected.id)}
            />
          ) : (
            <div className="mx-auto mt-24 max-w-sm text-center">
              <h2 className="text-[18px] font-semibold">No questions yet</h2>
              <p className="mt-1 text-ink-soft">Add your first question to start building this form.</p>
              <Button className="mt-4" iconLeft={<Plus className="h-4 w-4" />} onClick={() => b.addQuestion("short_text")}>
                Add a question
              </Button>
            </div>
          )}
        </main>

        <aside className="hidden min-h-0 overflow-y-auto border-l border-border bg-bg xl:block" aria-label="Preview">
          <PreviewPane form={form} themes={themes} q={selected} index={index} onTheme={b.setTheme} />
        </aside>
      </div>
    </div>
  );
}
