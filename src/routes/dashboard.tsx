import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  Sparkles,
  MapPin,
  Map,
  Gauge,
  RotateCcw,
  CheckCircle2,
  Clock,
  PartyPopper,
  AlertTriangle,
  ShieldCheck,
  ExternalLink,
  Search,
  Globe,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ReadinessRing } from "@/components/ReadinessRing";
import { AssistantFab } from "@/components/AssistantFab";
import { StepCard } from "@/components/StepCard";
import { InfoTip } from "@/components/InfoTip";
import {
  FIRST_TIME_VOTER_JOURNEY,
  PHASES,
  calcReadiness,
  readinessLabel,
  getNextStep,
} from "@/lib/journey";
import {
  useProfile,
  getCompleted,
  toggleCompleted,
  setCompleted as persistCompleted,
} from "@/lib/storage";
import { OnboardingDialog } from "@/components/OnboardingDialog";
import { checkMilestones, resetMilestones } from "@/lib/milestones";
import { cn } from "@/lib/utils";
import { logMilestoneEvent } from "@/services/firebase";
import { StatusPanel } from "@/components/StatusPanel";
import { BoothMap } from "@/components/BoothMap";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Your Dashboard — VoteRoute" },
      {
        name: "description",
        content:
          "Your voting journey at a glance — current step, readiness score, and quick actions.",
      },
    ],
  }),
  component: () => (
    <ProtectedRoute>
      <DashboardPage />
    </ProtectedRoute>
  ),
});

function DashboardPage() {
  const { profile, hydrated, setProfile } = useProfile();
  const steps = FIRST_TIME_VOTER_JOURNEY;
  const [completed, setCompletedState] = useState<string[]>([]);

  useEffect(() => {
    setCompletedState(getCompleted());
  }, []);

  const score = useMemo(() => calcReadiness(completed, steps), [completed, steps]);
  const scoreMeta = readinessLabel(score);
  const nextStep = useMemo(() => getNextStep(completed), [completed]);
  const allDone = score === 100;

  const phaseStatus = useMemo(
    () =>
      PHASES.map((phase) => {
        const phaseSteps = steps.filter((s) => s.phase === phase);
        const doneCount = phaseSteps.filter((s) => completed.includes(s.id)).length;
        return {
          name: phase,
          total: phaseSteps.length,
          done: doneCount,
          complete: doneCount === phaseSteps.length,
        };
      }),
    [completed, steps],
  );

  function markDone(id: string) {
    const wasDone = completed.includes(id);
    const prevScore = calcReadiness(completed, steps);
    const next = toggleCompleted(id);
    setCompletedState(next);
    const nextScore = calcReadiness(next, steps);
    if (!wasDone) {
      const step = steps.find((s) => s.id === id);
      toast.success("Step completed", {
        description: step ? `${step.title} · +${step.weight}% readiness` : undefined,
      });
      checkMilestones(prevScore, nextScore);
      logMilestoneEvent(id);
    }
  }

  function resetJourney() {
    persistCompleted([]);
    resetMilestones();
    setCompletedState([]);
    toast("Progress reset", { description: "Your journey has been cleared." });
  }

  if (hydrated && !profile) {
    return (
      <PageShell>
        <OnboardingDialog
          onClose={() => window.history.back()}
          onComplete={(p) => setProfile(p)}
          defaultGoal="register"
        />
      </PageShell>
    );
  }

  if (!hydrated) {
    return (
      <PageShell crumbs={[{ label: "Dashboard" }]}>
        <div className="space-y-5">
          <div className="skeleton h-20 w-full" />
          <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
            <div className="space-y-4">
              <div className="skeleton h-40 w-full" />
              <div className="skeleton h-32 w-full" />
            </div>
            <div className="skeleton h-72 w-full" />
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell crumbs={[{ label: "Dashboard" }]}>
      <StatusPanel />

      <section className="mb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {profile && (
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-saffron" />
              <span className="truncate">
                {profile.city}, {profile.state}
              </span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-md border border-leaf/25 bg-leaf/10 px-2 py-0.5 text-[11px] font-medium text-leaf">
            <ShieldCheck className="h-3 w-3" /> ECI-aligned roadmap
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
          {allDone
            ? "You are ready for election day"
            : `Welcome back${profile ? `, ${profile.city} voter` : ""}`}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          <span className="font-medium tabular-nums text-foreground">
            {completed.length} / {steps.length}
          </span>{" "}
          steps completed · {scoreMeta.label}
          {!allDone && (
            <>
              {" "}
              <InfoTip label="How readiness works">
                Your readiness score is weighted by step importance. Critical steps like
                registration and casting your vote contribute the most.
              </InfoTip>
            </>
          )}
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* Next Recommended Action */}
          {!allDone && nextStep && (
            <section className="rounded-xl border border-primary/25 bg-card p-6 shadow-soft">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-saffron">
                <span className="h-1.5 w-1.5 rounded-full bg-saffron" />
                Up next for you
              </div>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {nextStep.title}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {nextStep.shortDesc}
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/60 px-2.5 py-1 font-medium text-foreground">
                  <Clock className="h-3 w-3 text-muted-foreground" /> {nextStep.estimate}
                </span>
                {nextStep.deadline && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-saffron/25 bg-saffron/10 px-2.5 py-1 font-medium text-saffron-foreground">
                    <AlertTriangle className="h-3 w-3" /> {nextStep.deadline}
                  </span>
                )}
              </div>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  to="/step/$stepId"
                  params={{ stepId: nextStep.id }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                >
                  Open this step
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => markDone(nextStep.id)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:border-leaf/40 hover:bg-leaf/10 hover:text-leaf"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Mark as done
                </button>
              </div>
            </section>
          )}

          {allDone && (
            <Link
              to="/done"
              className="block rounded-xl border border-leaf/35 bg-leaf/[0.06] p-6 shadow-soft transition-colors hover:bg-leaf/[0.09]"
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-leaf">
                <PartyPopper className="h-3.5 w-3.5" /> Journey complete
              </div>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                View your completion summary →
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Every checklist item is done. Keep your ID proof handy on election day.
              </p>
            </Link>
          )}

          {/* Phase Progress */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Phase Progress
              </h3>
              <Link
                to="/timeline"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Full timeline <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {phaseStatus.map((p) => (
                <div
                  key={p.name}
                  className={cn(
                    "rounded-lg border p-3.5 transition-colors",
                    p.complete ? "border-leaf/30 bg-leaf/[0.06]" : "border-border bg-background",
                  )}
                >
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {p.name}
                  </div>
                  <div className="mt-1 text-xl font-bold tabular-nums text-foreground">
                    {p.done}
                    <span className="text-sm font-medium text-muted-foreground">/{p.total}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        p.complete ? "bg-leaf" : "bg-primary",
                      )}
                      style={{ width: `${(p.done / p.total) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Nearby Polling Stations & Venues */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Nearby Polling Stations &amp; Venues
              </h3>
              <span className="rounded-md border border-leaf/25 bg-leaf/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-leaf">
                Live GPS · Esri Satellite
              </span>
            </div>
            <BoothMap city={profile?.city} />
          </section>

          {/* Upcoming steps */}
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Upcoming Steps
              </h3>
              <Link
                to="/journey"
                search={{ goal: "register" }}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                View full journey <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <div className="space-y-3">
              {steps
                .filter((s) => !completed.includes(s.id))
                .slice(0, 3)
                .map((s) => {
                  const idx = steps.findIndex((x) => x.id === s.id);
                  return (
                    <StepCard
                      key={s.id}
                      step={s}
                      index={idx}
                      isDone={false}
                      isActive={s.id === nextStep?.id}
                      href={`/step/${s.id}`}
                      onComplete={() => markDone(s.id)}
                      compact
                    />
                  );
                })}
              {completed.length === steps.length && (
                <div className="rounded-xl border border-dashed border-leaf/40 bg-leaf/[0.04] p-8 text-center">
                  <PartyPopper className="mx-auto h-7 w-7 text-leaf" />
                  <p className="mt-2 text-sm text-muted-foreground">
                    Nothing left to do — you&apos;re voting-ready.
                  </p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Sidebar */}
        <aside className="space-y-4">
          <section className="rounded-xl border border-border bg-card p-5 text-center shadow-soft">
            <div className="flex justify-center">
              <ReadinessRing
                score={score}
                size={150}
                stroke={11}
                label="Readiness"
                sublabel={scoreMeta.label}
              />
            </div>
            <Link
              to="/readiness"
              className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted"
            >
              <Gauge className="h-3.5 w-3.5 text-primary" />
              View readiness report
            </Link>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Official ECI Links
            </h3>
            <div className="mt-3 space-y-2">
              <OfficialLink
                href="https://eci.gov.in/"
                icon={<Globe className="h-4 w-4" />}
                label="Election Commission of India"
              />
              <OfficialLink
                href="https://voters.eci.gov.in/"
                icon={<ShieldCheck className="h-4 w-4" />}
                label="voters.eci.gov.in"
              />
              <OfficialLink
                href="https://electoralsearch.eci.gov.in/"
                icon={<Search className="h-4 w-4" />}
                label="Booth & roll search"
              />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5 shadow-soft">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </h3>
            <div className="mt-3 space-y-2">
              <QuickLink
                to="/journey"
                search={{ goal: "register" }}
                icon={<ArrowRight className="h-4 w-4" />}
                label="Continue journey"
              />
              <QuickLink to="/timeline" icon={<Map className="h-4 w-4" />} label="View timeline" />
              <QuickLink
                to="/assistant"
                icon={<Sparkles className="h-4 w-4" />}
                label="Ask the assistant"
              />
            </div>
          </section>

          {completed.length > 0 && (
            <button
              type="button"
              onClick={resetJourney}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset progress
            </button>
          )}
        </aside>
      </div>

      <AssistantFab />
    </PageShell>
  );
}

function OfficialLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-leaf/40 hover:bg-leaf/[0.06]"
    >
      <span className="inline-flex min-w-0 items-center gap-2">
        <span className="shrink-0 text-leaf">{icon}</span>
        <span className="truncate">{label}</span>
      </span>
      <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground group-hover:text-leaf" />
    </a>
  );
}

function QuickLink({
  to,
  icon,
  label,
  search,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  search?: Record<string, string>;
}) {
  return (
    <Link
      to={to as never}
      search={search as never}
      className="group flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary-soft"
    >
      <span className="inline-flex items-center gap-2.5">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-primary-soft text-primary">
          {icon}
        </span>
        {label}
      </span>
      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}
