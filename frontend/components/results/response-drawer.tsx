"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, Trash2, Clock, Monitor } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/ui/pill";
import {
  formatAnswerValue,
  formatDuration,
  resultsApi,
  type ResponseDetail,
} from "@/lib/results-api";
import { duration, easeOutExpo } from "@/lib/motion";

interface Props {
  responseId: string | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
  onDeleted: (id: string) => void;
}

export function ResponseDrawer({ responseId, onClose, onNavigate, onDeleted }: Props) {
  const [detail, setDetail] = useState<ResponseDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!responseId) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    resultsApi
      .getResponse(responseId)
      .then((d) => {
        if (!cancelled) setDetail(d);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast.error(err instanceof Error ? err.message : "Could not load response");
          onClose();
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [responseId, onClose]);

  useEffect(() => {
    if (!responseId) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && detail?.prev_id) onNavigate(detail.prev_id);
      if (e.key === "ArrowRight" && detail?.next_id) onNavigate(detail.next_id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [responseId, detail, onClose, onNavigate]);

  async function handleDelete() {
    if (!detail || deleting) return;
    setDeleting(true);
    try {
      await resultsApi.deleteResponse(detail.id);
      toast.success("Response deleted");
      onDeleted(detail.id);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not delete response");
      setDeleting(false);
    }
  }

  return (
    <AnimatePresence>
      {responseId && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: duration.fast }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.32, ease: easeOutExpo }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-bg shadow-xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!detail?.prev_id || loading}
                  onClick={() => detail?.prev_id && onNavigate(detail.prev_id)}
                  aria-label="Previous response"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={!detail?.next_id || loading}
                  onClick={() => detail?.next_id && onNavigate(detail.next_id)}
                  aria-label="Next response"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <span className="ml-1 text-[12px] text-ink-muted">Use ← → keys</span>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-danger hover:bg-danger/10 hover:text-danger"
                  loading={deleting}
                  disabled={!detail || loading}
                  onClick={handleDelete}
                  iconLeft={<Trash2 className="h-3.5 w-3.5" />}
                >
                  Delete
                </Button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close drawer"
                  className="grid h-8 w-8 place-items-center rounded-control text-ink-soft hover:bg-bg-hover"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {loading || !detail ? (
                <div className="space-y-4">
                  {[0, 1, 2, 3].map((n) => (
                    <div key={n} className="h-16 animate-pulse rounded-control bg-bg-subtle" />
                  ))}
                </div>
              ) : (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-border bg-bg-subtle p-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Pill tone={detail.status === "completed" ? "green" : "amber"} dot>
                          {detail.status === "completed" ? "Completed" : "In progress"}
                        </Pill>
                        <span className="font-mono text-[11px] text-ink-muted">
                          #{detail.id.slice(0, 8)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] text-ink-soft">
                        {detail.submitted_at
                          ? `Submitted ${new Date(detail.submitted_at).toLocaleString()}`
                          : `Started ${new Date(detail.started_at).toLocaleString()}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-ink-soft">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{formatDuration(detail.duration_seconds)}</span>
                    </div>
                  </div>

                  {detail.user_agent && (
                    <div className="mt-3 flex items-center gap-2 truncate text-[11px] text-ink-muted">
                      <Monitor className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{detail.user_agent}</span>
                    </div>
                  )}

                  <div className="mt-6 space-y-5">
                    {detail.items.map((item, idx) => (
                      <div key={item.question_id} className="border-b border-border pb-4 last:border-0">
                        <div className="text-[12px] font-medium text-ink-soft">
                          {idx + 1}. {item.title || "Untitled question"}
                        </div>
                        <div className="mt-1 whitespace-pre-wrap text-[14px] font-medium text-ink">
                          {formatAnswerValue(item.value)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
