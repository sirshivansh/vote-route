import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  score: number; // 0-100
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
}

export const ReadinessRing = React.memo(function ReadinessRing({
  score,
  size = 180,
  stroke = 12,
  label,
  sublabel,
}: Props) {
  const [animated, setAnimated] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setAnimated(score));
    return () => cancelAnimationFrame(id);
  }, [score]);

  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.max(0, Math.min(100, animated)) / 100) * circumference;
  const isComplete = score >= 100;
  const strokeColor = isComplete ? "#059669" : "#1D4ED8";

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Voting readiness score: ${score}%`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="currentColor"
          className="text-muted"
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div
          className={cn(
            "text-3xl font-bold tracking-tight tabular-nums sm:text-4xl",
            isComplete ? "text-leaf" : "text-foreground",
          )}
        >
          {Math.round(animated)}
          <span className="text-base font-semibold text-muted-foreground sm:text-lg">%</span>
        </div>
        {label && (
          <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
        )}
        {sublabel && <div className="mt-0.5 text-[11px] text-muted-foreground">{sublabel}</div>}
      </div>
    </div>
  );
});
