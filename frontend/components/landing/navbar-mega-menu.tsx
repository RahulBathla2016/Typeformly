"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  Blocks,
  Bot,
  ChevronDown,
  LayoutTemplate,
  ListChecks,
  MessageSquare,
  Sparkles,
  Users,
  Video,
  Workflow,
} from "lucide-react";

type MenuKey = "platform" | "solutions" | "resources" | null;

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

const PLATFORM_COL_1 = [
  { label: "Platform overview", desc: "Explore the Typeformly suite", icon: LayoutTemplate, href: "/dashboard" },
  { label: "Typeformly AI", desc: "Work faster with AI", icon: Sparkles, href: "/dashboard" },
  { label: "Typeformly MCP", desc: "Use Typeformly from your AI tools", icon: Bot, badge: "NEW", href: "/dashboard" },
  { label: "Growth Flow", desc: "Automated workflows for GTM teams", icon: Workflow, badge: "NEW", href: "/dashboard" },
  { label: "Research Flow", desc: "AI-moderated studies at scale", icon: Video, badge: "NEW", href: "/dashboard" },
  { label: "Contacts & Automations", desc: "Manage and engage your contacts", icon: Users, href: "/dashboard" },
  { label: "Video engagement", desc: "Stand out with interactive video", icon: MessageSquare, href: "/dashboard" },
  { label: "Analytics and reporting", desc: "Assess your conversions", icon: BarChart3, href: "/dashboard" },
  { label: "Integrations", desc: "Connect all your apps", icon: Blocks, href: "/dashboard" },
];

const PLATFORM_COL_2 = [
  "Form builder",
  "Survey maker",
  "Quiz maker",
  "Test maker",
  "Poll builder",
  "Application form builder",
  "Landing page builder",
  "NPS form builder",
  "Registration form builder",
  "Short form builder",
];

const SOLUTIONS_TEAMS = [
  { label: "Marketing", desc: "For B2B and B2C marketing" },
  { label: "Product", desc: "For product, UX, and research" },
  { label: "Human resources", desc: "For HR, ops, and talent" },
  { label: "Customer success", desc: "For CS and education" },
];

const SOLUTIONS_USE_CASES = [
  "Lead generation",
  "Employee onboarding",
  "Employee satisfaction",
  "Employee engagement",
  "Customer feedback",
];

const SOLUTIONS_PLANS = [
  { label: "Core", desc: "Plans for everyone" },
  { label: "Growth", desc: "Plans for GTM teams", badge: "NEW" },
  { label: "Research Flow", desc: "Plans for research teams", badge: "NEW" },
  { label: "Talent", desc: "Plans for HR and people teams" },
  { label: "Enterprise", desc: "Plans for larger orgs" },
];

const RESOURCES_LEARN = [
  { label: "Help center", desc: "Find quick answers and setup guides" },
  { label: "Community", desc: "Ask questions and share templates" },
  { label: "Blog & guides", desc: "Playbooks on conversion & research" },
];

const RESOURCES_TEMPLATES = [
  "Feedback survey templates",
  "Lead capture templates",
  "Quiz & assessment templates",
  "Event registration templates",
];

export function NavbarMegaMenu({
  onLaunchTemplate,
}: {
  onLaunchTemplate: (template: "feedback" | "contact" | "quiz", title: string) => void;
}) {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function clearTimers() {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }

  function handleMenuEnter(key: MenuKey) {
    clearTimers();
    if (openMenu) {
      setOpenMenu(key);
    } else {
      openTimerRef.current = setTimeout(() => {
        setOpenMenu(key);
      }, 110);
    }
  }

  function handleHeaderLeave() {
    clearTimers();
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu(null);
    }, 200);
  }

  function handleHeaderEnter() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        clearTimers();
        setOpenMenu(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimers();
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <header
        onMouseEnter={handleHeaderEnter}
        onMouseLeave={handleHeaderLeave}
        className="sticky top-0 z-50 bg-[#261E24]/95 backdrop-blur-md transition-colors duration-300"
      >
        <div className="flex h-20 w-full items-center justify-between px-8 lg:px-14">
          {/* Left: Clean Borderless Logo + Smooth Hover Nav */}
          <div className="flex items-center gap-10">
            <Link
              href="/"
              onClick={() => {
                clearTimers();
                setOpenMenu(null);
              }}
              className="group flex items-center gap-3 text-[#F6F2EE]"
            >
              <span
                className="flex items-center gap-1.5 transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                aria-hidden
              >
                <span className="h-5 w-2 rounded-[3px] bg-[#F6F2EE]" />
                <span className="h-5 w-5 rounded-full bg-[#F6F2EE]" />
              </span>
              <span className="text-[24px] font-bold tracking-tight text-[#F6F2EE]">
                Typeformly
              </span>
            </Link>

            <nav className="hidden items-center gap-8 md:flex">
              {(["platform", "solutions", "resources"] as const).map((key) => {
                const active = openMenu === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onMouseEnter={() => handleMenuEnter(key)}
                    onClick={() => {
                      clearTimers();
                      setOpenMenu(active ? null : key);
                    }}
                    className={`inline-flex items-center gap-1.5 py-2 text-[16px] font-medium capitalize transition-colors duration-250 ${
                      active ? "text-[#F6F2EE]" : "text-[#E5DDD7]/85 hover:text-[#F6F2EE]"
                    }`}
                  >
                    <span>{key}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-300 ease-out ${
                        active ? "rotate-180 text-[#F6F2EE]" : "opacity-75"
                      }`}
                    />
                  </button>
                );
              })}

              <a
                href="#pricing"
                onMouseEnter={() => handleMenuEnter(null)}
                className="py-2 text-[16px] font-medium text-[#E5DDD7]/85 transition-colors duration-250 hover:text-[#F6F2EE]"
              >
                Pricing
              </a>
            </nav>
          </div>

          {/* Right Workspace CTA */}
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center rounded-[10px] bg-[#F6F2EE] px-5 text-[14px] font-semibold text-[#261E24] transition-all duration-250 hover:bg-white"
            >
              My workspace
            </Link>
          </div>
        </div>

        {/* Floating Overlay Dropdown (absolute inset-x-0 top-full -> zero page layout shift!) */}
        <AnimatePresence>
          {openMenu && (
            <motion.div
              key="floating-mega-shell"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.32, ease: SMOOTH_EASE }}
              className="absolute inset-x-0 top-full z-50 border-t border-white/10 bg-[#261E24]/95 text-[#F6F2EE] shadow-[0_32px_70px_-15px_rgba(12,8,12,0.85)] backdrop-blur-xl"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={openMenu}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.24, ease: SMOOTH_EASE }}
                  className="mx-auto max-w-[1340px] px-8 pt-7 pb-12 lg:px-14"
                >
                  {openMenu === "platform" && (
                    <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
                      <div className="lg:col-span-5">
                        <div className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          PLATFORM
                        </div>
                        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                          {PLATFORM_COL_1.map((item) => {
                            const Icon = item.icon;
                            return (
                              <Link
                                key={item.label}
                                href={item.href}
                                onClick={() => setOpenMenu(null)}
                                className="group flex items-start gap-3 rounded-[10px] p-2 transition-colors duration-200 hover:bg-white/[0.06]"
                              >
                                <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#E5DDD7]/70 transition-colors duration-200 group-hover:text-[#D8B4FE]" />
                                <div>
                                  <div className="flex items-center gap-2 text-[14px] font-semibold text-[#F6F2EE]">
                                    <span>{item.label}</span>
                                    {item.badge && (
                                      <span className="rounded-pill bg-[#9B5DE5] px-2 py-0.5 text-[9px] font-bold text-white shadow-[0_0_12px_rgba(155,93,229,0.65)]">
                                        {item.badge}
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[12px] text-[#E5DDD7]/60">{item.desc}</div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>

                      <div className="border-white/10 lg:col-span-3 lg:border-l lg:pl-10">
                        <div className="mb-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          TOOLS
                        </div>
                        <ul className="space-y-2.5">
                          {PLATFORM_COL_2.map((tool) => (
                            <li key={tool}>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenu(null);
                                  onLaunchTemplate("feedback", tool);
                                }}
                                className="text-[14px] font-medium text-[#E5DDD7]/85 transition-colors duration-200 hover:text-white"
                              >
                                {tool}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-4 border-white/10 lg:col-span-4 lg:border-l lg:pl-10">
                        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          FEATURED
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenu(null);
                            onLaunchTemplate("quiz", "Interactive Lead Quiz");
                          }}
                          className="group block w-full text-left"
                        >
                          <div className="flex items-center gap-2 text-[15px] font-semibold text-white transition-colors duration-200 group-hover:text-[#D8B4FE]">
                            <span>Free form, survey, and quiz templates</span>
                            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                          </div>
                          <p className="mt-1 text-[13px] text-[#E5DDD7]/65">
                            Choose from 3,000+ ready-to-launch blueprints
                          </p>
                        </button>

                        <Link
                          href="/dashboard"
                          onClick={() => setOpenMenu(null)}
                          className="block pt-2"
                        >
                          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#D8B4FE]">
                            <ListChecks className="h-3.5 w-3.5" /> RESEARCH FLOW
                          </div>
                          <div className="mt-1 text-[14px] font-semibold text-white transition-colors duration-200 hover:text-[#D8B4FE]">
                            Run in-depth AI-moderated studies in hours →
                          </div>
                        </Link>
                      </div>
                    </div>
                  )}

                  {openMenu === "solutions" && (
                    <div className="mx-auto grid max-w-4xl grid-cols-1 gap-10 md:grid-cols-3">
                      <div>
                        <div className="mb-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          TEAMS
                        </div>
                        <ul className="space-y-4">
                          {SOLUTIONS_TEAMS.map((team) => (
                            <li key={team.label}>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenu(null);
                                  onLaunchTemplate("contact", `${team.label} Workflow`);
                                }}
                                className="group text-left"
                              >
                                <div className="text-[15px] font-semibold text-[#F6F2EE] transition-colors duration-200 group-hover:text-[#D8B4FE]">
                                  {team.label}
                                </div>
                                <div className="mt-0.5 text-[12.5px] text-[#E5DDD7]/60">
                                  {team.desc}
                                </div>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="border-white/10 md:border-l md:pl-10">
                        <div className="mb-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          USE CASES
                        </div>
                        <ul className="space-y-3.5">
                          {SOLUTIONS_USE_CASES.map((uc) => (
                            <li key={uc}>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenu(null);
                                  onLaunchTemplate("feedback", uc);
                                }}
                                className="text-[15px] font-medium text-[#F6F2EE]/90 transition-colors duration-200 hover:text-[#D8B4FE]"
                              >
                                {uc}
                              </button>
                            </li>
                          ))}
                          <li className="pt-2">
                            <Link
                              href="/dashboard"
                              onClick={() => setOpenMenu(null)}
                              className="inline-flex items-center gap-1 border-b border-[#F6F2EE]/60 pb-0.5 text-[14px] font-medium text-[#F6F2EE] transition-colors duration-200 hover:border-white hover:text-white"
                            >
                              View all use cases →
                            </Link>
                          </li>
                        </ul>
                      </div>

                      <div className="border-white/10 md:border-l md:pl-10">
                        <div className="mb-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          PLANS
                        </div>
                        <ul className="space-y-4">
                          {SOLUTIONS_PLANS.map((plan) => (
                            <li key={plan.label}>
                              <Link
                                href="/dashboard"
                                onClick={() => setOpenMenu(null)}
                                className="group block"
                              >
                                <div className="flex items-center gap-2 text-[15px] font-semibold text-[#F6F2EE] transition-colors duration-200 group-hover:text-[#D8B4FE]">
                                  <span>{plan.label}</span>
                                  {plan.badge && (
                                    <span className="rounded-pill bg-[#9B5DE5] px-2 py-0.5 text-[9px] font-bold text-white shadow-[0_0_12px_rgba(155,93,229,0.65)]">
                                      {plan.badge}
                                    </span>
                                  )}
                                </div>
                                <div className="mt-0.5 text-[12.5px] text-[#E5DDD7]/60">
                                  {plan.desc}
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {openMenu === "resources" && (
                    <div className="mx-auto grid max-w-3xl grid-cols-1 gap-10 md:grid-cols-2">
                      <div>
                        <div className="mb-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          LEARN &amp; SUPPORT
                        </div>
                        <ul className="space-y-4">
                          {RESOURCES_LEARN.map((item) => (
                            <li key={item.label}>
                              <Link
                                href="/dashboard"
                                onClick={() => setOpenMenu(null)}
                                className="group block"
                              >
                                <div className="text-[15px] font-semibold text-[#F6F2EE] transition-colors duration-200 group-hover:text-[#D8B4FE]">
                                  {item.label}
                                </div>
                                <div className="mt-0.5 text-[12.5px] text-[#E5DDD7]/60">
                                  {item.desc}
                                </div>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="border-white/10 md:border-l md:pl-10">
                        <div className="mb-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/55">
                          TEMPLATES &amp; SYSTEM
                        </div>
                        <ul className="space-y-3.5">
                          {RESOURCES_TEMPLATES.map((tpl) => (
                            <li key={tpl}>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenu(null);
                                  onLaunchTemplate("feedback", tpl);
                                }}
                                className="text-[15px] font-medium text-[#F6F2EE]/90 transition-colors duration-200 hover:text-[#D8B4FE]"
                              >
                                {tpl}
                              </button>
                            </li>
                          ))}
                          <li className="pt-2">
                            <Link
                              href="/design"
                              onClick={() => setOpenMenu(null)}
                              className="inline-flex items-center gap-1 border-b border-[#F6F2EE]/60 pb-0.5 text-[14px] font-medium text-[#F6F2EE] transition-colors duration-200 hover:border-white"
                            >
                              Explore design system →
                            </Link>
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Frosted Page Backdrop Overlay so focus locks onto the floating dropdown */}
      <AnimatePresence>
        {openMenu && (
          <motion.div
            key="mega-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.26, ease: "easeOut" }}
            onClick={() => setOpenMenu(null)}
            className="fixed inset-x-0 bottom-0 top-20 z-40 bg-[#140E13]/55 backdrop-blur-md"
          />
        )}
      </AnimatePresence>
    </>
  );
}
