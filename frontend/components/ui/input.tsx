import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const base = "w-full rounded-control border border-border bg-bg px-3 text-ink placeholder:text-ink-muted shadow-sm " +
  "transition-[border-color,box-shadow] duration-fast hover:border-ink-muted focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-soft)] " +
  "focus-visible:outline-none disabled:opacity-50";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input({ className, ...p }, ref) {
  return <input ref={ref} className={cn(base, "h-9", className)} {...p} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea({ className, ...p }, ref) {
  return <textarea ref={ref} className={cn(base, "min-h-[80px] py-2", className)} {...p} />;
});
