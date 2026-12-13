/** Central motion language. Import from here; never hardcode easings/durations in components. */
import type { Transition, Variants } from "framer-motion";

export const easeOutExpo = [0.16, 1, 0.3, 1] as const;
export const easeInOut = [0.65, 0, 0.35, 1] as const;

export const duration = { micro: 0.12, fast: 0.2, base: 0.35, slow: 0.6 } as const;

export const spring: Transition = { type: "spring", stiffness: 380, damping: 32 };

/** Stagger offsets (seconds) for a question's entrance: title → description → input → actions. */
export const enterDelay = { title: 0, description: 0.06, input: 0.12, actions: 0.2 } as const;
export const choiceStagger = 0.04;

/** Direction: 1 = moving forward (next), -1 = backward. Outgoing slides up 40px, incoming rises from +60px. */
export const questionVariants: Variants = {
  initial: (dir: 1 | -1 = 1) => ({ opacity: 0, y: 60 * dir }),
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: easeOutExpo } },
  exit: (dir: 1 | -1 = 1) => ({ opacity: 0, y: -40 * dir, transition: { duration: 0.25, ease: easeInOut } }),
};

/** Reduced-motion fallback: plain crossfade. */
export const fadeVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: duration.fast } },
  exit: { opacity: 0, transition: { duration: duration.micro } },
};

/** Staggered child entrance; spread onto a motion element. */
export const enter = (delay = 0, reduced = false) => ({
  initial: { opacity: 0, y: reduced ? 0 : 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.45, ease: easeOutExpo, delay } },
});

export const shake = { x: [0, -8, 8, -6, 6, 0], transition: { duration: 0.35 } };

export const errorPill: Variants = {
  initial: { opacity: 0, y: -8, height: 0 },
  animate: { opacity: 1, y: 0, height: "auto", transition: { duration: duration.fast, ease: easeOutExpo } },
  exit: { opacity: 0, y: -4, height: 0, transition: { duration: duration.micro } },
};

export const pop: Variants = {
  initial: { scale: 0, opacity: 0 },
  animate: { scale: 1, opacity: 1, transition: { type: "spring", stiffness: 520, damping: 24 } },
  exit: { scale: 0, opacity: 0, transition: { duration: duration.micro } },
};

export const press = { whileHover: { y: -1 }, whileTap: { scale: 0.97 }, transition: { duration: duration.micro } };

export const modal: Variants = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: duration.base, ease: easeOutExpo } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: duration.micro } },
};
