import { ShieldCheck, Database, Zap } from "lucide-react";
import { getSystemStatus } from "@/services/firebase";
import { useEffect, useState } from "react";

export function StatusPanel() {
  const [status, setStatus] = useState(getSystemStatus());

  useEffect(() => {
    const timer = setInterval(() => {
      setStatus(getSystemStatus());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div
      className="mb-5 flex flex-wrap items-center gap-2"
      role="status"
      aria-label="System Status"
    >
      <StatusBadge icon={<ShieldCheck className="h-3 w-3" />} label="Auth" active={status.auth} />
      <StatusBadge
        icon={<Database className="h-3 w-3" />}
        label="Firestore"
        active={status.firestore}
      />
      <StatusBadge icon={<Zap className="h-3 w-3" />} label="AI Cloud" active={status.aiCloud} />
      <div className="ml-auto rounded-md border border-border bg-card px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
        v{status.version}
      </div>
    </div>
  );
}

function StatusBadge({
  icon,
  label,
  active,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
}) {
  return (
    <div
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
        active
          ? "border-leaf/25 bg-leaf/10 text-leaf"
          : "border-saffron/25 bg-saffron/10 text-saffron-foreground"
      }`}
    >
      {icon}
      <span>{label}</span>
      <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-leaf" : "bg-saffron"}`} />
    </div>
  );
}
