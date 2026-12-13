import { cn } from "@/lib/utils";

const tones = {
  gray: "bg-bg-hover text-ink-soft", green: "bg-success/15 text-success", blue: "bg-accent-soft text-accent",
  red: "bg-danger/15 text-danger", amber: "bg-warning/20 text-warning",
} as const;

export function Pill({ tone = "gray", dot, className, children }: { tone?: keyof typeof tones; dot?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-[12px] font-medium", tones[tone], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-pill bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <kbd className={cn("inline-grid h-5 min-w-5 place-items-center rounded border border-border bg-bg px-1 font-sans text-[11px] font-semibold text-ink-soft shadow-sm", className)}>{children}</kbd>;
}
