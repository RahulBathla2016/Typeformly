import type { CSSProperties } from "react";

export interface FormThemeColors { background: string; question: string; answer: string; button_bg: string; button_text: string }
export interface FormTheme { name: string; colors: FormThemeColors; font?: string; background?: { type?: "color" | "gradient" | "image"; value?: string } }

/** Mirrors the presets seeded by the backend (services/bootstrap.py). */
export const PRESET_THEMES: FormTheme[] = [
  { name: "Classic Blue", colors: { background: "#FFFFFF", question: "#262627", answer: "#0445AF", button_bg: "#0445AF", button_text: "#FFFFFF" } },
  { name: "Midnight", colors: { background: "#14151A", question: "#F4F4F5", answer: "#8AB4FF", button_bg: "#8AB4FF", button_text: "#14151A" } },
  { name: "Sand", colors: { background: "#F5EBDD", question: "#3B2F23", answer: "#9A5B1F", button_bg: "#9A5B1F", button_text: "#FFFFFF" } },
  { name: "Forest", colors: { background: "#0F2A22", question: "#EAF4EE", answer: "#7FD1A8", button_bg: "#7FD1A8", button_text: "#0F2A22" } },
  { name: "Blush", colors: { background: "#FBE9E7", question: "#4A2B2B", answer: "#C2410C", button_bg: "#C2410C", button_text: "#FFFFFF" } },
];

/** Turn a theme (preset or API theme) into CSS variables; apply as `style` on `.form-root`. */
export function themeVars(theme?: Partial<FormTheme> | null): CSSProperties {
  const c = theme?.colors;
  if (!c) return {};
  const bg = theme?.background;
  const vars: Record<string, string> = {
    "--form-bg": c.background, "--form-question": c.question, "--form-answer": c.answer,
    "--form-button-bg": c.button_bg, "--form-button-text": c.button_text,
  };
  if (theme?.font) vars["--form-font"] = `"${theme.font}", var(--font-form)`;
  const style: Record<string, string> = { ...vars };
  if (bg?.type === "gradient" && bg.value) style.background = bg.value;
  if (bg?.type === "image" && bg.value) Object.assign(style, { backgroundImage: `url(${bg.value})`, backgroundSize: "cover", backgroundPosition: "center" });
  return style as CSSProperties;
}
