import type { Config } from "tailwindcss";

const v = (name: string) => `var(--${name})`;

const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: v("ink"), soft: v("ink-soft"), muted: v("ink-muted") },
        bg: { DEFAULT: v("bg"), subtle: v("bg-subtle"), hover: v("bg-hover") },
        border: v("border"),
        accent: { DEFAULT: v("accent"), soft: v("accent-soft") },
        success: v("success"), danger: v("danger"), warning: v("warning"),
        pastel: { sand: "#F5E6D3", mint: "#D9E8E4", lilac: "#E3DDF3", blush: "#F8DAD3", sky: "#DCE8F5" },
        form: { bg: v("form-bg"), question: v("form-question"), answer: v("form-answer"),
                button: v("form-button-bg"), "button-text": v("form-button-text") },
      },
      fontFamily: { sans: v("font-ui"), form: v("font-form") },
      borderRadius: { control: "8px", card: "12px", modal: "16px", pill: "9999px" },
      boxShadow: {
        sm: "0 1px 2px rgba(0,0,0,.06)", md: "0 4px 16px rgba(0,0,0,.08)", lg: "0 12px 40px rgba(0,0,0,.12)",
      },
      transitionTimingFunction: { "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)", "in-out": "cubic-bezier(0.65, 0, 0.35, 1)" },
      transitionDuration: { micro: "120ms", fast: "200ms", base: "350ms", slow: "600ms" },
      keyframes: {
        "pop-in": { from: { opacity: "0", transform: "scale(0.96)" }, to: { opacity: "1", transform: "scale(1)" } },
        "pop-out": { from: { opacity: "1", transform: "scale(1)" }, to: { opacity: "0", transform: "scale(0.96)" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
      },
      animation: {
        "pop-in": "pop-in 200ms cubic-bezier(0.16,1,0.3,1)",
        "pop-out": "pop-out 120ms cubic-bezier(0.65,0,0.35,1) forwards",
        "fade-in": "fade-in 400ms cubic-bezier(0.16,1,0.3,1)",
      },
    },
  },
  plugins: [],
};
export default config;
