import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  FileCheck2,
  GraduationCap,
  Languages,
  Lock,
  MapPin,
  Megaphone,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AuroraBackground } from "@/components/reactbits/aurora-background";
import { ParticlesCanvas } from "@/components/reactbits/particles-canvas";
import { BlurText } from "@/components/reactbits/blur-text";
import { RotatingText } from "@/components/reactbits/rotating-text";
import { ShinyText } from "@/components/reactbits/shiny-text";
import { SpotlightCard } from "@/components/reactbits/spotlight-card";
import { AnimatedContent } from "@/components/reactbits/animated-content";
import { CountUp } from "@/components/reactbits/count-up";
import { MarqueeStrip } from "@/components/reactbits/marquee-strip";
import { InteractiveHeroCbt } from "@/components/reactbits/interactive-hero-cbt";
import { ScrollProgress } from "@/components/reactbits/scroll-progress";
import { MagneticButton } from "@/components/reactbits/magnetic-button";
import { FaqAccordion } from "@/components/reactbits/faq-accordion";
import { cn } from "@/lib/utils";
import {
  DEMO_ANNOUNCEMENTS,
  DEMO_COURSES,
  DEMO_FREE_RESOURCES,
  DEMO_PAYMENT_INSTRUCTIONS,
} from "@/lib/demo-content";

export default function HeroPage() {
  return (
    <div
      className="flex min-h-screen flex-col transition-colors duration-300"
      style={{
        backgroundColor: "var(--theme-page-bg)",
        color: "var(--theme-ink-primary)",
      }}
    >
      <ScrollProgress />
      <SiteHeader />

      <main className="flex-1">
        {/* 1. Cinematic Hero Section (Aurora + Constellation Particles + 3D Interactive CBT) */}
        <section
          className="relative overflow-hidden text-white transition-colors duration-500"
          style={{ backgroundColor: "var(--theme-hero-bg)" }}
        >
          <AuroraBackground />
          <div
            aria-hidden="true"
            className="hero-grid-pattern pointer-events-none absolute inset-0 z-[1]"
          />
          <ParticlesCanvas />

          <div className="relative z-10 mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-12 lg:items-center lg:px-8">
            <div className="lg:col-span-7">
              <div className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-xs font-semibold shadow-lg backdrop-blur-md">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="ping-slow absolute inline-flex h-full w-full rounded-full bg-[#34D399]" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                </span>
                <Sparkles className="h-3.5 w-3.5 text-[#FDE047]" />
                <ShinyText text="Admissions Open • KP ETEA All-in-One CBT Platform" />
              </div>

              <BlurText
                text="Master ETEA Teaching Exams with"
                className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl sm:leading-[1.12]"
              />
              <div className="mt-1 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.15]">
                <RotatingText
                  words={[
                    "Real Timed CBTs",
                    "Urdu & Arabic RTL",
                    "Weak-Area Analytics",
                    "Merit Confidence",
                  ]}
                />
              </div>

              <AnimatedContent delayMs={180}>
                <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#CBD5E1] sm:text-lg">
                  Train on a server-timed, autosaved computer-based test engine
                  built for PST, CT, and SST candidates—complete with English,
                  Urdu &amp; Arabic RTL support, verified notes, and instant
                  subject breakdowns.
                </p>

                <div className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center">
                  {/* ReactBits Magnetic + StarBorder Animated Gold Glow CTA */}
                  <MagneticButton className="w-full sm:w-auto">
                    <div className="star-border-wrap w-full sm:w-auto">
                      <span className="star-border-glow" aria-hidden="true" />
                      <Link
                        href="/signup"
                        className={cn(
                          buttonVariants({ variant: "gold", size: "lg" }),
                          "relative z-10 w-full rounded-[12px] sm:w-auto"
                        )}
                      >
                        Sign up now
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </MagneticButton>

                  <MagneticButton className="w-full sm:w-auto" strength={0.15}>
                    <Link
                      href="/demo-test"
                      className={cn(
                        buttonVariants({ variant: "outlineLight", size: "lg" }),
                        "w-full rounded-xl backdrop-blur-md sm:w-auto"
                      )}
                    >
                      Try free 10-MCQ demo
                    </Link>
                  </MagneticButton>
                </div>

                <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-[#FDE047]" />
                    Server-timed &amp; autosaved
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#FDE047]" />
                    No login needed for demo
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-[#FDE047]" />
                    One account, one active session
                  </span>
                </div>

                <p className="mt-6 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-xs leading-relaxed text-[#CBD5E1] backdrop-blur-md">
                  <strong className="text-white">Independent Platform:</strong>{" "}
                  Buraq Academy is a private educational preparation academy and
                  is <strong>not affiliated</strong> with ETEA or any Government
                  department.
                </p>
              </AnimatedContent>
            </div>

            {/* Live Interactive 3D-Tilted CBT Simulator */}
            <AnimatedContent
              delayMs={220}
              direction="left"
              className="lg:col-span-5"
            >
              <InteractiveHeroCbt />
            </AnimatedContent>
          </div>
        </section>

        {/* 2. Infinite Scrolling Marquee Ticker */}
        <MarqueeStrip />

        {/* 3. Animated Trust & Metrics Strip */}
        <section
          className="border-b transition-colors duration-300"
          style={{
            backgroundColor: "var(--theme-section-alt)",
            borderColor: "var(--theme-card-border)",
          }}
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-10 sm:gap-6 sm:px-6 lg:grid-cols-4 lg:px-8">
            {[
              {
                value: 20,
                suffix: "+",
                label: "Full-Length Timed CBTs",
                sub: "PST, CT, SST & all cadres",
                icon: Clock,
              },
              {
                value: 300,
                suffix: "+",
                label: "Concurrent Exam Capacity",
                sub: "Zero-lag server timer",
                icon: Cpu,
              },
              {
                value: 100,
                suffix: "%",
                label: "Nastaliq Urdu & Arabic RTL",
                sub: "Mobile & desktop ready",
                icon: Languages,
              },
              {
                value: 1,
                prefix: "< ",
                suffix: "s",
                label: "Server Autosave Speed",
                sub: "Offline retry queue",
                icon: ShieldCheck,
              },
            ].map((stat, idx) => (
              <AnimatedContent key={stat.label} delayMs={idx * 70}>
                <div
                  className="group flex h-full flex-col items-center rounded-2xl border p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
                  style={{
                    backgroundColor: "var(--theme-card-subtle)",
                    borderColor: "var(--theme-card-border)",
                  }}
                >
                  <span
                    className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110"
                    style={{
                      backgroundColor: "var(--theme-accent-soft)",
                      color: "var(--theme-accent)",
                    }}
                  >
                    <stat.icon className="h-5 w-5" />
                  </span>
                  <p
                    className="text-3xl font-extrabold tabular-nums sm:text-4xl"
                    style={{ color: "var(--theme-accent)" }}
                  >
                    <CountUp
                      to={stat.value}
                      prefix={stat.prefix}
                      suffix={stat.suffix}
                    />
                  </p>
                  <p className="mt-1.5 text-xs font-bold sm:text-sm">
                    {stat.label}
                  </p>
                  <p
                    className="mt-0.5 text-[11px]"
                    style={{ color: "var(--theme-ink-secondary)" }}
                  >
                    {stat.sub}
                  </p>
                </div>
              </AnimatedContent>
            ))}
          </div>
        </section>

        {/* 4. Magic Bento Grid — Platform Capabilities Showcase */}
        <section
          id="features"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <AnimatedContent className="max-w-2xl">
            <Badge variant="gold" className="mb-2.5">
              Built for Real Exam Performance
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Everything You Need to Top ETEA Teaching Tests
            </h2>
            <p
              className="mt-3 text-sm sm:text-base"
              style={{ color: "var(--theme-ink-secondary)" }}
            >
              Engineered specifically for KP candidates on mobile data and
              desktop—combining serious exam security with effortless UX.
            </p>
          </AnimatedContent>

          <div className="mt-10 grid gap-5 md:grid-cols-6">
            {/* Tile 1: Wide CBT Engine */}
            <AnimatedContent className="md:col-span-4">
              <SpotlightCard className="h-full p-7">
                <div className="flex h-full flex-col justify-between gap-6">
                  <div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1D4ED8]/15 text-[#1D4ED8]">
                      <Clock className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-xl font-extrabold">
                      Server-Timed CBT Engine with Offline Autosave
                    </h3>
                    <p
                      className="mt-2 max-w-xl text-sm leading-relaxed"
                      style={{ color: "var(--theme-ink-secondary)" }}
                    >
                      Every answer saves instantly to PostgreSQL with a client
                      retry queue so flaky 3G/4G drops never lose your progress.
                      Randomized question order, review palette, and idempotent
                      auto-submission at 00:00.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-3 rounded-2xl border p-4 text-xs" style={{ backgroundColor: "var(--theme-card-subtle)", borderColor: "var(--theme-card-border)" }}>
                    <div>
                      <p style={{ color: "var(--theme-ink-secondary)" }}>Timer</p>
                      <p className="mt-0.5 font-mono font-bold">Server-Synced</p>
                    </div>
                    <div>
                      <p style={{ color: "var(--theme-ink-secondary)" }}>Answer Key</p>
                      <p className="mt-0.5 font-bold text-[#059669]">Never Leaked</p>
                    </div>
                    <div>
                      <p style={{ color: "var(--theme-ink-secondary)" }}>Protection</p>
                      <p className="mt-0.5 font-bold">Watermarked</p>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            </AnimatedContent>

            {/* Tile 2: Urdu & Arabic RTL */}
            <AnimatedContent delayMs={80} className="md:col-span-2">
              <SpotlightCard className="h-full p-7">
                <div className="flex h-full flex-col justify-between gap-5">
                  <div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4A017]/15 text-[#A16207]">
                      <Languages className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-extrabold">
                      Native Urdu &amp; Arabic RTL
                    </h3>
                    <p
                      className="mt-2 text-sm"
                      style={{ color: "var(--theme-ink-secondary)" }}
                    >
                      Automatic script detection renders Urdu and Islamiat
                      questions cleanly right-to-left with generous line spacing.
                    </p>
                  </div>
                  <div
                    dir="rtl"
                    className="rtl-content rounded-2xl border p-3.5 text-sm font-bold"
                    style={{
                      backgroundColor: "var(--theme-card-subtle)",
                      borderColor: "var(--theme-card-border)",
                    }}
                  >
                    اردو قواعد اور اسلامیات کے سوالات صاف اور درست دائیں سے بائیں
                  </div>
                </div>
              </SpotlightCard>
            </AnimatedContent>

            {/* Tile 3: Subject Analytics */}
            <AnimatedContent delayMs={120} className="md:col-span-2">
              <SpotlightCard className="h-full p-7">
                <div className="flex h-full flex-col justify-between gap-5">
                  <div>
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#059669]/15 text-[#059669]">
                      <BarChart3 className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-lg font-extrabold">
                      Weak-Subject Analytics
                    </h3>
                    <p
                      className="mt-2 text-sm"
                      style={{ color: "var(--theme-ink-secondary)" }}
                    >
                      Spot weak subjects immediately after every test and track
                      score growth over time.
                    </p>
                  </div>
                  <div className="space-y-2 text-xs">
                    {[
                      { label: "Urdu", pct: 92, color: "bg-[#059669]" },
                      { label: "Pedagogy", pct: 84, color: "bg-[#1D4ED8]" },
                      { label: "Science", pct: 56, color: "bg-[#D97706]" },
                    ].map((bar) => (
                      <div key={bar.label} className="space-y-1">
                        <div className="flex justify-between font-semibold">
                          <span>{bar.label}</span>
                          <span className="tabular-nums">{bar.pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]/40">
                          <div
                            className={cn("h-full rounded-full", bar.color)}
                            style={{ width: `${bar.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </SpotlightCard>
            </AnimatedContent>

            {/* Tile 4: Single-Session Anti-Sharing */}
            <AnimatedContent delayMs={160} className="md:col-span-2">
              <SpotlightCard className="h-full p-7">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#DC2626]/15 text-[#DC2626]">
                  <Lock className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-extrabold">
                  One Account, One Person
                </h3>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: "var(--theme-ink-secondary)" }}
                >
                  Log in from any phone or laptop—only one session stays active
                  at a time, with simultaneous-exam blocking and suspicious
                  login monitoring.
                </p>
              </SpotlightCard>
            </AnimatedContent>

            {/* Tile 5: Notes, Lectures & AI Bank */}
            <AnimatedContent delayMs={200} className="md:col-span-2">
              <SpotlightCard className="h-full p-7">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#7C3AED]/15 text-[#7C3AED]">
                  <Cpu className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-extrabold">
                  Notes, Videos &amp; Merit Tool
                </h3>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: "var(--theme-ink-secondary)" }}
                >
                  Access course-gated PDF notes, recorded lectures, live class
                  links, official payment receipts, and the KP teaching merit
                  calculator in one portal.
                </p>
              </SpotlightCard>
            </AnimatedContent>
          </div>
        </section>

        {/* 5. Featured Courses & Test Series */}
        <section
          id="courses"
          className="border-y py-20 transition-colors duration-300"
          style={{
            backgroundColor: "var(--theme-section-alt)",
            borderColor: "var(--theme-card-border)",
          }}
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <AnimatedContent>
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <Badge variant="gold" className="mb-2.5">
                    Spring 2026 Admissions Open
                  </Badge>
                  <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                    Featured Courses &amp; Test Series
                  </h2>
                  <p
                    className="mt-2 max-w-2xl text-sm sm:text-base"
                    style={{ color: "var(--theme-ink-secondary)" }}
                  >
                    Structured batches for PST, CT, and SST candidates with
                    manual payment verification and instant portal activation.
                  </p>
                </div>
                <Link
                  href="/signup"
                  className={cn(
                    buttonVariants({ variant: "gold", size: "sm" })
                  )}
                >
                  Register Now
                </Link>
              </div>
            </AnimatedContent>

            <div
              className={cn(
                "mt-10 grid gap-6",
                DEMO_COURSES.length === 1
                  ? "mx-auto max-w-4xl grid-cols-1"
                  : "md:grid-cols-3"
              )}
            >
              {DEMO_COURSES.map((course, idx) => (
                <AnimatedContent key={course.slug} delayMs={idx * 90}>
                  <div className="featured-course-ring">
                    <div
                      className="relative z-10 overflow-hidden rounded-[24px]"
                      style={{ backgroundColor: "var(--theme-card-bg)" }}
                    >
                      {/* Top Luxury Course Header Banner */}
                      <div
                        className="relative overflow-hidden px-6 py-7 text-white sm:px-8"
                        style={{ backgroundColor: "var(--theme-hero-bg)" }}
                      >
                        <AuroraBackground />
                        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="mb-2.5 flex flex-wrap items-center gap-2">
                              <Badge variant="gold">{course.cadreBadge}</Badge>
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                                <Sparkles className="h-3 w-3" />
                                Everything Included
                              </span>
                            </div>
                            <h3 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                              {course.title}
                            </h3>
                          </div>
                          <div className="shrink-0 rounded-2xl border border-white/15 bg-white/10 px-5 py-3 text-left backdrop-blur-md sm:text-right">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CBD5E1]">
                              One-Time Fee
                            </p>
                            <p className="text-2xl font-extrabold text-[#FDE047] sm:text-3xl">
                              {course.feeLabel}
                            </p>
                            <p className="text-[11px] text-[#CBD5E1]">
                              {course.durationLabel}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Body & Highlights */}
                      <div className="p-6 sm:p-8">
                        <p
                          className="text-sm leading-relaxed sm:text-base"
                          style={{ color: "var(--theme-ink-secondary)" }}
                        >
                          {course.description}
                        </p>

                        <ul
                          className="mt-6 grid gap-3 text-sm sm:grid-cols-2"
                          style={{ color: "var(--theme-ink-secondary)" }}
                        >
                          {course.highlights.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 rounded-xl border p-3 transition-colors"
                              style={{
                                backgroundColor: "var(--theme-card-subtle)",
                                borderColor: "var(--theme-card-border)",
                              }}
                            >
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>

                        {/* Official Easypaisa Payment Strip + CTA */}
                        <div
                          className="mt-7 flex flex-col gap-4 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                          style={{
                            backgroundColor: "var(--theme-card-subtle)",
                            borderColor: "var(--theme-card-border)",
                          }}
                        >
                          <div className="space-y-1 text-xs sm:text-sm">
                            <p className="font-extrabold uppercase tracking-wider text-[#059669]">
                              Official Easypaisa Account
                            </p>
                            <p className="font-mono text-base font-extrabold">
                              {DEMO_PAYMENT_INSTRUCTIONS.accountNumber}
                            </p>
                            <p style={{ color: "var(--theme-ink-secondary)" }}>
                              Title:{" "}
                              <strong
                                style={{ color: "var(--theme-ink-primary)" }}
                              >
                                {DEMO_PAYMENT_INSTRUCTIONS.accountTitle}
                              </strong>
                            </p>
                          </div>

                          <MagneticButton className="w-full sm:w-auto">
                            <Link
                              href={`/signup?course=${encodeURIComponent(course.slug)}`}
                              className={cn(
                                buttonVariants({
                                  variant: "gold",
                                  size: "lg",
                                }),
                                "w-full rounded-xl shadow-lg sm:w-auto"
                              )}
                            >
                              Enroll Now — {course.feeLabel}
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </MagneticButton>
                        </div>
                      </div>
                    </div>
                  </div>
                </AnimatedContent>
              ))}
            </div>
          </div>
        </section>

        {/* 6. How It Works in 3 Steps */}
        <section
          id="how-it-works"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <AnimatedContent className="max-w-2xl">
            <Badge variant="blue" className="mb-2.5">
              Simple Manual Onboarding
            </Badge>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Start Preparing in Three Easy Steps
            </h2>
          </AnimatedContent>

          <div className="relative mt-10">
            {/* Desktop connecting gradient timeline */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[16%] right-[16%] top-12 hidden h-0.5 md:block"
              style={{
                background:
                  "linear-gradient(90deg, var(--theme-accent), var(--theme-gold), #059669)",
                opacity: 0.35,
              }}
            />
            <div className="relative z-10 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Sign Up",
                icon: UserCheck,
                body: "Create your account with your full name, unique mobile number, email, and password.",
              },
              {
                step: "02",
                title: "Pay & Upload Receipt",
                icon: FileCheck2,
                body: "Transfer via Easypaisa (0345 3027074 — Farooq Ahmad Khan) and upload a clear photo or PDF of your receipt.",
              },
              {
                step: "03",
                title: "Get Approved & Start CBTs",
                icon: GraduationCap,
                body: "Admin verifies your receipt, issues an official receipt number, and unlocks your full portal.",
              },
            ].map((item, idx) => (
              <AnimatedContent key={item.step} delayMs={idx * 100}>
                <SpotlightCard className="h-full p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0B1F3A] text-[#FDE047] shadow-md">
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-3xl font-extrabold opacity-25">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold">{item.title}</h3>
                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: "var(--theme-ink-secondary)" }}
                  >
                    {item.body}
                  </p>
                </SpotlightCard>
              </AnimatedContent>
            ))}
            </div>
          </div>
        </section>

        {/* 7. Free Resources, Faculty & Success Stories */}
        <section
          id="faculty"
          className="border-y py-20 transition-colors duration-300"
          style={{
            backgroundColor: "var(--theme-section-alt)",
            borderColor: "var(--theme-card-border)",
          }}
        >
          <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
            {/* Free Resources */}
            <div>
              <AnimatedContent className="max-w-2xl">
                <Badge variant="neutral" className="mb-2">
                  Open Access
                </Badge>
                <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Free Preparation Resources
                </h2>
              </AnimatedContent>
              <div className="mt-6 grid gap-6 md:grid-cols-3">
                {DEMO_FREE_RESOURCES.map((res, idx) => (
                  <AnimatedContent key={res.title} delayMs={idx * 80}>
                    <SpotlightCard className="h-full p-6">
                      <div className="mb-3 flex items-center gap-2">
                        <BookOpen
                          className="h-4 w-4"
                          style={{ color: "var(--theme-accent)" }}
                        />
                        <Badge variant="blue">{res.type}</Badge>
                      </div>
                      <h3 className="text-base font-extrabold">{res.title}</h3>
                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{ color: "var(--theme-ink-secondary)" }}
                      >
                        {res.description}
                      </p>
                    </SpotlightCard>
                  </AnimatedContent>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 8. Announcements & Contact */}
        <section
          id="announcements"
          className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            <AnimatedContent className="lg:col-span-7">
              <div className="flex items-center gap-2">
                <Megaphone
                  className="h-5 w-5"
                  style={{ color: "var(--theme-accent)" }}
                />
                <h2 className="text-2xl font-extrabold tracking-tight">
                  Latest Announcements
                </h2>
              </div>
              <div className="mt-6 space-y-4">
                {DEMO_ANNOUNCEMENTS.map((notice) => (
                  <SpotlightCard key={notice.title} className="p-5">
                    <Badge variant="blue" className="mb-2">
                      {notice.date}
                    </Badge>
                    <h3 className="font-bold">{notice.title}</h3>
                    <p
                      className="mt-1.5 text-sm"
                      style={{ color: "var(--theme-ink-secondary)" }}
                    >
                      {notice.summary}
                    </p>
                  </SpotlightCard>
                ))}
              </div>
            </AnimatedContent>

            <AnimatedContent delayMs={120} className="lg:col-span-5">
              <div
                id="contact"
                className="relative overflow-hidden rounded-3xl border border-white/15 p-7 text-white shadow-2xl"
                style={{ backgroundColor: "var(--theme-hero-bg)" }}
              >
                <AuroraBackground />
                <div className="relative z-10 space-y-5">
                  <div>
                    <Badge variant="gold" className="mb-2.5 w-fit">
                      Student Support
                    </Badge>
                    <h3 className="text-2xl font-extrabold text-white">
                      Contact Buraq Academy
                    </h3>
                    <p className="mt-1.5 text-sm text-[#CBD5E1]">
                      Questions about enrollment, payment approval, or mock exam
                      schedules? Reach out directly.
                    </p>
                  </div>

                  <div className="space-y-2.5 text-sm text-[#E2E8F0]">
                    <p className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 text-[#FDE047]" />
                      <span>{DEMO_PAYMENT_INSTRUCTIONS.whatsappDisplay}</span>
                    </p>
                    <p className="flex items-center gap-2.5">
                      <MapPin className="h-4 w-4 text-[#FDE047]" />
                      <span>{DEMO_PAYMENT_INSTRUCTIONS.location}</span>
                    </p>
                  </div>

                  <a
                    href={DEMO_PAYMENT_INSTRUCTIONS.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className={cn(
                      buttonVariants({ variant: "gold", size: "lg" }),
                      "w-full shadow-lg shadow-[#D4A017]/25"
                    )}
                  >
                    <MessageCircle className="h-4 w-4" />
                    Chat on WhatsApp
                  </a>

                  <p className="text-xs text-[#94A3B8]">
                    Email: {DEMO_PAYMENT_INSTRUCTIONS.supportEmail}
                  </p>
                </div>
              </div>
            </AnimatedContent>
          </div>
        </section>
        {/* 9. Frequently Asked Questions (Animated Accordion) */}
        <section
          id="faq"
          className="border-t py-20 transition-colors duration-300"
          style={{
            backgroundColor: "var(--theme-section-alt)",
            borderColor: "var(--theme-card-border)",
          }}
        >
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <AnimatedContent className="text-center">
              <Badge variant="blue" className="mb-2.5">
                Common Questions
              </Badge>
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
                Frequently Asked Questions
              </h2>
              <p
                className="mx-auto mt-2.5 max-w-xl text-sm sm:text-base"
                style={{ color: "var(--theme-ink-secondary)" }}
              >
                Everything you need to know about enrollment, manual payment
                approval, and our timed CBT engine.
              </p>
            </AnimatedContent>

            <AnimatedContent delayMs={100} className="mt-10">
              <FaqAccordion />
            </AnimatedContent>
          </div>
        </section>
      </main>

      {/* Floating WhatsApp Support Pulse Button */}
      <a
        href={DEMO_PAYMENT_INSTRUCTIONS.whatsappHref}
        target="_blank"
        rel="noreferrer"
        aria-label="Chat with Buraq Academy on WhatsApp"
        className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-xl shadow-[#16A34A]/35 transition-transform hover:scale-110"
      >
        <span
          aria-hidden="true"
          className="ping-slow absolute inset-0 rounded-full bg-[#22C55E]"
        />
        <MessageCircle className="relative z-10 h-6 w-6" />
      </a>

      {/* Footer */}
      <footer
        className="text-[#CBD5E1] transition-colors duration-300"
        style={{ backgroundColor: "var(--theme-footer-bg)" }}
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-8 md:flex-row md:items-center">
            <BrandLogo darkText={false} />
            <div className="flex flex-wrap gap-6 text-sm">
              <Link href="/policies/privacy" className="hover:text-white">
                Privacy Policy
              </Link>
              <Link href="/policies/terms" className="hover:text-white">
                Terms of Service
              </Link>
              <Link href="/policies/refund" className="hover:text-white">
                Refund Policy
              </Link>
              <Link href="/demo-test" className="hover:text-white">
                Free Demo CBT
              </Link>
            </div>
          </div>
          <div className="mt-6 flex flex-col justify-between gap-3 text-xs text-[#94A3B8] sm:flex-row">
            <p>
              © {new Date().getFullYear()} Buraq Academy. All rights reserved.
            </p>
            <p>
              Disclaimer: Independent preparation platform — not officially
              affiliated with ETEA or any Government agency.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
