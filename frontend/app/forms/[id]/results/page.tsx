"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Pencil,
  Users,
  CheckCircle2,
  Clock,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import { SummaryTab } from "@/components/results/summary-tab";
import { ResponseDrawer } from "@/components/results/response-drawer";
import { api, type FormOut } from "@/lib/builder-api";
import {
  formatAnswerValue,
  formatDuration,
  resultsApi,
  type FormSummary,
  type ResponsePage,
} from "@/lib/results-api";
import { cn } from "@/lib/utils";

export default function ResultsPage() {
  const params = useParams<{ id: string }>();
  const formId = params.id;

  const [form, setForm] = useState<FormOut | null>(null);
  const [summary, setSummary] = useState<FormSummary | null>(null);
  const [pageData, setPageData] = useState<ResponsePage | null>(null);
  const [tab, setTab] = useState<"summary" | "responses">("summary");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"" | "completed" | "in_progress">("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [f, s, r] = await Promise.all([
        api.getForm(formId),
        resultsApi.getSummary(formId),
        resultsApi.listResponses(formId, { page, page_size: 20, status: statusFilter }),
      ]);
      setForm(f);
      setSummary(s);
      setPageData(r);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load results");
    } finally {
      setLoading(false);
    }
  }, [formId, page, statusFilter]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  function handleDeleted() {
    setSelectedId(null);
    loadAll();
  }

  const totalPages = pageData ? Math.max(1, Math.ceil(pageData.total / pageData.page_size)) : 1;
  const previewQuestions = form?.questions.slice(0, 4) ?? [];

  return (
    <div className="min-h-screen bg-bg-subtle text-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-10 border-b border-border bg-bg/90 px-6 py-3.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              aria-label="Back to dashboard"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-bg-hover hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[18px] font-semibold">
                  {form?.title ?? "Results"}
                </h1>
                {form && (
                  <Pill tone={form.status === "published" ? "green" : "gray"} dot>
                    {form.status === "published" ? "Published" : "Draft"}
                  </Pill>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href={`/forms/${formId}/edit`}>
              <Button size="sm" variant="secondary" iconLeft={<Pencil className="h-3.5 w-3.5" />}>
                Edit form
              </Button>
            </Link>
            {form?.status === "published" && (
              <a href={`/f/${form.slug}`} target="_blank" rel="noreferrer">
                <Button size="sm" variant="secondary" iconLeft={<ExternalLink className="h-3.5 w-3.5" />}>
                  Live form
                </Button>
              </a>
            )}
            <a href={resultsApi.csvUrl(formId)}>
              <Button size="sm" iconLeft={<Download className="h-3.5 w-3.5" />}>
                Export CSV
              </Button>
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6">
        {/* Metric Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-card border border-border bg-bg p-5 shadow-sm">
            <div className="flex items-center justify-between text-[13px] text-ink-soft">
              <span>Completed responses</span>
              <Users className="h-4 w-4 text-accent" />
            </div>
            <div className="mt-2 text-[28px] font-semibold tabular-nums">
              {summary?.total_responses ?? "—"}
            </div>
            <p className="mt-1 text-[12px] text-ink-muted">
              {summary ? `${summary.started_count} total starts` : ""}
            </p>
          </div>

          <div className="rounded-card border border-border bg-bg p-5 shadow-sm">
            <div className="flex items-center justify-between text-[13px] text-ink-soft">
              <span>Completion rate</span>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </div>
            <div className="mt-2 text-[28px] font-semibold tabular-nums">
              {summary ? `${Math.round(summary.completion_rate * 100)}%` : "—"}
            </div>
            <p className="mt-1 text-[12px] text-ink-muted">Completed vs. started</p>
          </div>

          <div className="rounded-card border border-border bg-bg p-5 shadow-sm">
            <div className="flex items-center justify-between text-[13px] text-ink-soft">
              <span>Avg. completion time</span>
              <Clock className="h-4 w-4 text-warning" />
            </div>
            <div className="mt-2 text-[28px] font-semibold tabular-nums">
              {summary ? formatDuration(summary.avg_duration_seconds) : "—"}
            </div>
            <p className="mt-1 text-[12px] text-ink-muted">Across submitted responses</p>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="mt-6 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-1 rounded-control border border-border bg-bg p-1">
            <button
              type="button"
              onClick={() => setTab("summary")}
              className={cn(
                "rounded-control px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                tab === "summary" ? "bg-ink text-bg" : "text-ink-soft hover:text-ink"
              )}
            >
              Summary
            </button>
            <button
              type="button"
              onClick={() => setTab("responses")}
              className={cn(
                "rounded-control px-3.5 py-1.5 text-[13px] font-medium transition-colors",
                tab === "responses" ? "bg-ink text-bg" : "text-ink-soft hover:text-ink"
              )}
            >
              Responses {pageData ? `(${pageData.total})` : ""}
            </button>
          </div>

          {tab === "responses" && (
            <select
              aria-label="Filter responses by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as "" | "completed" | "in_progress");
                setPage(1);
              }}
              className="h-9 rounded-control border border-border bg-bg px-3 text-[13px] font-medium text-ink shadow-sm"
            >
              <option value="">All statuses</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In progress</option>
            </select>
          )}
        </div>

        {/* Content */}
        {loading && !summary ? (
          <div className="space-y-4">
            {[0, 1, 2].map((n) => (
              <div key={n} className="h-40 animate-pulse rounded-card border border-border bg-bg" />
            ))}
          </div>
        ) : tab === "summary" && summary ? (
          <SummaryTab summary={summary} onSelectResponse={setSelectedId} />
        ) : pageData && pageData.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-border bg-bg px-6 py-16 text-center">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-bg-subtle text-ink-muted">
              <Inbox className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-[16px] font-semibold">No responses yet</h2>
            <p className="mt-1 max-w-sm text-[13px] text-ink-soft">
              Share your published form link to start collecting answers.
            </p>
          </div>
        ) : pageData ? (
          <div className="overflow-hidden rounded-card border border-border bg-bg shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-border bg-bg-subtle text-[12px] font-medium text-ink-soft">
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Duration</th>
                    {previewQuestions.map((q) => (
                      <th key={q.id} className="max-w-[200px] truncate px-4 py-3">
                        {q.title || "Untitled"}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pageData.items.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.id)}
                      className="cursor-pointer transition-colors hover:bg-bg-hover"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <Pill tone={row.status === "completed" ? "green" : "amber"} dot>
                          {row.status === "completed" ? "Completed" : "In progress"}
                        </Pill>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-soft">
                        {row.submitted_at
                          ? new Date(row.submitted_at).toLocaleString()
                          : new Date(row.started_at).toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink-soft">
                        {formatDuration(row.duration_seconds)}
                      </td>
                      {previewQuestions.map((q) => (
                        <td
                          key={q.id}
                          className="max-w-[220px] truncate px-4 py-3 text-ink"
                        >
                          {formatAnswerValue(row.answers[q.id])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-[13px] text-ink-soft">
                <span>
                  Page {pageData.page} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    iconLeft={<ChevronLeft className="h-4 w-4" />}
                  >
                    Previous
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    iconRight={<ChevronRight className="h-4 w-4" />}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </main>

      <ResponseDrawer
        responseId={selectedId}
        onClose={() => setSelectedId(null)}
        onNavigate={setSelectedId}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
