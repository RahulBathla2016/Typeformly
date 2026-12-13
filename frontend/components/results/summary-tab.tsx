"use client";

import { motion } from "framer-motion";
import { Star, Hash, MessageSquareText } from "lucide-react";
import { Pill } from "@/components/ui/pill";
import {
  formatAnswerValue,
  type FormSummary,
  type OptionStat,
  type QuestionSummary,
} from "@/lib/results-api";
import { easeOutExpo } from "@/lib/motion";

function BarList({ items }: { items: OptionStat[] }) {
  return (
    <div className="mt-4 space-y-3">
      {items.map((opt, idx) => (
        <div key={opt.id}>
          <div className="mb-1 flex items-center justify-between text-[13px]">
            <span className="font-medium text-ink">{opt.label}</span>
            <span className="tabular-nums text-ink-soft">
              {opt.count} <span className="text-ink-muted">({opt.percentage}%)</span>
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-pill bg-bg-subtle">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(opt.percentage, 100)}%` }}
              transition={{ duration: 0.5, ease: easeOutExpo, delay: Math.min(idx * 0.05, 0.3) }}
              className="h-full rounded-pill bg-accent"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function QuestionCard({
  q,
  index,
  onSelectResponse,
}: {
  q: QuestionSummary;
  index: number;
  onSelectResponse: (id: string) => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: easeOutExpo, delay: Math.min(index * 0.04, 0.25) }}
      className="rounded-card border border-border bg-bg p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-accent">Q{index + 1}</span>
            <Pill tone="gray">{q.type.replace("_", " ")}</Pill>
          </div>
          <h3 className="mt-1 text-[16px] font-semibold text-ink">
            {q.title || "Untitled question"}
          </h3>
        </div>
        <span className="text-[12px] font-medium text-ink-soft">
          {q.answered_count} {q.answered_count === 1 ? "answer" : "answers"}
        </span>
      </div>

      {/* Choice or Yes/No bars */}
      {q.options && (
        q.options.length > 0 ? (
          <BarList items={q.options} />
        ) : (
          <p className="mt-4 text-[13px] text-ink-muted">No options configured.</p>
        )
      )}

      {/* Rating distribution */}
      {q.distribution && (
        <div className="mt-4">
          {q.average !== null && (
            <div className="mb-4 inline-flex items-center gap-2 rounded-control bg-accent-soft/60 px-3 py-1.5 text-[13px] font-medium text-accent">
              <Star className="h-4 w-4 fill-current" />
              <span>Average rating: {q.average}</span>
            </div>
          )}
          <BarList
            items={q.distribution.map((d) => ({
              ...d,
              label: `${d.label} ${Number(d.label) === 1 ? "star" : "stars"}`,
            }))}
          />
        </div>
      )}

      {/* Number stats + latest answers */}
      {!q.options && !q.distribution && (
        <div className="mt-4 space-y-3">
          {q.type === "number" && q.average !== null && (
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-1.5 rounded-control bg-bg-subtle px-3 py-1.5 text-[13px]">
                <Hash className="h-3.5 w-3.5 text-ink-muted" />
                <span className="text-ink-soft">Avg:</span>
                <span className="font-semibold text-ink">{q.average}</span>
              </div>
              {q.min !== null && (
                <div className="rounded-control bg-bg-subtle px-3 py-1.5 text-[13px]">
                  <span className="text-ink-soft">Min:</span>{" "}
                  <span className="font-semibold text-ink">{q.min}</span>
                </div>
              )}
              {q.max !== null && (
                <div className="rounded-control bg-bg-subtle px-3 py-1.5 text-[13px]">
                  <span className="text-ink-soft">Max:</span>{" "}
                  <span className="font-semibold text-ink">{q.max}</span>
                </div>
              )}
            </div>
          )}

          {q.latest && q.latest.length > 0 ? (
            <div className="divide-y divide-border rounded-control border border-border">
              {q.latest.map((item, idx) => (
                <button
                  key={`${item.response_id}-${idx}`}
                  type="button"
                  onClick={() => onSelectResponse(item.response_id)}
                  className="flex w-full items-center justify-between gap-4 px-3.5 py-2.5 text-left text-[13px] transition-colors hover:bg-bg-hover"
                >
                  <span className="line-clamp-2 text-ink">
                    {formatAnswerValue(item.value)}
                  </span>
                  <span className="shrink-0 text-[11px] text-ink-muted">
                    {item.submitted_at
                      ? new Date(item.submitted_at).toLocaleDateString()
                      : "In progress"}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[13px] text-ink-muted">
              <MessageSquareText className="h-4 w-4" />
              <span>No responses for this question yet.</span>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}

export function SummaryTab({
  summary,
  onSelectResponse,
}: {
  summary: FormSummary;
  onSelectResponse: (id: string) => void;
}) {
  if (summary.questions.length === 0) {
    return (
      <div className="rounded-card border border-dashed border-border bg-bg p-12 text-center text-[13px] text-ink-soft">
        This form has no questions yet.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {summary.questions.map((q, i) => (
        <QuestionCard
          key={q.question_id}
          q={q}
          index={i}
          onSelectResponse={onSelectResponse}
        />
      ))}
    </div>
  );
}
