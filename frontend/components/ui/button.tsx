"use client";
import { forwardRef, type ReactNode } from "react";
import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { press } from "@/lib/motion";

const variants = {
  primary: "bg-ink text-bg hover:opacity-90 shadow-sm",
  secondary: "bg-bg text-ink border border-border hover:bg-bg-hover shadow-sm",
  ghost: "bg-transparent text-ink-soft hover:bg-bg-hover hover:text-ink",
  danger: "bg-danger text-white hover:opacity-90 shadow-sm",
  form: "bg-form-button text-form-button-text hover:brightness-90 shadow-sm font-form",
} as const;
const sizes = { sm: "h-8 px-3 text-[13px]", md: "h-9 px-4", lg: "h-12 px-6 text-[20px]" } as const;

export interface ButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  variant?: keyof typeof variants; size?: keyof typeof sizes; loading?: boolean; children?: ReactNode;
  iconLeft?: ReactNode; iconRight?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading, disabled, className, children, iconLeft, iconRight, ...props }, ref) {
  const reduced = useReducedMotion();
  return (
    <motion.button
      ref={ref} disabled={disabled || loading} aria-busy={loading || undefined}
      {...(reduced || disabled || loading ? {} : press)}
      className={cn("inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-medium",
        "transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-50", variants[variant], sizes[size], className)}
      {...props}>
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : iconLeft}
      {children}
      {!loading && iconRight}
    </motion.button>
  );
});
