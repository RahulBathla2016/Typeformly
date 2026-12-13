"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  Plus,
  Search,
  Moon,
  Sun,
  ArrowUpDown,
  FilePlus2,
  Blocks,
  Palette,
  FileText,
  Contact,
  Workflow,
  LineChart,
  LayoutTemplate,
  Sparkles,
  ChevronDown,
  ChevronUp,
  List,
  LayoutGrid,
  MoreHorizontal,
  UserPlus,
  HelpCircle,
  ExternalLink,
  Copy,
  Trash2,
  BarChart3,
  Pencil,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Pill } from "@/components/ui/pill";
import { FormCard } from "@/components/dashboard/form-card";
import { CreateFormModal } from "@/components/dashboard/create-form-modal";
import {
  dashboardApi,
  type FormSummary,
  type SortField,
} from "@/lib/dashboard-api";
import { cn } from "@/lib/utils";

const STATUS_TABS: { label: string; value: "" | "published" | "draft" }[] = [
  { label: "All", value: "" },
  { label: "Published", value: "published" },
  { label: "Drafts", value: "draft" },
];

const SORT_OPTIONS: { label: string; value: SortField }[] = [
  { label: "Date updated", value: "updated" },
  { label: "Date created", value: "created" },
  { label: "Title", value: "title" },
  { label: "Responses", value: "responses" },
];

const MODULE_TABS = [
  { id: "forms", label: "Forms", icon: FileText, active: true },
  { id: "contacts", label: "Contacts", icon: Contact, active: false },
  { id: "automations", label: "Automations", icon: Workflow, active: false },
  { id: "insights", label: "Insights", icon: LineChart, active: false },
  { id: "pages", label: "Pages", icon: LayoutTemplate, active: false },
  { id: "research", label: "Research Flow", icon: Sparkles, active: false },
] as const;

const ROW_ACCENTS = [
  "bg-[#4A6B5D] text-white",
  "bg-[#6E3D99] text-white",
  "bg-[#8B6B35] text-white",
  "bg-[#2F4F6F] text-white",
];

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Recently";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"" | "published" | "draft">("");
  const [sort, setSort] = useState<SortField>("updated");
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  const [profileOpen, setProfileOpen] = useState(false);
  const [privateOpen, setPrivateOpen] = useState(true);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [comingSoon, setComingSoon] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    function closeMenus() {
      setOpenMenuId(null);
      setProfileOpen(false);
    }
    window.addEventListener("click", closeMenus);
    return () => window.removeEventListener("click", closeMenus);
  }, []);

  const dark = mounted && resolvedTheme === "dark";
  const toggleDark = () => setTheme(dark ? "light" : "dark");

  const loadForms = useCallback(async () => {
    setLoading(true);
    try {
      const order = sort === "title" ? "asc" : "desc";
      const data = await dashboardApi.listForms({ q: query, status, sort, order });
      setForms(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to load forms");
    } finally {
      setLoading(false);
    }
  }, [query, status, sort]);

  useEffect(() => {
    const t = setTimeout(loadForms, query ? 200 : 0);
    return () => clearTimeout(t);
  }, [loadForms, query]);

  async function handleDuplicate(form: FormSummary) {
    try {
      const copy = await dashboardApi.duplicateForm(form.id);
      toast.success(`Duplicated "${form.title}"`, {
        action: {
          label: "Open",
          onClick: () => {
            window.location.href = `/forms/${copy.id}/edit`;
          },
        },
      });
      loadForms();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not duplicate form");
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await dashboardApi.deleteForm(deleteTarget.id);
      toast.success(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
      loadForms();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not delete form");
    } finally {
      setDeleting(false);
    }
  }

  const totalResponses = forms.reduce((acc, f) => acc + f.response_count, 0);
  const responseQuota = 1000;
  const quotaPct = Math.min(100, Math.round((totalResponses / responseQuota) * 100));

  return (
    <div className="flex min-h-screen w-full flex-col bg-bg-subtle text-ink">
      {/* 1. Full-Width Top Global Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-border bg-bg">
        <div className="flex h-16 w-full items-center justify-between px-6 lg:px-8">
          {/* Left: Clickable Typeformly Logo -> Landing Page */}
          <Link
            href="/"
            title="Go to Typeformly landing page"
            className="flex items-center gap-3 rounded-control px-1 py-1.5 text-[22px] font-bold tracking-tight text-ink transition-opacity hover:opacity-85"
          >
            <span className="flex h-10 items-center gap-1.5 rounded-[12px] bg-[#261E24] px-3 text-[#F6F2EE] shadow-2xs">
              <span className="h-5 w-1.5 rounded-[2px] bg-[#F6F2EE]" />
              <span className="h-5 w-5 rounded-full bg-[#F6F2EE]" />
            </span>
            <span>Typeformly</span>
          </Link>

          {/* Right: Integrations · Brand kit · View plans · Dark Mode · Clickable Website Logo to Landing Page */}
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={() => setComingSoon("Integrations & Webhooks")}
              className="hidden items-center gap-2 rounded-control px-3 py-2 text-[14px] font-medium text-ink-soft transition-colors hover:bg-bg-hover hover:text-ink sm:inline-flex"
            >
              <Blocks className="h-4 w-4" />
              <span>Integrations</span>
            </button>

            <Link
              href="/design"
              className="hidden items-center gap-2 rounded-control px-3 py-2 text-[14px] font-medium text-ink-soft transition-colors hover:bg-bg-hover hover:text-ink sm:inline-flex"
            >
              <Palette className="h-4 w-4" />
              <span>Brand kit</span>
            </Link>

            <button
              type="button"
              onClick={() => setComingSoon("Workspace Plans & Upgrades")}
              className="inline-flex h-9 items-center rounded-[8px] bg-[#2D6A54] px-4 text-[13px] font-semibold text-white shadow-2xs transition-colors hover:bg-[#245644]"
            >
              View plans
            </button>

            <button
              type="button"
              onClick={toggleDark}
              aria-label="Toggle theme"
              className="grid h-9 w-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-bg-hover hover:text-ink"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Link
              href="/"
              title="Back to landing page"
              className="grid h-9 w-9 place-items-center rounded-full text-ink-soft transition-colors hover:bg-bg-hover hover:text-ink"
            >
              <HelpCircle className="h-4 w-4" />
            </Link>

            {/* Profile Avatar with Menu (includes Landing Page link) */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-label="Profile menu"
                className="grid h-9 w-9 place-items-center rounded-full bg-[#D7EFE4] text-[13px] font-bold text-[#1F4A3A] ring-1 ring-border transition-transform hover:scale-105"
              >
                R
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 z-40 w-56 rounded-[12px] border border-border bg-bg p-1.5 text-[13px] shadow-xl">
                  <div className="px-2.5 py-2">
                    <div className="font-semibold text-ink">Rahul</div>
                    <div className="text-[12px] text-ink-soft">rahul@typeformly.app</div>
                  </div>
                  <div className="my-1 border-t border-border" />
                  <Link
                    href="/"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-ink hover:bg-bg-hover"
                  >
                    <span>Landing page</span>
                    <ExternalLink className="h-3.5 w-3.5 text-ink-soft" />
                  </Link>
                  <Link
                    href="/design"
                    onClick={() => setProfileOpen(false)}
                    className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-ink hover:bg-bg-hover"
                  >
                    <span>Design system</span>
                    <Palette className="h-3.5 w-3.5 text-ink-soft" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setComingSoon("Account & Profile Settings");
                    }}
                    className="flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-left text-ink hover:bg-bg-hover"
                  >
                    <span>Profile settings</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Secondary Horizontal Module Sub-Nav Bar */}
        <div className="flex h-14 w-full items-center gap-9 overflow-x-auto border-t border-border/70 px-6 lg:px-8">
          {MODULE_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  if (!tab.active) setComingSoon(`${tab.label} module`);
                }}
                className={cn(
                  "relative flex h-full shrink-0 items-center gap-2.5 text-[15px] font-medium transition-colors",
                  tab.active
                    ? "text-ink"
                    : "text-ink-soft hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {tab.active && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-ink" />
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* 3. Full-Viewport Body: 280px Sidebar + Edge-to-Edge Main Canvas */}
      <div className="flex flex-1 w-full">
        {/* Left Sidebar */}
        <aside className="hidden w-[280px] shrink-0 flex-col justify-between border-r border-border bg-bg p-5 md:flex">
          <div>
            <Button
              className="h-10 w-full justify-center rounded-[8px] text-[14px] font-semibold"
              iconLeft={<Plus className="h-4 w-4" />}
              onClick={() => setCreateOpen(true)}
            >
              Create form
            </Button>

            {/* Sidebar Inline Search */}
            <div className="relative mt-3.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="h-10 w-full rounded-[8px] border border-border bg-bg-subtle pl-9 pr-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-ink focus:bg-bg focus:outline-none"
              />
            </div>

            {/* Workspaces Tree */}
            <div className="mt-7">
              <div className="flex items-center justify-between px-1.5 text-[13px] font-semibold text-ink">
                <span className="flex items-center gap-2">
                  <LayoutTemplate className="h-4 w-4 text-ink-soft" />
                  Workspaces
                </span>
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  aria-label="New form in workspace"
                  className="grid h-6 w-6 place-items-center rounded-[6px] border border-border text-ink-soft hover:bg-bg-hover hover:text-ink"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPrivateOpen((v) => !v)}
                className="mt-3.5 flex w-full items-center justify-between px-1.5 py-1 text-[13px] font-medium text-ink-soft hover:text-ink"
              >
                <span>Private</span>
                {privateOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>

              {privateOpen && (
                <div className="mt-1.5 space-y-0.5">
                  <Link
                    href="/dashboard"
                    className="flex items-center justify-between rounded-[8px] bg-bg-hover px-3.5 py-2.5 text-[14px] font-medium text-ink"
                  >
                    <span>My workspace</span>
                    <span className="text-[13px] text-ink-soft">{forms.length}</span>
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Bottom Quota Only (AI Chatbot removed) */}
          <div className="border-t border-border pt-4">
            <div className="px-1">
              <div className="text-[13px] font-medium text-ink">Responses collected</div>
              <div className="mt-1 text-[13px] text-ink-soft">
                <span className="font-semibold text-ink">{totalResponses}</span> / {responseQuota}
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-bg-hover">
                <div
                  className="h-full rounded-full bg-[#2D6A54] transition-all"
                  style={{ width: `${Math.max(4, quotaPct)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => setComingSoon("Response Limit Upgrade")}
                className="mt-3.5 inline-flex h-8 items-center rounded-[6px] border border-border bg-bg px-3 text-[12px] font-medium text-ink transition-colors hover:bg-bg-hover"
              >
                Increase response limit
              </button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Canvas */}
        <main className="flex-1 px-8 py-9 lg:px-12">
          {/* Top Workspace Title Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <h1 className="text-[28px] font-semibold tracking-tight text-ink">
                My workspace
              </h1>
              <button
                type="button"
                onClick={() => setComingSoon("Workspace Invite & Roles")}
                className="inline-flex h-9 items-center gap-2 rounded-[8px] border border-border bg-bg px-3.5 text-[13px] font-medium text-ink transition-colors hover:bg-bg-hover"
              >
                <UserPlus className="h-4 w-4 text-ink-soft" />
                <span>Invite</span>
              </button>
            </div>

            {/* Right Controls: Status Filter + Sort + List/Grid Switcher */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1 rounded-[8px] border border-border bg-bg p-0.5">
                {STATUS_TABS.map((tab) => (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => setStatus(tab.value)}
                    className={cn(
                      "rounded-[6px] px-3 py-1.5 text-[13px] font-medium transition-colors",
                      status === tab.value
                        ? "bg-ink text-bg"
                        : "text-ink-soft hover:text-ink"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative flex items-center">
                <ArrowUpDown className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-ink-muted" />
                <select
                  aria-label="Sort forms"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortField)}
                  className="h-9 cursor-pointer rounded-[8px] border border-border bg-bg pl-8 pr-3.5 text-[13px] font-medium text-ink hover:border-ink-muted focus:border-accent focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center rounded-[8px] border border-border bg-bg p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3.5 text-[13px] font-medium transition-colors",
                    viewMode === "grid"
                      ? "bg-bg-hover text-ink"
                      : "text-ink-soft hover:text-ink"
                  )}
                >
                  <LayoutGrid className="h-4 w-4" />
                  <span>Grid</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3.5 text-[13px] font-medium transition-colors",
                    viewMode === "list"
                      ? "bg-bg-hover text-ink"
                      : "text-ink-soft hover:text-ink"
                  )}
                >
                  <List className="h-4 w-4" />
                  <span>List</span>
                </button>
              </div>
            </div>
          </div>

          {/* Forms List or Grid (Increased size for both) */}
          <div className="mt-8">
            {loading ? (
              <div className="space-y-3.5">
                {[0, 1, 2].map((n) => (
                  <div
                    key={n}
                    className="h-20 animate-pulse rounded-[14px] border border-border bg-bg"
                  />
                ))}
              </div>
            ) : forms.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-border bg-bg px-6 py-24 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent">
                  <FilePlus2 className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-[17px] font-semibold">
                  {query || status ? "No matching forms" : "No forms yet"}
                </h2>
                <p className="mt-1 max-w-sm text-[14px] text-ink-soft">
                  {query || status
                    ? "Try clearing your search or status filter."
                    : "Create your first form from scratch or pick a quick template."}
                </p>
                {!query && !status && (
                  <Button
                    className="mt-4"
                    iconLeft={<Plus className="h-4 w-4" />}
                    onClick={() => setCreateOpen(true)}
                  >
                    Create form
                  </Button>
                )}
              </div>
            ) : viewMode === "list" ? (
              <div className="w-full">
                {/* Table Column Headers */}
                <div className="hidden grid-cols-12 items-center px-7 pb-3.5 text-[13px] font-medium text-ink-soft md:grid">
                  <div className="col-span-5">Form</div>
                  <div className="col-span-1 text-center">Status</div>
                  <div className="col-span-1 text-center">Responses</div>
                  <div className="col-span-1 text-center">Questions</div>
                  <div className="col-span-2 text-center">Updated</div>
                  <div className="col-span-1 text-center">Integrations</div>
                  <div className="col-span-1 text-right" />
                </div>

                <div className="space-y-3.5">
                  {forms.map((form, i) => {
                    const accent = ROW_ACCENTS[i % ROW_ACCENTS.length];
                    return (
                      <div
                        key={form.id}
                        onClick={() => router.push(`/forms/${form.id}/edit`)}
                        className="group relative grid cursor-pointer grid-cols-1 items-center gap-3 rounded-[14px] border border-border bg-bg px-5 py-5 shadow-2xs transition-all hover:border-ink-muted/60 hover:shadow-md md:grid-cols-12 md:gap-0 md:px-7"
                      >
                        {/* Form Badge + Title */}
                        <div className="flex items-center gap-4 md:col-span-5">
                          <div
                            className={cn(
                              "grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-[15px] font-bold",
                              accent
                            )}
                          >
                            {form.title.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-[16px] font-medium text-ink group-hover:text-accent">
                              {form.title}
                            </div>
                            <div className="text-[12px] text-ink-soft md:hidden">
                              {form.response_count} responses · Updated {formatShortDate(form.updated_at)}
                            </div>
                          </div>
                        </div>

                        {/* Status */}
                        <div className="hidden justify-center md:col-span-1 md:flex">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-[12px] font-medium",
                              form.status === "published"
                                ? "bg-[#E3F5EC] text-[#1F5C43]"
                                : "bg-bg-hover text-ink-soft"
                            )}
                          >
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                form.status === "published" ? "bg-[#2D6A54]" : "bg-ink-muted"
                              )}
                            />
                            {form.status === "published" ? "Published" : "Draft"}
                          </span>
                        </div>

                        {/* Responses */}
                        <div className="hidden text-center text-[14px] font-medium text-ink md:col-span-1 md:block">
                          {form.response_count > 0 ? form.response_count : "—"}
                        </div>

                        {/* Questions */}
                        <div className="hidden text-center text-[14px] text-ink-soft md:col-span-1 md:block">
                          {form.question_count}
                        </div>

                        {/* Updated */}
                        <div className="hidden text-center text-[14px] text-ink-soft md:col-span-2 md:block">
                          {formatShortDate(form.updated_at)}
                        </div>

                        {/* Integrations icon */}
                        <div className="hidden justify-center md:col-span-1 md:flex">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setComingSoon("Form Integrations");
                            }}
                            title="Connect integrations"
                            className="grid h-8 w-8 place-items-center rounded-[8px] text-ink-soft hover:bg-bg-hover hover:text-ink"
                          >
                            <Blocks className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Actions Menu */}
                        <div
                          className="relative flex justify-end md:col-span-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            aria-label="Form options"
                            onClick={() =>
                              setOpenMenuId(openMenuId === form.id ? null : form.id)
                            }
                            className="grid h-9 w-9 place-items-center rounded-[8px] text-ink-soft transition-colors hover:bg-bg-hover hover:text-ink"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </button>

                          {openMenuId === form.id && (
                            <div className="absolute right-0 top-10 z-30 w-44 rounded-[12px] border border-border bg-bg p-1.5 text-[13px] shadow-xl">
                              <button
                                type="button"
                                onClick={() => router.push(`/forms/${form.id}/edit`)}
                                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-ink hover:bg-bg-hover"
                              >
                                <Pencil className="h-3.5 w-3.5 text-ink-soft" /> Edit form
                              </button>
                              <button
                                type="button"
                                onClick={() => router.push(`/forms/${form.id}/results`)}
                                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-ink hover:bg-bg-hover"
                              >
                                <BarChart3 className="h-3.5 w-3.5 text-ink-soft" /> Results
                              </button>
                              {form.status === "published" && (
                                <a
                                  href={`/f/${form.slug}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-ink hover:bg-bg-hover"
                                >
                                  <ExternalLink className="h-3.5 w-3.5 text-ink-soft" /> Open live
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  handleDuplicate(form);
                                }}
                                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-ink hover:bg-bg-hover"
                              >
                                <Copy className="h-3.5 w-3.5 text-ink-soft" /> Duplicate
                              </button>
                              <div className="my-1 border-t border-border" />
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  setDeleteTarget(form);
                                }}
                                className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-red-600 hover:bg-red-500/10"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {forms.map((form, i) => (
                  <div key={form.id} className="[&>div]:min-h-[248px]">
                    <FormCard
                      form={form}
                      index={i}
                      onDuplicate={handleDuplicate}
                      onRequestDelete={setDeleteTarget}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>

      <CreateFormModal open={createOpen} onOpenChange={setCreateOpen} />

      <Dialog
        open={Boolean(comingSoon)}
        onOpenChange={(o) => !o && setComingSoon(null)}
        title={comingSoon ?? "Coming Soon"}
        description="This workspace capability is on the Typeformly roadmap."
      >
        <div className="rounded-control border border-border bg-bg-subtle p-3.5 text-[13px] text-ink-soft">
          <Pill tone="blue" className="mb-2">Coming Soon</Pill>
          <p>
            You can create forms, configure logic jumps, publish live shareable links, and export CSV results right now.
          </p>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={() => setComingSoon(null)}>Got it</Button>
        </div>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && !deleting && setDeleteTarget(null)}
        title="Delete form?"
        description={`"${deleteTarget?.title ?? ""}" and its responses will be removed from your workspace.`}
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDeleteTarget(null)}
            disabled={deleting}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={deleting}
            onClick={confirmDelete}
          >
            Delete form
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
