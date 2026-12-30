import { useEffect, type ReactNode } from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { PageShell } from "@/components/PageShell";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentTarget = `${location.pathname}${location.searchStr || ""}`;

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate({
        to: "/login",
        search: { redirect: currentTarget },
        replace: true,
      });
    }
  }, [loading, isAuthenticated, navigate, currentTarget]);

  if (loading || !isAuthenticated) {
    return (
      <PageShell>
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden />
          <p className="text-sm text-muted-foreground">
            {loading ? "Checking your session..." : "Redirecting to sign in..."}
          </p>
        </div>
      </PageShell>
    );
  }

  return <>{children}</>;
}
