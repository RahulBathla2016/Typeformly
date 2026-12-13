"use client";
import * as D from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { duration, modal } from "@/lib/motion";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children?: React.ReactNode; className?: string }

/** Animated modal: overlay fades, panel scales/rises. Radix handles focus trap, Esc and aria. */
export function Dialog({ open, onOpenChange, title, description, children, className }: Props) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <D.Portal forceMount>
            <D.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: duration.fast }} />
            </D.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
              <D.Content asChild forceMount>
                <motion.div variants={modal} initial="initial" animate="animate" exit="exit"
                  className={cn("pointer-events-auto relative w-full max-w-md rounded-modal bg-bg p-6 shadow-lg", className)}>
                  <D.Title className="text-[18px] font-semibold">{title}</D.Title>
                  {description ? <D.Description className="mt-1 text-ink-soft">{description}</D.Description>
                    : <D.Description className="sr-only">{title}</D.Description>}
                  <div className="mt-4">{children}</div>
                  <D.Close aria-label="Close" className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-control text-ink-soft hover:bg-bg-hover">
                    <X className="h-4 w-4" />
                  </D.Close>
                </motion.div>
              </D.Content>
            </div>
          </D.Portal>
        )}
      </AnimatePresence>
    </D.Root>
  );
}
