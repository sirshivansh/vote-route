import React from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Check, Clock, CalendarDays, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { JourneyStep } from "@/lib/journey";

interface Props {
  step: JourneyStep;
  index: number;
  isDone: boolean;
  isActive?: boolean;
  href?: string;
  onComplete?: () => void;
  compact?: boolean;
}

export const StepCard = React.memo(function StepCard({
  step,
  index,
  isDone,
  isActive,
  href,
  onComplete,
  compact,
}: Props) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(
        "group relative flex gap-4 rounded-xl border bg-card p-5 transition-all",
        isActive
          ? "border-saffron/50 shadow-soft ring-1 ring-saffron/15"
          : isDone
            ? "border-leaf/30 bg-card"
            : "border-border shadow-soft hover:border-primary/35",
      )}
    >
      <div className="hidden shrink-0 flex-col items-center sm:flex">
        <div
          className={cn(
            "z-10 grid h-9 w-9 place-items-center rounded-lg border text-xs font-semibold tabular-nums transition-colors",
            isDone
              ? "border-leaf bg-leaf text-leaf-foreground"
              : isActive
                ? "border-saffron bg-saffron text-white"
                : "border-border bg-muted text-muted-foreground",
          )}
        >
          {isDone ? <Check className="h-4 w-4" /> : String(index + 1).padStart(2, "0")}
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-primary-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
            {t(`journey:phases.${step.phase}`)}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" /> {step.estimate}
          </span>
          {step.deadline && (
            <span className="inline-flex items-center gap-1 rounded-md border border-saffron/25 bg-saffron/10 px-2 py-0.5 text-[11px] font-medium text-saffron-foreground">
              <CalendarDays className="h-3 w-3" /> {step.deadline}
            </span>
          )}
          {isDone && (
            <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-leaf">
              <Check className="h-3.5 w-3.5" /> {t("common:status.done")}
            </span>
          )}
        </div>

        <h3
          className={cn(
            "mt-2 break-words text-base font-semibold tracking-tight sm:text-[17px]",
            isDone ? "text-muted-foreground" : "text-foreground",
          )}
        >
          {step.title}
        </h3>
        {!compact && (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.shortDesc}</p>
        )}

        <div className="mt-3.5 flex flex-wrap gap-2">
          {href && (
            <Link
              to={href}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-medium transition-colors",
                isDone
                  ? "border border-border bg-card text-foreground hover:bg-muted"
                  : "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {isDone ? t("common:actions.reviewStep") : t("common:actions.openStep")}
              <ArrowRight className="h-3 w-3" />
            </Link>
          )}
          {!isDone && onComplete && (
            <button
              type="button"
              onClick={onComplete}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-medium text-foreground transition-colors hover:border-leaf/40 hover:bg-leaf/10 hover:text-leaf"
            >
              <Check className="h-3 w-3" />
              {t("common:actions.markDone")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
});
