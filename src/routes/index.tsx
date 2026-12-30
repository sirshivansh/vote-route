import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  Compass,
  Gauge,
  Check,
  ExternalLink,
  ListChecks,
  MessageSquareText,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { getGoals, type GoalId } from "@/lib/journey";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { TrustBar } from "@/components/TrustBar";
import { AssistantFab } from "@/components/AssistantFab";
import { OnboardingDialog } from "@/components/OnboardingDialog";
import { ReadinessRing } from "@/components/ReadinessRing";
import { GoalIcon } from "@/components/GoalIcon";
import { useProfile, clearProfile } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "VoteRoute — Your Personal Voting Journey Assistant" },
      {
        name: "description",
        content:
          "VoteRoute is the GPS for your vote. From registration to election day — personalised, step by step, in plain English.",
      },
      { property: "og:title", content: "VoteRoute — The GPS for your vote" },
      {
        property: "og:description",
        content: "Don't just understand elections — complete your voting journey, step by step.",
      },
    ],
  }),
  component: Index,
});

const SAMPLE_ITEMS = [
  { id: "age", label: "Confirm eligibility (18+ & residency)", weight: 30 },
  { id: "form6", label: "Submit Form 6 on voters.eci.gov.in", weight: 40 },
  { id: "booth", label: "Verify polling booth & ID proof", weight: 30 },
] as const;

function Index() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { profile, hydrated, setProfile } = useProfile();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [pendingGoal, setPendingGoal] = useState<GoalId>("register");
  const [checked, setChecked] = useState<string[]>(["age"]);
  const goals = getGoals(t);

  const previewScore = SAMPLE_ITEMS.reduce(
    (sum, item) => (checked.includes(item.id) ? sum + item.weight : sum),
    0,
  );

  function toggleSample(id: string) {
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function pickGoal(goal: GoalId) {
    setPendingGoal(goal);
    if (profile) {
      if (goal === "register") {
        navigate({ to: "/dashboard" });
      } else {
        navigate({ to: "/journey", search: { goal } });
      }
    } else {
      setShowOnboarding(true);
    }
  }

  function handleReset() {
    clearProfile();
    setProfile(null);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader profile={profile} onReset={handleReset} />
      <TrustBar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        {/* Split 2-column Hero */}
        <section className="grid items-center gap-10 pb-12 pt-10 sm:pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div>
            <div className="inline-flex items-center gap-2 rounded-md border border-leaf/25 bg-leaf/[0.06] px-2.5 py-1 text-xs font-medium text-leaf">
              <span className="h-1.5 w-1.5 rounded-full bg-leaf" />
              {t("common:home.eyebrow")}
            </div>

            <h1 className="mt-5 text-[2.4rem] font-bold leading-[1.06] tracking-tight text-foreground sm:text-5xl lg:text-[3.4rem]">
              {t("common:home.titlePrefix")}{" "}
              <span className="text-primary">{t("common:home.titleHighlight")}</span>{" "}
              {t("common:home.titleSuffix")}
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted-foreground sm:text-[17px]">
              {t("common:home.descriptionStart")}{" "}
              <span className="font-medium text-foreground">
                {t("common:home.descriptionEmphasis")}
              </span>{" "}
              {t("common:home.descriptionEnd")}
            </p>

            <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => (profile ? navigate({ to: "/dashboard" }) : setShowOnboarding(true))}
                className="group inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 sm:w-auto"
              >
                {profile ? t("common:home.openDashboard") : t("common:home.startJourney")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <a
                href="#goals"
                className="inline-flex h-11 w-full items-center justify-center rounded-lg border border-border bg-card px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:w-auto"
              >
                Explore paths
              </a>
            </div>
            <p className="mt-2.5 text-xs text-muted-foreground">
              {t("common:home.personalizeHint")}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <HeroPill icon={<ShieldCheck className="h-3.5 w-3.5 text-leaf" />}>
                {t("common:home.badges.eci")}
              </HeroPill>
              <HeroPill icon={<MapPin className="h-3.5 w-3.5 text-saffron" />}>
                {t("common:home.badges.location")}
              </HeroPill>
              <HeroPill icon={<Gauge className="h-3.5 w-3.5 text-primary" />}>
                {t("common:home.badges.readiness")}
              </HeroPill>
              <HeroPill icon={<Sparkles className="h-3.5 w-3.5 text-primary" />}>
                {t("common:home.badges.plain")}
              </HeroPill>
            </div>
          </div>

          {/* Interactive Readiness Preview Card */}
          <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-3.5">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Interactive Preview
                </div>
                <div className="mt-0.5 text-sm font-semibold text-foreground">
                  Voting Readiness Score
                </div>
              </div>
              <span className="rounded-md border border-leaf/25 bg-leaf/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-leaf">
                {checked.length}/3
              </span>
            </div>

            <div className="my-5 flex justify-center">
              <ReadinessRing
                score={previewScore}
                size={156}
                stroke={11}
                label="Readiness"
                sublabel={previewScore === 100 ? "Ready to vote" : "Click steps below"}
              />
            </div>

            <div className="space-y-2">
              {SAMPLE_ITEMS.map((item) => {
                const active = checked.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSample(item.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors",
                      active
                        ? "border-leaf/30 bg-leaf/[0.06] text-foreground"
                        : "border-border bg-background text-muted-foreground hover:border-primary/35 hover:text-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-5 w-5 shrink-0 place-items-center rounded border transition-colors",
                        active
                          ? "border-leaf bg-leaf text-leaf-foreground"
                          : "border-input bg-card",
                      )}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                    <span className="flex-1">{item.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      +{item.weight}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2x2 Bento Goal Grid */}
        <section
          id="goals"
          className="rounded-xl border border-border bg-card p-6 shadow-soft sm:p-8"
        >
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <Compass className="h-3.5 w-3.5" /> {t("common:home.goalStep")}
          </div>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {t("common:home.goalTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("common:home.goalDescription")}</p>

          <div className="mt-6 grid gap-3.5 sm:grid-cols-2">
            {goals.map((g) => (
              <GoalCard key={g.id} {...g} onPick={() => pickGoal(g.id)} />
            ))}
          </div>
        </section>

        {/* Connected Horizontal 3-Step Timeline */}
        <section className="mt-12">
          <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                How VoteRoute Works
              </div>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">
                From first question to election day
              </h2>
            </div>
          </div>

          <div className="relative grid gap-4 md:grid-cols-3">
            <div
              className="pointer-events-none absolute left-[16%] right-[16%] top-9 hidden h-px bg-border md:block"
              aria-hidden="true"
            />
            {[
              {
                n: "01",
                title: t("common:home.features.personalizedTitle"),
                body: t("common:home.features.personalizedBody"),
                widget: (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[11px] font-medium text-primary">
                      Maharashtra
                    </span>
                    <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                      First-time
                    </span>
                  </div>
                ),
                icon: <ListChecks className="h-4 w-4 text-primary" />,
              },
              {
                n: "02",
                title: t("common:home.features.readinessTitle"),
                body: t("common:home.features.readinessBody"),
                widget: (
                  <div className="mt-4 space-y-1.5">
                    <div className="flex justify-between text-[11px] font-medium">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="tabular-nums text-leaf">75%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full w-3/4 rounded-full bg-leaf" />
                    </div>
                  </div>
                ),
                icon: <Gauge className="h-4 w-4 text-leaf" />,
              },
              {
                n: "03",
                title: t("common:home.features.assistantTitle"),
                body: t("common:home.features.assistantBody"),
                widget: (
                  <div className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-[11px] text-muted-foreground">
                    <MessageSquareText className="h-3 w-3 text-primary" />
                    <span>&ldquo;What ID do I carry?&rdquo;</span>
                  </div>
                ),
                icon: <Sparkles className="h-4 w-4 text-saffron" />,
              },
            ].map((step) => (
              <div
                key={step.n}
                className="relative rounded-xl border border-border bg-card p-5 shadow-soft"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background font-mono text-xs font-semibold tabular-nums text-primary">
                    {step.n}
                  </span>
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-muted">
                    {step.icon}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                {step.widget}
              </div>
            ))}
          </div>
        </section>

        {/* Emerald-tinted ECI Trust Banner */}
        <section className="mt-12 flex flex-col justify-between gap-4 rounded-xl border border-leaf/25 bg-leaf/[0.06] p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-leaf/15 text-leaf">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-semibold text-foreground">
                {t("common:home.trustTitle")}
              </div>
              <div className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {t("common:home.trustBody")}
              </div>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href="https://voters.eci.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-leaf/30 bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              voters.eci.gov.in <ExternalLink className="h-3 w-3 text-muted-foreground" />
            </a>
            <a
              href="https://eci.gov.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-leaf px-3.5 text-xs font-medium text-leaf-foreground transition-colors hover:bg-leaf/90"
            >
              {t("common:actions.visitEci")} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>
      </main>

      <AppFooter />

      {hydrated && showOnboarding && (
        <OnboardingDialog
          defaultGoal={pendingGoal}
          onClose={() => setShowOnboarding(false)}
          onComplete={(p) => {
            setProfile(p);
            setShowOnboarding(false);
          }}
        />
      )}

      <AssistantFab />
    </div>
  );
}

function HeroPill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1">
      {icon} {children}
    </span>
  );
}

function GoalCard({
  title,
  subtitle,
  onPick,
  id,
}: {
  id: GoalId;
  emoji: string;
  title: string;
  subtitle: string;
  onPick: () => void;
}) {
  const recommended = id === "register";
  return (
    <button
      type="button"
      onClick={onPick}
      className="lift group relative flex items-start gap-4 rounded-xl border border-border bg-background p-5 text-left"
    >
      <div
        className={cn(
          "grid h-11 w-11 shrink-0 place-items-center rounded-lg transition-colors",
          recommended
            ? "bg-primary text-primary-foreground"
            : "bg-primary-soft text-primary group-hover:bg-primary group-hover:text-primary-foreground",
        )}
      >
        <GoalIcon id={id} className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[15px] font-semibold text-foreground">{title}</span>
          {recommended && (
            <span className="rounded-md bg-leaf/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-leaf">
              Recommended
            </span>
          )}
        </div>
        <div className="mt-1 text-sm leading-relaxed text-muted-foreground">{subtitle}</div>
      </div>
      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:translate-x-1 group-hover:text-primary" />
    </button>
  );
}
