"use client";
import { Toaster as Sonner } from "sonner";

/** Dark pill, bottom-center, slides up. Use `toast()` from "sonner" anywhere. */
export function Toaster() {
  return (
    <Sonner position="bottom-center" duration={4000} gap={8}
      toastOptions={{ unstyled: true, classNames: {
        toast: "flex items-center gap-3 rounded-pill bg-[#262627] px-4 py-2.5 text-[14px] text-white shadow-lg",
        actionButton: "rounded-pill bg-white/15 px-3 py-1 text-[13px] font-medium hover:bg-white/25",
        title: "font-medium", description: "text-white/70",
      } }} />
  );
}
