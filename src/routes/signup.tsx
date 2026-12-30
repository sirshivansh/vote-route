import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PageShell } from "@/components/PageShell";
import { AuthCard } from "@/components/AuthCard";
import { sanitizeRedirectPath } from "@/lib/redirect";
import { useAuth } from "@/lib/auth";

interface AuthSearch {
  redirect?: string;
}

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign Up — VoteRoute" },
      {
        name: "description",
        content: "Create your VoteRoute account to save your personalized voting journey.",
      },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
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
        <AuthCard mode="signup" redirectTo={redirect} />
      </div>
    </PageShell>
  );
}
