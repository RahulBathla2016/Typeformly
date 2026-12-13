"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  FileText,
  Mail,
  Mic,
  MousePointer2,
  Pause,
  Play,
  Send,
  Sparkles,
  UserPlus,
  Video,
  Smile,
} from "lucide-react";
import { easeOutExpo } from "@/lib/motion";

const SHOWCASE_MODES = [
  {
    id: "forms",
    eyebrow: "ASK",
    label: "Intelligent Forms",
    badge: null,
    desc: "Build forms that adapt to every respondent and then analyze your data for rich insights.",
  },
  {
    id: "growth",
    eyebrow: "ACT",
    label: "Growth Flow",
    badge: "NEW",
    desc: "Convert and keep customers with automated AI segmentation and follow-ups.",
  },
  {
    id: "research",
    eyebrow: "LEARN",
    label: "Research Flow",
    badge: "NEW",
    desc: "Make confident business decisions fast with AI-moderated studies and automated reports.",
  },
] as const;

type ModeId = (typeof SHOWCASE_MODES)[number]["id"];

const CYCLE_MS = 8000;
const PROMPT_TEXT = "Help me build a lead gen form for my fitness studio, FitCo";

export function HeroShowcaseStage({
  onLaunchTemplate,
}: {
  onLaunchTemplate: (template: "feedback" | "contact" | "quiz", title: string) => void;
}) {
  const [mode, setMode] = useState<ModeId>("forms");
  const [paused, setPaused] = useState(false);
  const [beat, setBeat] = useState(0);
  const [typedLen, setTypedLen] = useState(0);

  // Auto-cycle across ASK -> ACT -> LEARN
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setMode((prev) => {
        const idx = SHOWCASE_MODES.findIndex((m) => m.id === prev);
        return SHOWCASE_MODES[(idx + 1) % SHOWCASE_MODES.length].id;
      });
    }, CYCLE_MS);
    return () => clearInterval(timer);
  }, [paused, mode]);

  // 4 sub-beats per 8s reel (every 2.0s)
  useEffect(() => {
    setBeat(0);
    if (paused) return;
    const interval = setInterval(() => {
      setBeat((b) => (b + 1) % 4);
    }, 2000);
    return () => clearInterval(interval);
  }, [mode, paused]);

  // Typewriter effect during ASK beat 0 & 1
  useEffect(() => {
    if (mode !== "forms") {
      setTypedLen(0);
      return;
    }
    if (beat >= 2) {
      setTypedLen(PROMPT_TEXT.length);
      return;
    }
    setTypedLen(0);
    const typer = setInterval(() => {
      setTypedLen((len) => (len < PROMPT_TEXT.length ? len + 2 : PROMPT_TEXT.length));
    }, 45);
    return () => clearInterval(typer);
  }, [mode, beat]);

  return (
    <div
      className="mt-11 w-full text-left"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 3-Card Mode Selector Row with Live Progress Bars */}
      <div className="grid grid-cols-1 gap-5 text-left sm:grid-cols-3">
        {SHOWCASE_MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`flex flex-col justify-between rounded-[18px] border p-7 text-left transition-all sm:p-8 ${
                active
                  ? "border-[#D8B4FE]/65 bg-gradient-to-b from-[#9B5DE5]/22 to-[#F6F2EE]/[0.05] shadow-[0_0_42px_-8px_rgba(168,85,247,0.55)]"
                  : "border-[#F6F2EE]/12 bg-[#F6F2EE]/[0.025] hover:border-[#F6F2EE]/25 hover:bg-[#F6F2EE]/[0.05]"
              }`}
            >
              <div>
                <div className="text-[12px] font-semibold uppercase tracking-[0.14em] text-[#E5DDD7]/80">
                  {m.eyebrow}
                </div>
                <div className="mt-2.5 flex items-center gap-3">
                  <span className="text-[21px] font-semibold tracking-tight text-[#F6F2EE] sm:text-[23px]">
                    {m.label}
                  </span>
                  {m.badge && (
                    <span className="rounded-pill bg-[#9B5DE5] px-3 py-0.5 text-[11px] font-bold tracking-wider text-white shadow-[0_0_18px_rgba(155,93,229,0.9)]">
                      {m.badge}
                    </span>
                  )}
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-[#E5DDD7]/80">{m.desc}</p>
              </div>

              {/* Animated Timeline Progress Bar */}
              <div className="mt-6 h-[3px] w-full overflow-hidden rounded-full bg-[#F6F2EE]/12">
                {active && (
                  <motion.div
                    key={`${m.id}-${paused ? "paused" : "run"}`}
                    initial={{ width: "0%" }}
                    animate={{ width: paused ? "65%" : "100%" }}
                    transition={{
                      duration: paused ? 0.3 : CYCLE_MS / 1000,
                      ease: "linear",
                    }}
                    className="h-full rounded-full bg-[#C084FC]"
                  />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Glowing Purple Aura Cinema Stage (matches video_1.mov 1:1) */}
      <div
        className="relative mt-5 flex min-h-[470px] items-center justify-center overflow-hidden rounded-[24px] border border-[#F6F2EE]/15 p-6 shadow-2xl sm:min-h-[520px] sm:p-10"
        style={{
          background:
            "radial-gradient(115% 110% at 86% 78%, #D8B4FE 0%, #9333EA 28%, #4A2559 60%, #261E24 100%)",
        }}
      >
        {/* Subtle Play/Pause Control */}
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Play animation" : "Pause animation"}
          className="absolute right-6 top-6 z-30 inline-flex items-center gap-1.5 rounded-pill border border-white/20 bg-black/35 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md transition-colors hover:bg-black/55"
        >
          {paused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
          <span>{paused ? "Paused" : "Playing"}</span>
        </button>

        <AnimatePresence mode="wait">
          {/* =================================================================
              SCENE 1: ASK (Intelligent Forms) — AI Prompt -> Floating Brand Cards -> FitCo Form
             ================================================================= */}
          {mode === "forms" && (
            <motion.div
              key="forms"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="relative flex w-full items-center justify-center"
            >
              {beat < 2 ? (
                <div className="relative flex w-full max-w-4xl items-center justify-center py-10">
                  {/* Top-left floating FitCo dark brand preview card */}
                  <motion.div
                    initial={{ opacity: 0, x: -30, y: -15, rotate: -6 }}
                    animate={{
                      opacity: beat >= 1 ? 1 : 0.35,
                      x: beat >= 1 ? 0 : -20,
                      y: beat >= 1 ? 0 : -10,
                      rotate: -5,
                    }}
                    transition={{ duration: 0.6, ease: easeOutExpo }}
                    className="absolute -top-6 left-2 hidden w-56 overflow-hidden rounded-[14px] border border-white/25 bg-[#2A221E]/90 p-4 text-white shadow-2xl backdrop-blur-md sm:block"
                  >
                    <div className="flex items-center justify-between text-[10px] text-white/60">
                      <span>About · Pricing</span>
                      <span className="font-bold text-white">FitCo</span>
                      <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9px]">Sign up</span>
                    </div>
                    <div className="mt-5 h-16 rounded-[8px] bg-gradient-to-tr from-[#6A5A23] to-[#9B8854] p-2.5">
                      <div className="text-[10px] font-semibold">HIIT &amp; Strength</div>
                      <div className="mt-1 h-1.5 w-20 rounded bg-white/50" />
                    </div>
                  </motion.div>

                  {/* Center Frosted AI Prompt Box with Live Typing */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.45, ease: easeOutExpo }}
                    className="z-10 w-full max-w-xl rounded-[20px] border border-white/30 bg-white/[0.09] p-7 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
                  >
                    <div className="min-h-[76px] text-[22px] font-normal leading-snug text-white sm:text-[26px]">
                      {PROMPT_TEXT.slice(0, typedLen)}
                      <span className="ml-0.5 inline-block h-6 w-[2px] animate-pulse bg-white align-middle" />
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4 text-white/75">
                      <Mic className="h-4 w-4" />
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15 text-white">
                        <Send className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </motion.div>

                  {/* Bottom-right floating FitCo neon-lime Hydrate bottle card */}
                  <motion.div
                    initial={{ opacity: 0, x: 30, y: 20, rotate: 8 }}
                    animate={{
                      opacity: beat >= 1 ? 1 : 0.35,
                      x: beat >= 1 ? 0 : 20,
                      y: beat >= 1 ? 0 : 12,
                      rotate: 7,
                    }}
                    transition={{ duration: 0.6, ease: easeOutExpo }}
                    className="absolute -bottom-8 right-4 hidden w-48 rounded-[16px] border border-white/25 bg-gradient-to-b from-[#3B332B] to-[#231E1A] p-4 text-center shadow-2xl sm:block"
                  >
                    <div className="mx-auto flex h-28 w-14 flex-col items-center justify-between rounded-t-[14px] rounded-b-[10px] bg-[#E9F579] p-2 text-[#261E24] shadow-inner">
                      <span className="h-2 w-7 rounded-full bg-[#261E24]/80" />
                      <span className="-rotate-90 text-[12px] font-bold tracking-tight">Hydrate</span>
                      <span className="text-[8px] font-bold uppercase">FitCo</span>
                    </div>
                  </motion.div>
                </div>
              ) : (
                /* Beat 2 & 3: Generated Interactive FitCo Form Card */
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: easeOutExpo }}
                  className="grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-[18px] border border-white/25 bg-[#6A5A23] text-left text-[#FAF8F5] shadow-2xl sm:grid-cols-12"
                >
                  <div className="flex flex-col justify-between p-8 sm:col-span-7 sm:p-11">
                    <span className="text-[14px] font-bold italic opacity-85">FitCo</span>
                    <div className="my-6">
                      <p className="text-[24px] font-semibold leading-snug sm:text-[28px]">
                        Try similar HIIT classes:
                      </p>
                      <div className="mt-4 max-w-md space-y-2.5">
                        {["Power Hour", "Total Tone", "Cardio Kicks"].map((opt, idx) => {
                          const selected = (beat === 2 && idx === 0) || (beat === 3 && idx === 1);
                          return (
                            <div
                              key={opt}
                              className={`flex items-center justify-between rounded-[8px] border px-4 py-3 text-[15px] font-medium transition-all ${
                                selected
                                  ? "border-[#E9F579] bg-[#E9F579]/25 text-white"
                                  : "border-white/35 bg-black/15 text-white/85"
                              }`}
                            >
                              <span>{opt}</span>
                              {selected && <Check className="h-4 w-4 text-[#E9F579]" />}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onLaunchTemplate("quiz", "FitCo Class Finder")}
                      className="inline-flex w-fit items-center gap-2 rounded-[8px] bg-[#E9F579] px-5 py-2.5 text-[14px] font-bold text-[#261E24] transition-transform hover:scale-[1.02]"
                    >
                      Open in builder <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <div
                    className="relative flex min-h-[280px] flex-col justify-between p-8 sm:col-span-5"
                    style={{
                      background: "linear-gradient(155deg, #9B8854 0%, #524724 55%, #372F17 100%)",
                    }}
                  >
                    <div className="rounded-[12px] border border-white/20 bg-black/25 p-4 text-[13px]">
                      <div className="text-white/65">Selected track</div>
                      <div className="mt-1 text-[19px] font-semibold text-[#E9F579]">
                        {beat === 2 ? "Power Hour" : "Total Tone"}
                      </div>
                    </div>
                    <div className="ml-auto flex gap-1.5">
                      <span className="grid h-7 w-7 place-items-center rounded bg-[#E9F579] text-[12px] font-bold text-[#261E24]">^</span>
                      <span className="grid h-7 w-7 place-items-center rounded bg-[#E9F579] text-[12px] font-bold text-[#261E24]">v</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* =================================================================
              SCENE 2: ACT (Growth Flow) — Prospect List -> Enrich Contact Data -> Workflow Cascade -> 3 Days Later Email
             ================================================================= */}
          {mode === "growth" && (
            <motion.div
              key="growth"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="flex w-full items-center justify-center"
            >
              {/* Beat 0: PROSPECT LIST */}
              {beat === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="w-full max-w-md rounded-[22px] border border-white/30 bg-white/[0.1] p-6 shadow-2xl backdrop-blur-2xl"
                >
                  <span className="inline-block rounded-[8px] bg-white px-3 py-1 text-[11px] font-bold tracking-wider text-[#261E24]">
                    PROSPECT LIST
                  </span>
                  <div className="mt-4 space-y-3">
                    <motion.div
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 }}
                      className="flex items-center justify-between rounded-[12px] border border-white/25 bg-[#261E24]/75 px-4 py-3 text-[14px] text-white"
                    >
                      <span className="font-semibold">Robin Smith</span>
                      <span className="text-white/75">robin@email.com</span>
                    </motion.div>
                    {[1, 2, 3].map((row) => (
                      <div
                        key={row}
                        className="flex items-center justify-between rounded-[12px] border border-white/15 bg-white/[0.06] px-4 py-3.5"
                      >
                        <span className="h-2.5 w-24 rounded-full bg-white/30" />
                        <span className="h-2.5 w-32 rounded-full bg-white/20" />
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Beat 1: Enrich contact data */}
              {beat === 1 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="w-full max-w-md space-y-3"
                >
                  <div className="mx-auto flex w-fit items-center gap-2.5 rounded-[14px] border border-white/30 bg-white/15 px-5 py-3 text-[15px] font-semibold text-white shadow-lg backdrop-blur-xl">
                    <UserPlus className="h-4 w-4 text-[#E9D5FF]" />
                    <span>Enrich contact data</span>
                  </div>
                  <div className="rounded-[20px] border border-white/30 bg-[#261E24]/80 p-6 shadow-2xl backdrop-blur-2xl">
                    <div className="rounded-[12px] border border-white/20 bg-white/10 px-4 py-3 text-center text-[17px] font-semibold text-white">
                      robin@email.com
                    </div>
                    <div className="mt-4 space-y-2.5 text-[15px] text-white">
                      {[
                        "Age: 25–34",
                        "Location: US",
                        "Mobile: 555-010-0000",
                      ].map((item, idx) => (
                        <motion.div
                          key={item}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.25 }}
                          className="flex items-center gap-3"
                        >
                          <span className="grid h-6 w-6 place-items-center rounded-full bg-[#C084FC] text-[#261E24]">
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </span>
                          <span className="font-medium">{item}</span>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* Beat 2: Staggered 3-Node Automation Cascade */}
              {beat === 2 && (
                <div className="flex w-full max-w-3xl flex-col gap-5 py-4">
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="ml-auto flex items-center gap-3 rounded-[16px] border border-white/30 bg-white/[0.12] px-6 py-4 text-[16px] font-semibold text-white shadow-xl backdrop-blur-xl"
                  >
                    <Mail className="h-5 w-5 text-[#E9D5FF]" />
                    <span>Send follow-up email</span>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.15 }}
                    className="mx-auto flex items-center gap-3 rounded-[16px] border border-white/30 bg-white/[0.12] px-6 py-4 text-[16px] font-semibold text-white shadow-xl backdrop-blur-xl"
                  >
                    <UserPlus className="h-5 w-5 text-[#E9D5FF]" />
                    <span>Enrich contact data</span>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="mr-auto flex items-center gap-3.5 rounded-[16px] border border-white/30 bg-white/[0.12] px-6 py-4 text-white shadow-xl backdrop-blur-xl"
                  >
                    <UserPlus className="h-5 w-5 text-[#E9D5FF]" />
                    <div>
                      <div className="text-[16px] font-semibold">Add new contact</div>
                      <span className="mt-1 inline-block rounded bg-white/20 px-2 py-0.5 text-[10px] font-bold tracking-wider">
                        PROSPECT LIST
                      </span>
                    </div>
                  </motion.div>
                </div>
              )}

              {/* Beat 3: 3 DAYS LATER... Automated Email Card */}
              {beat === 3 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center gap-3"
                >
                  <span className="rounded-[8px] bg-white px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#261E24] shadow-md">
                    3 DAYS LATER...
                  </span>
                  <div className="w-full max-w-sm rounded-[22px] border border-white/30 bg-white/[0.12] p-7 text-center text-white shadow-2xl backdrop-blur-2xl">
                    <div className="flex items-center gap-3">
                      <Mail className="h-6 w-6 text-white/90" />
                      <div className="flex-1 space-y-2">
                        <div className="h-2.5 w-3/4 rounded-full bg-white/40" />
                        <div className="h-2.5 w-1/2 rounded-full bg-white/25" />
                      </div>
                    </div>
                    <h4 className="mt-6 text-[24px] font-semibold leading-tight">
                      Sign up for more classes, Robin!
                    </h4>
                    <button
                      type="button"
                      onClick={() => onLaunchTemplate("contact", "FitCo Membership Follow-up")}
                      className="mt-6 w-full rounded-[10px] bg-[#E9F579] py-3 text-[15px] font-bold text-[#261E24] shadow-lg transition-transform hover:scale-[1.02]"
                    >
                      Get membership
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* =================================================================
              SCENE 3: LEARN (Research Flow) — Start Research Study -> 4-Node Cascade -> AI Video Interview
             ================================================================= */}
          {mode === "research" && (
            <motion.div
              key="research"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35 }}
              className="flex w-full items-center justify-center"
            >
              {/* Beat 0: Blurred Office Backdrop + "Start research study" Glass Button */}
              {beat === 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative flex h-[360px] w-full max-w-4xl items-center justify-center overflow-hidden rounded-[20px] border border-white/25 bg-gradient-to-br from-[#6B7280]/50 via-[#4B5563]/40 to-[#1F2937]/70 shadow-2xl"
                >
                  <div className="relative rounded-[16px] border border-white/35 bg-white/20 px-9 py-5 text-[22px] font-semibold text-white shadow-2xl backdrop-blur-xl">
                    Start research study
                    <motion.div
                      animate={{ x: [45, 10], y: [35, 12] }}
                      transition={{ duration: 1.1, ease: easeOutExpo }}
                      className="pointer-events-none absolute -bottom-5 right-6"
                    >
                      <MousePointer2 className="h-8 w-8 fill-white text-[#261E24]" />
                    </motion.div>
                  </div>
                </motion.div>
              )}

              {/* Beat 1: 4 Staggered Research Pipeline Nodes */}
              {beat === 1 && (
                <div className="flex w-full max-w-3xl flex-col gap-3.5 py-2">
                  {[
                    { label: "Create report", icon: FileText, align: "ml-auto" },
                    { label: "Analyze sentiment", icon: Smile, align: "ml-auto mr-16" },
                    { label: "Summarize insights", icon: Sparkles, align: "mx-auto" },
                    { label: "Capture video responses", icon: Video, align: "mr-auto" },
                  ].map((node, idx) => {
                    const Icon = node.icon;
                    return (
                      <motion.div
                        key={node.label}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.12 }}
                        className={`flex items-center gap-3 rounded-[16px] border border-white/30 bg-white/[0.12] px-6 py-3.5 text-[16px] font-semibold text-white shadow-xl backdrop-blur-xl ${node.align}`}
                      >
                        <Icon className="h-5 w-5 text-[#E9D5FF]" />
                        <span>{node.label}</span>
                      </motion.div>
                    );
                  })}
                </div>
              )}

              {/* Beat 2 & 3: Live AI-Moderated Video Study Card ("How familiar are you with e-bikes?") */}
              {beat >= 2 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="grid w-full max-w-2xl grid-cols-1 overflow-hidden rounded-[22px] border border-white/25 bg-[#F6F2EE] text-left text-[#261E24] shadow-2xl sm:grid-cols-12"
                >
                  <div className="flex flex-col justify-between p-7 sm:col-span-6">
                    <span className="text-[16px] font-extrabold italic tracking-tight text-[#261E24]">
                      ROLL
                    </span>
                    <div className="my-5">
                      <p className="text-[20px] font-semibold leading-snug">
                        How familiar are you with e-bikes?
                      </p>
                    </div>
                    <div className="inline-flex w-fit items-center gap-2 rounded-pill bg-[#E9D5FF] px-3.5 py-1.5 text-[12px] font-semibold text-[#6E3D99]">
                      <span className="h-2 w-2 animate-ping rounded-full bg-[#6E3D99]" />
                      <span>Listening...</span>
                    </div>
                  </div>

                  <div className="relative flex min-h-[260px] flex-col justify-between bg-gradient-to-br from-[#C87D4B] via-[#8E5332] to-[#3B2316] p-6 text-white sm:col-span-6">
                    <div className="ml-auto rounded-pill bg-black/35 px-2.5 py-1 text-[11px] font-medium backdrop-blur-xs">
                      Live Participant
                    </div>
                    <div className="my-auto flex flex-col items-center text-center">
                      <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-white/60 bg-white/15 text-[20px] font-bold backdrop-blur-xs">
                        JK
                      </div>
                      <div className="mt-2.5 text-[14px] font-semibold">Jordan K.</div>
                      <div className="text-[12px] text-white/75">Commuter Study · 00:42</div>
                    </div>
                    <div className="rounded-[10px] bg-black/35 p-2.5 text-[12px] text-white/90 backdrop-blur-xs">
                      &ldquo;I ride my e-bike to work 4 days a week...&rdquo;
                    </div>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
