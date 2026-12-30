import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PageShell } from "@/components/PageShell";
import { AuthCard } from "@/components/AuthCard";
import { sanitizeRedirectPath } from "@/lib/redirect";
import { useAuth } from "@/lib/auth";

interface AuthSearch {
  redirect?: string;
}

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign In — VoteRoute" },
      { name: "description", content: "Sign in to access your VoteRoute dashboard and profile." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const { isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate({ to: sanitizeRedirectPath(redirect, "/dashboard") as never, replace: true });
    }
  }, [loading, isAuthenticated, redirect, navigate]);

  return (
    <PageShell showTrustBar={false}>
      <div className="flex min-h-[calc(100vh-14rem)] items-center justify-center py-6 sm:py-10">
        <AuthCard mode="login" redirectTo={redirect} />
      </div>
    </PageShell>
  );
}
