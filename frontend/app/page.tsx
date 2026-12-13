"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  ChevronDown,
  Database,
  Lightbulb,
  MailCheck,
  MessageSquare,
  MousePointer2,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserPlus,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { NavbarMegaMenu } from "@/components/landing/navbar-mega-menu";
import { HeroShowcaseStage } from "@/components/landing/hero-mini-form";
import { dashboardApi, type TemplateKey } from "@/lib/dashboard-api";
import { easeOutExpo } from "@/lib/motion";

const JOURNEY_TABS = [
  {
    id: "acquire",
    label: "Acquire",
    headline:
      "Gain 3.5x more data with expertly-designed forms. Then complete the picture with built-in data enrichment.",
    cardBg: "#5B4E23",
    accent: "#E9F579",
    question: "Share your email for a free virtual class",
    cta: "Submit",
    badge: "Lead Capture · +350% conversion",
  },
  {
    id: "onboard",
    label: "Onboard",
    headline:
      "Guide every new user down a personalized path using conditional logic jumps and tailored welcome screens.",
    cardBg: "#1F3B34",
    accent: "#7FD1A8",
    question: "Which goal matters most to your team right now?",
    cta: "Continue",
    badge: "Smart Branching · Zero friction",
  },
  {
    id: "engage",
    label: "Engage",
    headline:
      "Turn routine check-ins into conversations people enjoy answering—with keyboard shortcuts and custom brand themes.",
    cardBg: "#35264A",
    accent: "#D8B4FE",
    question: "How would you rate your experience with us today?",
    cta: "Send rating",
    badge: "5 Designer Themes · Mobile ready",
  },
  {
    id: "retain",
    label: "Retain",
    headline:
      "Spot churn risks early with real-time completion metrics, star-rating distributions, and instant CSV exports.",
    cardBg: "#3E2429",
    accent: "#FCA5A5",
    question: "What is one thing we could improve for you next month?",
    cta: "Finish survey",
    badge: "Live Analytics · Instant insights",
  },
] as const;

const BUSINESS_LOGOS = ["Calendly", "Mailchimp", "L'OCCITANE", "WeTransfer", "slack"];

const STORIES = [
  {
    brand: "SmartBug.",
    quote: "SmartBug Media increased sales leads by 40% with one form",
    tag: "+40% leads",
  },
  {
    brand: "DOUBLE DENIM",
    quote: "Double Denim Marketing drove $3.67 million in sales",
    tag: "$3.67M attributed",
  },
  {
    brand: "7/",
    quote: "Viva scaled talent acquisition and cut time to hire by 60%",
    tag: "60% faster hiring",
  },
];

const STACK_ROW_1 = [
  "ActiveCampaign",
  "Calendly",
  "CallRail",
  "INTERCOM",
  "klaviyo",
  "slack",
  "stripe",
];

const STACK_ROW_2 = [
  "CallRail",
  "Calendly",
  "ActiveCampaign",
  "_zapier",
  "Webflow",
  "HubSpot",
  "Notion",
];

const ACCORDION_ITEMS = [
  {
    id: "enrich",
    title: "Forms & data enrichment",
    intro: "Generate leads and convert customers with:",
    bullets: [
      "High-converting forms embedded directly on web or shared via link",
      "8 validated question types including ratings, dropdowns, and choices",
      "Conditional logic jumps that adapt to every respondent",
    ],
    flow: {
      triggerLabel: "Start automation when",
      triggerValue: "Form response is submitted",
      actionTitle: "Route & Store Answer",
      actionSub: "Validated & exported to CSV",
    },
  },
  {
    id: "analysis",
    title: "Analysis & understanding",
    intro: "Turn raw submissions into clear decisions with:",
    bullets: [
      "Automatic option tallies and star-rating averages per question",
      "Started vs. completed funnel tracking and average fill duration",
      "Individual response side drawer with keyboard arrow navigation",
    ],
    flow: {
      triggerLabel: "Analyze responses when",
      triggerValue: "Completion rate updates",
      actionTitle: "Summary Dashboard",
      actionSub: "Live charts & response drawer",
    },
  },
  {
    id: "integrations",
    title: "Integrations & automation",
    intro: "Connect your form workflows across your stack:",
    bullets: [
      "One-click formula-safe CSV export for spreadsheets and BI tools",
      "Shareable no-login public URLs with custom themes",
      "Webhooks, Slack, and HubSpot sync (Coming Soon)",
    ],
    flow: {
      triggerLabel: "Trigger workflow when",
      triggerValue: "Contact is added",
      actionTitle: "Send SMS / Webhook",
      actionSub: "To: New subscribers",
    },
  },
];

const FOOTER_COLUMNS = [
  {
    heading: "PRODUCT",
    links: [
      { label: "My workspace", href: "/dashboard" },
      { label: "Live survey demo", href: "/f/customer-feedback-survey" },
      { label: "Event registration", href: "/f/event-registration" },
      { label: "Design system", href: "/design" },
    ],
  },
  {
    heading: "TEMPLATES",
    links: [
      { label: "Customer feedback", href: "/dashboard" },
      { label: "Lead generation", href: "/dashboard" },
      { label: "Interactive quiz", href: "/dashboard" },
      { label: "Contact form", href: "/dashboard" },
    ],
  },
  {
    heading: "INTEGRATIONS",
    links: [
      { label: "CSV & Excel export", href: "/dashboard" },
      { label: "Webhooks (Soon)", href: "/dashboard" },
      { label: "Slack alerts (Soon)", href: "/dashboard" },
      { label: "HubSpot CRM (Soon)", href: "/dashboard" },
    ],
  },
  {
    heading: "RESOURCES",
    links: [
      { label: "Capabilities", href: "#capabilities" },
      { label: "Customer journey", href: "#journey" },
      { label: "Customer stories", href: "#stories" },
      { label: "Tech stack", href: "#integrations" },
    ],
  },
  {
    heading: "GET TO KNOW US",
    links: [
      { label: "About Typeformly", href: "#journey" },
      { label: "My workspace", href: "/dashboard" },
      { label: "API Documentation", href: "http://localhost:8000/docs" },
      { label: "Brand & themes", href: "/design" },
    ],
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<(typeof JOURNEY_TABS)[number]>(JOURNEY_TABS[0]);
  const [openAccordion, setOpenAccordion] = useState<string>("enrich");
  const [tyOpen, setTyOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const horizonRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: horizonProgress } = useScroll({
    target: horizonRef,
    offset: ["start 95%", "end 5%"],
  });
  const horizonScaleY = useTransform(horizonProgress, [0, 0.5, 1], [1.08, 1.0, 0.88]);
  const horizonGlowOpacity = useTransform(horizonProgress, [0, 0.45, 1], [0.85, 1, 0.7]);
  const belowSectionY = useTransform(horizonProgress, [0, 0.65, 1], [54, 12, 0]);
  const belowSectionOpacity = useTransform(horizonProgress, [0, 0.45, 1], [0.35, 0.92, 1]);

  async function launchTemplate(template: TemplateKey | null, title: string) {
    if (creating) return;
    setCreating(true);
    try {
      const created = await dashboardApi.createForm({ title, template });
      router.push(`/forms/${created.id}/edit`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not create form");
      setCreating(false);
    }
  }

  const currentFlow =
    ACCORDION_ITEMS.find((a) => a.id === openAccordion)?.flow ?? ACCORDION_ITEMS[0].flow;

  return (
    <div className="min-h-screen bg-[#261E24] text-[#F6F2EE] selection:bg-[#7E49B3] selection:text-white">
      {/* Top Header + Floating Frosted Mega-Menus */}
      <NavbarMegaMenu onLaunchTemplate={launchTemplate} />

      {/* =====================================================================
          BAND 1: PURPLE (#261E24) — Hero + Scroll-Reactive Oval Horizon Dome
      ===================================================================== */}
      <section className="relative bg-[#261E24] pt-7 sm:pt-9">
        <div className="relative z-10 w-full px-8 text-center lg:px-14">
          <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E5DDD7]/75">
            AI FORMS &amp; AUTOMATION
          </div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: easeOutExpo }}
            className="mx-auto mt-4 max-w-4xl text-[44px] font-light leading-[1.08] tracking-[-0.02em] text-[#F6F2EE] antialiased sm:text-[64px] lg:text-[74px]"
            style={{
              fontFamily: "Georgia, 'Times New Roman', serif",
              fontWeight: 300,
            }}
          >
            Your favorite forms.
            <br />
            Now with AI automation.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: easeOutExpo, delay: 0.06 }}
            className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-[#E5DDD7]/80 sm:text-[17.5px]"
          >
            Combine AI forms and automated workflows to drive revenue growth. Run in-depth
            research and manage the entire customer lifecycle. All in Typeformly.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: easeOutExpo, delay: 0.1 }}
            className="mt-6 flex items-center justify-center"
          >
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center rounded-[10px] bg-[#F6F2EE] px-6 text-[14px] font-semibold text-[#261E24] shadow-md transition-colors hover:bg-white"
            >
              My workspace
            </Link>
          </motion.div>

          <HeroShowcaseStage onLaunchTemplate={launchTemplate} />
        </div>

        {/* Tight, Silky 13-Stop Ease-In-Out Plum-to-White Transition */}
        <div
          ref={horizonRef}
          aria-hidden
          className="relative -mt-px h-24 w-full overflow-hidden bg-white sm:h-32"
        >
          <div
            style={{
              background:
                "linear-gradient(180deg, #261E24 0%, #292027 10%, #31272F 20%, #3E333C 30%, #50434E 40%, #675965 50%, #81737F 60%, #9E919C 68%, #BBB0B9 76%, #D5CDD4 84%, #EAE5E9 91%, #F7F5F7 96%, #FFFFFF 100%)",
            }}
            className="pointer-events-none absolute inset-0 h-full w-full"
          />
        </div>
      </section>

      {/* =====================================================================
          BAND 2: WHITE (#FFFFFF / #FAF8F5) — Intelligent Forms, 3 Feature Pillars & Customer Journey
      ===================================================================== */}
      <section id="journey" className="bg-white pt-6 pb-28 text-[#261E24] sm:pt-10 sm:pb-32">
        <motion.div
          style={{ y: belowSectionY, opacity: belowSectionOpacity }}
          className="mx-auto max-w-[1360px] px-6 lg:px-12"
        >
          {/* Top Feature Split matching Typeform's "INTELLIGENT FORMS" white block */}
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-5">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#7D529E]">
                INTELLIGENT FORMS
              </div>
              <h2
                className="mt-4 text-[38px] font-normal leading-[1.08] tracking-[-0.02em] text-[#261E24] sm:text-[52px]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Build forms at the drop of a prompt
              </h2>
              <p className="mt-5 text-[16px] leading-relaxed text-[#261E24]/75">
                With conversational logic and instant themes, Typeformly builds best-in-class forms proven to get 3.5x more data. Brand easily, customize everything.
              </p>
              <div className="mt-7">
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 items-center rounded-[10px] bg-[#261E24] px-6 text-[14px] font-semibold text-[#F6F2EE] transition-colors hover:bg-[#382C35]"
                >
                  Explore forms
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative overflow-hidden rounded-[24px] border border-[#261E24]/10 bg-gradient-to-br from-[#F3EFEA] via-[#EAE3EC] to-[#E2D9E8] p-7 shadow-[0_24px_60px_-20px_rgba(38,30,36,0.14)] sm:p-10">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
                  <div className="rounded-[18px] bg-[#F7F9B8] p-6 text-[#261E24] shadow-md sm:col-span-7">
                    <span className="inline-block rounded bg-white px-2.5 py-1 text-[12px] font-extrabold italic">
                      FitCo
                    </span>
                    <div className="mt-5 text-[20px] font-semibold leading-snug">
                      Rate your recent class
                    </div>
                    <div className="mt-3 flex gap-1.5 text-[22px] text-[#5B4E23]">
                      ★★★★★
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#261E24] px-3.5 py-1.5 text-[11px] font-semibold text-white">
                      <Sparkles className="h-3 w-3 text-[#E9F579]" /> 3.5x completion lift
                    </div>
                  </div>

                  <div className="flex flex-col justify-between rounded-[18px] border border-[#261E24]/10 bg-white/90 p-5 shadow-md backdrop-blur-xs sm:col-span-5">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#7D529E]">
                        AI PROMPT
                      </span>
                      <p className="mt-2 text-[14px] font-medium leading-snug text-[#261E24]">
                        “Build a feedback form for my fitness studio”
                      </p>
                    </div>
                    <div className="mt-5 border-t border-[#261E24]/10 pt-3 text-[12px] font-semibold text-[#261E24]/70">
                      8 question types · Auto-themed
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 3 White-Section Feature Pillars with Plum Rounded-Square Icons */}
          <div className="mt-16 grid grid-cols-1 gap-10 border-b border-[#261E24]/10 pb-20 md:grid-cols-3">
            {[
              {
                icon: <TrendingUp className="h-4 w-4 text-[#F6F2EE]" />,
                title: "High Response Rate",
                desc: "Build forms people actually fill out with beautiful design and conversational logic that adapts to every response, doubling completion rates.",
              },
              {
                icon: <MessageSquare className="h-4 w-4 text-[#F6F2EE]" />,
                title: "Deeper Insights",
                desc: "Get rich structured answers with conditional follow-up questions that adapt automatically as respondents complete your form.",
              },
              {
                icon: <BarChart3 className="h-4 w-4 text-[#F6F2EE]" />,
                title: "Advanced Analytics",
                desc: "Dig into qualitative and quantitative data with option tallies, star averages, and drop-off funnel analysis.",
              },
            ].map((feat) => (
              <div key={feat.title} className="flex items-start gap-4">
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-[#261E24] shadow-sm">
                  {feat.icon}
                </div>
                <div>
                  <h3 className="text-[18px] font-semibold text-[#261E24]">{feat.title}</h3>
                  <p className="mt-2 text-[14px] leading-relaxed text-[#261E24]/70">{feat.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive Customer Journey Tabs inside the White Band */}
          <div className="pt-20 text-center">
            <h2
              className="mx-auto max-w-2xl text-[36px] font-normal leading-[1.12] tracking-[-0.02em] text-[#261E24] sm:text-[50px]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Get more customers—and keep them
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-[16px] text-[#261E24]/70">
              Drive growth across the entire customer journey with forms that convert.
            </p>

            <div className="mt-8 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#261E24]/12 bg-white p-1.5 shadow-2xs">
              {JOURNEY_TABS.map((tab) => {
                const active = activeTab.id === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-full px-6 py-2.5 text-[14px] font-semibold transition-all ${
                      active
                        ? "bg-[#261E24] text-[#F6F2EE] shadow-xs"
                        : "text-[#261E24]/70 hover:text-[#261E24]"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: easeOutExpo }}
              className="mt-12 grid grid-cols-1 items-center gap-10 rounded-[28px] border border-[#261E24]/10 bg-white p-8 shadow-[0_20px_50px_-20px_rgba(38,30,36,0.1)] sm:p-12 lg:grid-cols-12"
            >
              <div className="lg:col-span-5">
                <span className="inline-block rounded-full bg-[#F6F2EE] px-3.5 py-1 text-[12px] font-semibold text-[#261E24]">
                  {activeTab.badge}
                </span>
                <p
                  className="mt-5 text-[26px] font-normal leading-[1.3] text-[#261E24] sm:text-[32px]"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  {activeTab.headline}
                </p>
                <div className="mt-8">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#261E24] px-6 text-[14px] font-semibold text-[#F6F2EE] transition-colors hover:bg-[#382C35]"
                  >
                    My workspace <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div
                  className="rounded-[20px] p-8 text-white shadow-xl sm:p-11"
                  style={{ backgroundColor: activeTab.cardBg }}
                >
                  <span className="text-[12px] font-bold italic opacity-80">Typeformly Demo</span>
                  <div className="mt-6 text-[24px] font-semibold leading-snug sm:text-[28px]">
                    {activeTab.question}
                  </div>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <span
                      className="inline-flex h-11 items-center rounded-[8px] px-6 text-[14px] font-bold text-[#261E24]"
                      style={{ backgroundColor: activeTab.accent }}
                    >
                      {activeTab.cta}
                    </span>
                    <span className="text-[12px] text-white/75">press Enter ↵</span>
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </section>

      {/* =====================================================================
          BAND 3: PURPLE (#261E24) — "When the form ends..." + Growth Flow + Research Flow
      ===================================================================== */}
      <section id="growth-flow" className="bg-[#261E24] py-24 text-[#F6F2EE] sm:py-32">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-12">
          {/* Editorial Chapter Bridge Headline matching Typeform */}
          <div className="pb-20 text-center">
            <h2
              className="mx-auto max-w-3xl text-[42px] font-light leading-[1.08] tracking-[-0.02em] text-[#F6F2EE] sm:text-[62px]"
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontWeight: 300,
              }}
            >
              When the form ends,
              <br />
              the flow begins...
            </h2>
          </div>

          {/* Growth Flow Spotlight */}
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: easeOutExpo }}
              className="relative overflow-hidden rounded-[24px] border border-[#F6F2EE]/12 bg-[#2F252D] p-5 shadow-2xl sm:p-7 lg:col-span-6"
            >
              <div className="relative rounded-[16px] border border-white/15 bg-[#6E5D24] p-7 text-[#FAF8F5] shadow-xl sm:p-8">
                <span className="text-[12px] font-bold italic opacity-80">FitCo</span>
                <p className="mt-5 text-[21px] font-semibold leading-snug">
                  Share your email for a free virtual class
                </p>
                <p className="mt-1.5 text-[13px] opacity-75">robin@email.com</p>
                <span className="mt-5 inline-block rounded-[6px] bg-[#E9F579] px-5 py-2 text-[12px] font-bold text-[#261E24]">
                  Submit
                </span>

                <motion.div
                  animate={{ x: [0, 5, 0], y: [0, -4, 0] }}
                  transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                  className="pointer-events-none absolute bottom-6 left-32 text-white drop-shadow-md"
                >
                  <MousePointer2 className="h-7 w-7 fill-white text-[#261E24]" />
                </motion.div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="rounded-[12px] border border-white/15 bg-[#261E24]/90 px-4 py-2.5 text-[12px] text-[#F6F2EE] shadow-lg">
                  <span className="text-[#D8B4FE]">Contact added to</span>{" "}
                  <span className="rounded bg-[#E9F579] px-1.5 py-0.5 font-bold text-[#261E24]">
                    PROSPECT LIST
                  </span>
                </div>

                <div className="rounded-[12px] border border-[#D8B4FE]/30 bg-[#6B21A8] px-4 py-2.5 text-[12px] text-white shadow-lg">
                  <div className="font-semibold">Sign up for more classes!</div>
                  <span className="mt-1 inline-block rounded bg-[#E9F579] px-2.5 py-0.5 text-[10px] font-bold text-[#261E24]">
                    Get membership
                  </span>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, ease: easeOutExpo, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E5DDD7]/75">
                  GROWTH FLOW
                </span>
                <span className="rounded-pill bg-[#9B5DE5] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-[0_0_16px_rgba(155,93,229,0.7)]">
                  NEW
                </span>
              </div>

              <h3
                className="mt-4 text-[36px] font-normal leading-[1.08] tracking-[-0.025em] text-[#F6F2EE] sm:text-[50px]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Be proactive with customer data
              </h3>

              <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#E5DDD7]/80">
                Set up automations that convert and keep customers for you. As opportunities arise, Growth Flow steps in to capture leads, create segments, and trigger personalized follow-ups.
              </p>

              <div className="mt-7">
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 items-center rounded-[10px] bg-[#F6F2EE] px-6 text-[14px] font-semibold text-[#261E24] transition-colors hover:bg-white"
                >
                  Explore Growth Flow
                </Link>
              </div>
            </motion.div>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-10 border-b border-[#F6F2EE]/10 pb-24 md:grid-cols-3">
            {[
              {
                icon: <UserPlus className="h-4 w-4 text-[#D8B4FE]" />,
                title: "Instant Lead Capture",
                desc: "Close deals directly in your forms. Collect validated emails, choices, and instant routing in seconds.",
              },
              {
                icon: <Database className="h-4 w-4 text-[#D8B4FE]" />,
                title: "Data Enrichment",
                desc: "Structure every answer into typed columns for instant filtering, SQL aggregation, and CSV exports.",
              },
              {
                icon: <MailCheck className="h-4 w-4 text-[#D8B4FE]" />,
                title: "Customer Engagement",
                desc: "Guide respondents to tailored thank-you screens and next-step links based on their choices.",
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-4">
                <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-[#D8B4FE]/30 bg-[#9B5DE5]/15 shadow-[0_0_20px_rgba(155,93,229,0.25)]">
                  {item.icon}
                </div>
                <div>
                  <h4 className="text-[17px] font-semibold text-[#F6F2EE]">{item.title}</h4>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[#E5DDD7]/70">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Research Flow Spotlight inside the same Purple Band */}
          <div className="pt-24">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, ease: easeOutExpo }}
                className="lg:col-span-6"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E5DDD7]/75">
                    RESEARCH FLOW
                  </span>
                  <span className="rounded-pill bg-[#9B5DE5] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-[0_0_16px_rgba(155,93,229,0.7)]">
                    NEW
                  </span>
                </div>

                <h3
                  className="mt-4 text-[36px] font-normal leading-[1.08] tracking-[-0.025em] text-[#F6F2EE] sm:text-[50px]"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  Run fast research, moderated by AI
                </h3>

                <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-[#E5DDD7]/80">
                  Make data-backed business decisions with Research Flow. Build conversational studies, branch dynamically by answer, and analyze findings in real time.
                </p>

                <div className="mt-7">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 items-center rounded-[10px] bg-[#F6F2EE] px-6 text-[14px] font-semibold text-[#261E24] transition-colors hover:bg-white"
                  >
                    Explore Research Flow
                  </Link>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, ease: easeOutExpo, delay: 0.08 }}
                className="relative overflow-hidden rounded-[24px] border border-[#F6F2EE]/12 bg-[#2F252D] p-5 shadow-2xl sm:p-7 lg:col-span-6"
              >
                <div className="rounded-[16px] border border-white/15 bg-[#F6F2EE] p-7 text-[#261E24] shadow-xl sm:p-8">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold tracking-wider text-[#7D529E]">ROLL RESEARCH</span>
                    <span className="rounded-pill bg-[#E9F579] px-2.5 py-0.5 text-[10px] font-bold">
                      2,500 VERIFIED RESPONSES
                    </span>
                  </div>
                  <p className="mt-4 text-[21px] font-semibold leading-snug">
                    How familiar are you with commuter e-bikes?
                  </p>
                  <div className="mt-5 space-y-2.5 text-[13px]">
                    {[
                      { label: "Ride daily for commuting", pct: 64 },
                      { label: "Considering buying this year", pct: 24 },
                      { label: "New to electric bikes", pct: 12 },
                    ].map((row) => (
                      <div key={row.label}>
                        <div className="flex justify-between font-medium">
                          <span>{row.label}</span>
                          <span>{row.pct}%</span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-[#261E24]/10">
                          <div
                            className="h-full rounded-full bg-[#7D529E]"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>

            <div className="mt-16 grid grid-cols-1 gap-10 border-t border-[#F6F2EE]/10 pt-12 md:grid-cols-3">
              {[
                {
                  icon: <Lightbulb className="h-4 w-4 text-[#D8B4FE]" />,
                  title: "Fast Insights",
                  desc: "Go from idea to live conversational survey in minutes with one-click templates and instant sharing.",
                },
                {
                  icon: <MessageSquare className="h-4 w-4 text-[#D8B4FE]" />,
                  title: "Qualitative & Quantitative",
                  desc: "Combine open-ended text answers with star ratings, choices, and numeric scales in one flow.",
                },
                {
                  icon: <Video className="h-4 w-4 text-[#D8B4FE]" />,
                  title: "Verified Panel Recruitment",
                  desc: "Track response completion rates, drop-off points, and answer distributions automatically.",
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-4">
                  <div className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-[#D8B4FE]/30 bg-[#9B5DE5]/15 shadow-[0_0_20px_rgba(155,93,229,0.25)]">
                    {item.icon}
                  </div>
                  <div>
                    <h4 className="text-[17px] font-semibold text-[#F6F2EE]">{item.title}</h4>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#E5DDD7]/70">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 4: WHITE (#FAF8F5) — Social Proof, Stories, Capabilities & Tech Stack
      ===================================================================== */}
      <section id="stories" className="bg-[#FAF8F5] py-24 text-[#261E24] sm:py-32">
        <div className="mx-auto max-w-[1360px] px-6 lg:px-12">
          {/* Social Proof + Customer Stories */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <h2
              className="mx-auto max-w-3xl text-[34px] font-normal leading-[1.12] tracking-[-0.02em] text-[#261E24] sm:text-[48px]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Join 150,000+ businesses driving revenue with Typeformly
            </h2>
          </motion.div>

          <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {BUSINESS_LOGOS.map((brand, idx) => (
              <motion.div
                key={brand}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
                className="flex h-16 items-center justify-center rounded-[14px] border border-[#261E24]/8 bg-white px-6 text-[16px] font-bold tracking-tight text-[#261E24]/85 shadow-[0_4px_16px_-6px_rgba(38,30,36,0.05)] transition-colors hover:border-[#261E24]/25 hover:text-[#261E24]"
              >
                {brand}
              </motion.div>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STORIES.map((story, idx) => (
              <motion.div
                key={story.brand}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.6, delay: idx * 0.1, ease: [0.22, 1, 0.36, 1] }}
                className="group flex min-h-[300px] flex-col justify-between rounded-[22px] border border-[#261E24]/10 bg-gradient-to-br from-[#F3ECF8] via-white to-[#F7F3FA] p-8 shadow-[0_14px_38px_-14px_rgba(38,30,36,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[#261E24]/25 hover:shadow-[0_22px_48px_-16px_rgba(38,30,36,0.14)] sm:p-9"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[18px] font-extrabold tracking-tight text-[#261E24]">
                    {story.brand}
                  </span>
                  <span className="rounded-full border border-[#261E24]/10 bg-white px-3.5 py-1 text-[12px] font-semibold text-[#261E24]">
                    {story.tag}
                  </span>
                </div>

                <p
                  className="my-8 text-[24px] font-normal leading-[1.28] tracking-[-0.015em] text-[#261E24] sm:text-[26px]"
                  style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
                >
                  {story.quote}
                </p>

                <div className="flex items-center justify-between border-t border-[#261E24]/8 pt-4 text-[13px] font-medium text-[#261E24]/60">
                  <span>Customer story</span>
                  <span className="text-[#261E24] transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-12 flex justify-center">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center rounded-[10px] border border-[#261E24]/25 bg-white px-7 text-[14px] font-semibold text-[#261E24] transition-colors hover:border-[#261E24] hover:bg-[#F6F2EE]"
            >
              Read all customer stories
            </Link>
          </div>

          {/* Interactive Capabilities Accordion inside White Band */}
          <motion.div
            id="capabilities"
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="mt-28 grid grid-cols-1 items-start gap-12 border-t border-[#261E24]/10 pt-24 lg:grid-cols-12"
          >
            <div className="space-y-4 lg:col-span-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#261E24]/55">
                PLATFORM CAPABILITIES
              </div>
              <h2
                className="text-[34px] font-normal leading-[1.12] tracking-[-0.02em] text-[#261E24] sm:text-[44px]"
                style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
              >
                Everything you need to build, route, and analyze
              </h2>

              <div className="mt-6 divide-y divide-[#261E24]/12 rounded-[20px] border border-[#261E24]/10 bg-white px-6">
                {ACCORDION_ITEMS.map((item) => {
                  const isOpen = openAccordion === item.id;
                  return (
                    <div key={item.id} className="py-5">
                      <button
                        type="button"
                        onClick={() => setOpenAccordion(item.id)}
                        className="flex w-full items-center justify-between text-left"
                      >
                        <span className="text-[18px] font-semibold text-[#261E24]">
                          {item.title}
                        </span>
                        <ChevronDown
                          className={`h-5 w-5 text-[#261E24]/60 transition-transform duration-200 ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="mt-3 space-y-2 text-[14px] text-[#261E24]/75">
                              <p className="font-medium text-[#261E24]">{item.intro}</p>
                              <ul className="list-disc space-y-1.5 pl-5">
                                {item.bullets.map((b) => (
                                  <li key={b}>{b}</li>
                                ))}
                              </ul>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

            <motion.div
              key={openAccordion}
              initial={{ opacity: 0.88, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 lg:pt-14"
            >
              <div className="rounded-[24px] border border-[#261E24]/10 bg-[#261E24] p-8 text-[#F6F2EE] shadow-2xl sm:p-10">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#D8B4FE]">
                    LIVE WORKFLOW PREVIEW
                  </span>
                  <ShieldCheck className="h-4 w-4 text-[#7FD1A8]" />
                </div>

                <div className="mt-6 space-y-4">
                  <div className="rounded-[14px] border border-white/15 bg-white/[0.06] p-5">
                    <div className="text-[11px] uppercase tracking-wider text-white/60">
                      {currentFlow.triggerLabel}
                    </div>
                    <div className="mt-1 text-[17px] font-semibold text-white">
                      {currentFlow.triggerValue}
                    </div>
                  </div>

                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10">
                    <Plus className="h-4 w-4 text-[#D8B4FE]" />
                  </div>

                  <div className="rounded-[14px] border border-[#D8B4FE]/35 bg-[#9B5DE5]/20 p-5">
                    <div className="text-[17px] font-semibold text-white">
                      {currentFlow.actionTitle}
                    </div>
                    <div className="mt-1 text-[13px] text-[#E9D5FF]">{currentFlow.actionSub}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

        </div>

        {/* Full-Bleed 100% Viewport Width Tech Stack Marquee (No Box Clipping — matches Screenshot 3.16.49 PM) */}
        <div
          id="integrations"
          className="mt-24 w-full overflow-hidden bg-[#F6F5F4] py-20 text-center"
        >
          <div className="mx-auto max-w-3xl px-6">
            <h2
              className="text-[32px] font-normal leading-[1.15] tracking-[-0.02em] text-[#261E24] sm:text-[42px]"
              style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
            >
              Integrate with your tech stack
            </h2>
          </div>

          <div className="mt-11 w-full space-y-4 overflow-hidden">
            {[
              { items: STACK_ROW_1, reverse: false, duration: 36 },
              { items: STACK_ROW_2, reverse: true, duration: 40 },
            ].map((row, idx) => (
              <div key={idx} className="flex w-full overflow-hidden">
                <motion.div
                  animate={{ x: row.reverse ? ["-50%", "0%"] : ["0%", "-50%"] }}
                  transition={{
                    duration: row.duration,
                    ease: "linear",
                    repeat: Infinity,
                  }}
                  className="flex shrink-0 gap-4 pr-4"
                >
                  {[...row.items, ...row.items, ...row.items].map((tool, itemIdx) => (
                    <Link
                      key={`${idx}-${tool}-${itemIdx}`}
                      href="/dashboard"
                      className="flex h-20 w-48 shrink-0 items-center justify-center rounded-[16px] bg-white px-6 text-[16px] font-bold tracking-tight text-[#261E24] shadow-[0_2px_12px_-4px_rgba(38,30,36,0.06)] transition-transform duration-200 hover:-translate-y-0.5 sm:w-52"
                    >
                      {tool}
                    </Link>
                  ))}
                </motion.div>
              </div>
            ))}
          </div>

          <div className="mt-11 flex justify-center px-6">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center rounded-[10px] border border-[#261E24]/25 bg-white px-7 text-[14px] font-semibold text-[#261E24] transition-colors hover:border-[#261E24]"
            >
              View integrations
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 5: PURPLE (#261E24) — Closing Footer with Top Violet Radial Glow
      ===================================================================== */}
      <footer className="relative overflow-hidden bg-[#261E24] pt-28 pb-16 text-[#F6F2EE]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[260px] opacity-85"
          style={{
            background:
              "radial-gradient(75% 80% at 50% 0%, rgba(168, 85, 247, 0.35) 0%, rgba(126, 34, 206, 0.14) 52%, rgba(38, 30, 36, 0) 85%)",
          }}
        />

        <div className="relative mx-auto max-w-[1360px] px-6 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="text-center"
          >
            <h2
              className="mx-auto max-w-3xl text-[42px] font-light leading-[1.08] tracking-[-0.02em] text-[#F6F2EE] sm:text-[62px]"
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontWeight: 300,
              }}
            >
              AI forms and automation.
              <br />
              All in Typeformly.
            </h2>

            <div className="mt-8 flex justify-center">
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center rounded-[10px] bg-[#F6F2EE] px-7 text-[14px] font-semibold text-[#261E24] transition-colors hover:bg-white"
              >
                My workspace
              </Link>
            </div>
          </motion.div>

          <div className="mt-24 grid grid-cols-2 gap-10 border-t border-white/10 pt-14 text-[14px] sm:grid-cols-3 lg:grid-cols-5">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E5DDD7]/50">
                  {col.heading}
                </div>
                <ul className="mt-4 space-y-3 text-[#E5DDD7]/85">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="transition-colors hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </footer>

      {/* Floating "Ask Ty" Assistant Pill */}
      <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
        {tyOpen && (
          <div className="mb-3 w-80 rounded-2xl border border-white/15 bg-[#261E24] p-4 text-left text-[#F6F2EE] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="text-[13px] font-semibold">Ask Ty · Quick Launch</span>
              <button
                type="button"
                onClick={() => setTyOpen(false)}
                className="rounded p-1 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-white/75">
              Start a new conversational form from a ready-made template:
            </p>
            <div className="mt-3 space-y-2">
              {(
                [
                  { key: "feedback", label: "Customer Feedback Survey" },
                  { key: "contact", label: "Lead Capture Form" },
                  { key: "quiz", label: "Interactive Product Quiz" },
                ] as const
              ).map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => launchTemplate(tpl.key, tpl.label)}
                  className="flex w-full items-center justify-between rounded-lg border border-white/15 bg-white/[0.05] px-3 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-white/[0.12]"
                >
                  <span>{tpl.label}</span>
                  <Send className="h-3.5 w-3.5 text-[#D8B4FE]" />
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setTyOpen((v) => !v)}
          className="inline-flex h-11 items-center gap-2.5 rounded-full border border-white/15 bg-[#261E24] px-4 text-[13.5px] font-medium text-[#F6F2EE] shadow-xl transition-all hover:bg-[#322830]"
        >
          <span className="flex items-center gap-0.5" aria-hidden>
            <span className="h-3 w-1 rounded-[1.5px] bg-[#F6F2EE]" />
            <span className="h-3 w-3 rounded-full bg-[#F6F2EE]" />
          </span>
          <span>Ask Ty</span>
        </button>
      </div>
    </div>
  );
}
