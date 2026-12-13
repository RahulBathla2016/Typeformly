"use client";
import { useReducedMotion } from "framer-motion";
import { fadeVariants, questionVariants } from "@/lib/motion";

/** Returns variants that respect prefers-reduced-motion (falls back to simple fades). */
export function useMotion() {
  const reduced = !!useReducedMotion();
  return { reduced, questionVariants: reduced ? fadeVariants : questionVariants };
}
