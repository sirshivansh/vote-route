import {
  FileText,
  BookOpen,
  ShieldCheck,
  Vote,
  MapPin,
  Sparkles,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import type { GoalId } from "@/lib/journey";

export function GoalIcon({
  id,
  className = "h-5 w-5",
}: {
  id: GoalId | string;
  className?: string;
}) {
  switch (id) {
    case "register":
      return <FileText className={className} />;
    case "eligibility":
      return <ShieldCheck className={className} />;
    case "understand":
      return <BookOpen className={className} />;
    case "voting-day":
      return <Vote className={className} />;
    default:
      return <ClipboardList className={className} />;
  }
}

export function StepIcon({
  stepId,
  className = "h-4 w-4",
}: {
  stepId: string;
  className?: string;
}) {
  switch (stepId) {
    case "s1":
      return <ShieldCheck className={className} />;
    case "s2":
      return <FileText className={className} />;
    case "s3":
      return <ClipboardList className={className} />;
    case "s4":
      return <CheckCircle2 className={className} />;
    case "s5":
      return <MapPin className={className} />;
    case "s6":
      return <BookOpen className={className} />;
    case "s7":
      return <Vote className={className} />;
    case "s8":
      return <Sparkles className={className} />;
    default:
      return <ClipboardList className={className} />;
  }
}
