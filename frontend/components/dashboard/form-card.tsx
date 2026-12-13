"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  MoreHorizontal,
  Pencil,
  ExternalLink,
  Copy,
  Trash2,
  BarChart3,
  Link2,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { Pill } from "@/components/ui/pill";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/menus";
import { type FormSummary } from "@/lib/dashboard-api";
import { easeOutExpo } from "@/lib/motion";

const PASTELS = [
  "var(--pastel-1)",
  "var(--pastel-2)",
  "var(--pastel-3)",
  "var(--pastel-4)",
  "var(--pastel-5)",
];

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

interface Props {
  form: FormSummary;
  index: number;
  onDuplicate: (form: FormSummary) => void;
  onRequestDelete: (form: FormSummary) => void;
}

export function FormCard({ form, index, onDuplicate, onRequestDelete }: Props) {
  const accentBg = PASTELS[index % PASTELS.length];
  const isPublished = form.status === "published";

  function copyPublicLink() {
    const url = `${window.location.origin}/f/${form.slug}`;
    navigator.clipboard.writeText(url);
    toast.success("Public link copied");
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: easeOutExpo, delay: Math.min(index * 0.04, 0.24) }}
      className="group relative flex flex-col justify-between rounded-card border border-border bg-bg shadow-sm transition-shadow hover:shadow-md"
    >
      {/* Top clickable preview band */}
      <Link href={`/forms/${form.id}/edit`} className="block focus-visible:rounded-t-card">
        <div
          className="relative flex h-28 flex-col justify-between rounded-t-card p-4 transition-opacity group-hover:opacity-95"
          style={{ background: accentBg }}
        >
          <div className="flex items-center justify-between">
            <Pill tone={isPublished ? "green" : "gray"} dot className="bg-bg/90 backdrop-blur-xs">
              {isPublished ? "Published" : "Draft"}
            </Pill>
            <span className="rounded-pill bg-black/10 px-2 py-0.5 text-[11px] font-medium text-[#262627]">
              {form.question_count} {form.question_count === 1 ? "question" : "questions"}
            </span>
          </div>

          <p className="line-clamp-2 text-[13px] font-medium text-[#262627]/80">
            {form.first_question ? form.first_question.title || "Untitled question" : "No questions yet"}
          </p>
        </div>
      </Link>

      {/* Body & footer */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/forms/${form.id}/edit`} className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold text-ink group-hover:text-accent">
              {form.title}
            </h3>
            <p className="mt-0.5 truncate text-[12px] text-ink-soft">
              Updated {formatRelative(form.updated_at)}
            </p>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Form actions"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-control text-ink-soft transition-colors hover:bg-bg-hover hover:text-ink"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/forms/${form.id}/edit`}>
                  <Pencil className="h-4 w-4" /> Edit form
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/forms/${form.id}/results`}>
                  <BarChart3 className="h-4 w-4" /> View results
                </Link>
              </DropdownMenuItem>
              {isPublished && (
                <>
                  <DropdownMenuItem asChild>
                    <a href={`/f/${form.slug}`} target="_blank" rel="noreferrer">
                      <ExternalLink className="h-4 w-4" /> Open live form
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={copyPublicLink}>
                    <Link2 className="h-4 w-4" /> Copy link
                  </DropdownMenuItem>
                </>
              )}
              <DropdownMenuItem onSelect={() => onDuplicate(form)}>
                <Copy className="h-4 w-4" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem danger onSelect={() => onRequestDelete(form)}>
                <Trash2 className="h-4 w-4" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[12px] text-ink-soft">
          <Link
            href={`/forms/${form.id}/results`}
            className="inline-flex items-center gap-1.5 font-medium hover:text-ink"
          >
            <FileText className="h-3.5 w-3.5 text-ink-muted" />
            <span>
              {form.response_count} {form.response_count === 1 ? "response" : "responses"}
            </span>
          </Link>

          <Link
            href={`/forms/${form.id}/edit`}
            className="font-medium text-accent opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
          >
            Edit →
          </Link>
        </div>
      </div>
    </motion.div>
  );
}
