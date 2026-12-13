"use client";

import { Input, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { FormOut, FormPatch } from "@/lib/builder-api";

export function FormSettingsEditor({
  form,
  onEditForm,
}: {
  form: FormOut;
  onEditForm: (patch: FormPatch) => void;
}) {
  const ws = form.welcome_screen;
  const ty = form.thank_you_screen;
  const st = form.settings;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-16">
      {/* General Settings */}
      <section className="space-y-4 rounded-card border border-border bg-bg p-5">
        <div>
          <h3 className="text-[16px] font-semibold">Form display & behavior</h3>
          <p className="text-[12px] text-ink-soft">Control what respondents see while filling out your form.</p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-medium text-ink-soft">Internal description (optional)</span>
          <Textarea
            className="min-h-[64px]"
            value={form.description ?? ""}
            placeholder="Notes about this form..."
            onChange={(e) => onEditForm({ description: e.target.value })}
          />
        </label>

        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
          <div>
            <p className="font-medium">Show progress bar</p>
            <p className="text-[12px] text-ink-muted">Display a thin progress bar across the top of the screen.</p>
          </div>
          <Switch
            checked={st.show_progress_bar}
            onCheckedChange={(v) => onEditForm({ settings: { ...st, show_progress_bar: v } })}
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
          <div>
            <p className="font-medium">Show question numbers</p>
            <p className="text-[12px] text-ink-muted">Prefix each question title with its step number (1, 2, 3…).</p>
          </div>
          <Switch
            checked={st.show_question_numbers}
            onCheckedChange={(v) => onEditForm({ settings: { ...st, show_question_numbers: v } })}
          />
        </div>
      </section>

      {/* Welcome Screen */}
      <section className="space-y-4 rounded-card border border-border bg-bg p-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-[16px] font-semibold">Welcome screen</h3>
            <p className="text-[12px] text-ink-soft">Introduce your form before the first question appears.</p>
          </div>
          <Switch
            checked={ws.enabled}
            onCheckedChange={(v) => onEditForm({ welcome_screen: { ...ws, enabled: v } })}
          />
        </div>

        {ws.enabled && (
          <div className="space-y-4 border-t border-border pt-4">
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-ink-soft">Headline</span>
              <Input
                value={ws.title}
                placeholder={form.title || "Welcome"}
                onChange={(e) => onEditForm({ welcome_screen: { ...ws, title: e.target.value } })}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-ink-soft">Description</span>
              <Textarea
                className="min-h-[64px]"
                value={ws.description}
                placeholder="Takes about 2 minutes to complete."
                onChange={(e) => onEditForm({ welcome_screen: { ...ws, description: e.target.value } })}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[13px] font-medium text-ink-soft">Start button text</span>
              <Input
                className="max-w-[200px]"
                value={ws.button_text}
                placeholder="Start"
                onChange={(e) => onEditForm({ welcome_screen: { ...ws, button_text: e.target.value } })}
              />
            </label>
          </div>
        )}
      </section>

      {/* Thank-You Screen */}
      <section className="space-y-4 rounded-card border border-border bg-bg p-5">
        <div>
          <h3 className="text-[16px] font-semibold">Thank-you screen</h3>
          <p className="text-[12px] text-ink-soft">Shown after a respondent submits the form.</p>
        </div>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-medium text-ink-soft">Title</span>
          <Input
            value={ty.title}
            placeholder="Thanks for completing this form!"
            onChange={(e) => onEditForm({ thank_you_screen: { ...ty, title: e.target.value } })}
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[13px] font-medium text-ink-soft">Message</span>
          <Textarea
            className="min-h-[64px]"
            value={ty.message}
            placeholder="Your response has been recorded."
            onChange={(e) => onEditForm({ thank_you_screen: { ...ty, message: e.target.value } })}
          />
        </label>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-ink-soft">Action button text (optional)</span>
            <Input
              value={ty.button_text ?? ""}
              placeholder="Back to website"
              onChange={(e) =>
                onEditForm({ thank_you_screen: { ...ty, button_text: e.target.value || null } })
              }
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-[13px] font-medium text-ink-soft">Action button URL</span>
            <Input
              value={ty.button_url ?? ""}
              placeholder="https://example.com"
              onChange={(e) =>
                onEditForm({ thank_you_screen: { ...ty, button_url: e.target.value || null } })
              }
            />
          </label>
        </div>
      </section>
    </div>
  );
}
