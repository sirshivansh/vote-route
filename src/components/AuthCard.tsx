import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { getAuthErrorMessage, isPopupClosedError } from "@/services/firebase";
import { sanitizeRedirectPath } from "@/lib/redirect";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthCardProps {
  mode: "login" | "signup";
  redirectTo?: string;
}

export function AuthCard({ mode, redirectTo }: AuthCardProps) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();
  const { signIn, signUp, signInGoogle, resetPassword, firebaseConfigured } = useAuth();
  const targetPath = sanitizeRedirectPath(redirectTo, "/dashboard");

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showRedirectHint, setShowRedirectHint] = useState(false);

  function validate(): string | null {
    const trimmedEmail = email.trim();
    if (isSignup && displayName.trim().length > 0 && displayName.trim().length < 2) {
      return "Name must be at least 2 characters.";
    }
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      return "Enter a valid email address.";
    }
    if (!password) {
      return "Enter your password.";
    }
    if (isSignup && password.length < 6) {
      return "Password must be at least 6 characters.";
    }
    if (isSignup && password !== confirmPassword) {
      return "Passwords do not match.";
    }
    return null;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setShowRedirectHint(false);

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await signUp(email, password, displayName);
        toast.success("Account created");
      } else {
        await signIn(email, password);
        toast.success("Signed in");
      }
      navigate({ href: targetPath, replace: true });
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleSignIn(forceRedirect = false) {
    setError(null);
    setNotice(null);
    setShowRedirectHint(false);
    setGoogleLoading(true);
    try {
      const signedInUser = await signInGoogle(forceRedirect ? { forceRedirect: true } : undefined);
      if (signedInUser) {
        toast.success("Signed in with Google");
        navigate({ href: targetPath, replace: true });
      }
      // When signedInUser is null, signInWithRedirect has been triggered.
    } catch (err) {
      if (isPopupClosedError(err)) {
        setNotice("Sign-in window closed before finishing.");
        setShowRedirectHint(true);
      } else {
        setError(getAuthErrorMessage(err));
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);
    setNotice(null);
    setShowRedirectHint(false);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setError("Enter your email above to receive a reset link.");
      return;
    }
    setResetLoading(true);
    try {
      await resetPassword(trimmedEmail);
      setNotice(`Reset link sent to ${trimmedEmail}.`);
    } catch (err) {
      setError(getAuthErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  }

  const busy = submitting || googleLoading || resetLoading;
  const inputClass =
    "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground/60 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

  return (
    <div className="mx-auto w-full max-w-[396px]">
      <div className="rounded-[12px] border border-border/80 bg-card p-7 shadow-sm">
        {/* Minimal brand header */}
        <div className="mb-6">
          <img
            src="/logo.png"
            alt="VoteRoute"
            width={40}
            height={40}
            className="mb-4 h-10 w-10 rounded-[10px] border border-border/60 object-cover"
          />
          <h1 className="text-[20px] font-semibold leading-tight tracking-[-0.02em] text-foreground">
            {isSignup ? "Create an account" : "Sign in to VoteRoute"}
          </h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {isSignup
              ? "Save your voting checklist, documents, and readiness score."
              : "Pick up your voting roadmap where you left off."}
          </p>
        </div>

        {!firebaseConfigured && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-[8px] border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:text-amber-200"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>
              Firebase keys are missing. Set <code>VITE_FIREBASE_*</code> in <code>.env</code> or
              Render Environment settings.
            </span>
          </div>
        )}

        {/* Primary SSO action */}
        <button
          type="button"
          onClick={() => handleGoogleSignIn(false)}
          disabled={busy || !firebaseConfigured}
          className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-[8px] border border-border bg-background px-4 text-[13px] font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
        >
          {googleLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden />
          ) : (
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
          )}
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
            or
          </span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Calm inline feedback */}
        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-[8px] border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs leading-relaxed text-destructive"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
            <span>{error}</span>
          </div>
        )}

        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-start gap-2 rounded-[8px] border border-border bg-muted/60 px-3 py-2.5 text-xs leading-relaxed text-foreground"
          >
            {showRedirectHint ? (
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
            ) : (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf" aria-hidden />
            )}
            <div className="space-y-1">
              <p>{notice}</p>
              {showRedirectHint && (
                <button
                  type="button"
                  onClick={() => handleGoogleSignIn(true)}
                  disabled={busy}
                  className="font-medium text-primary hover:underline disabled:opacity-60"
                >
                  Use full-page redirect instead →
                </button>
              )}
            </div>
          </div>
        )}

        {/* Email / password form */}
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {isSignup && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-foreground/90">
                Full name <span className="font-normal text-muted-foreground">(optional)</span>
              </span>
              <input
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your full name"
                disabled={busy}
                className={inputClass}
              />
            </label>
          )}

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-foreground/90">Email</span>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              disabled={busy}
              className={inputClass}
            />
          </label>

          <label className="block">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-foreground/90">Password</span>
              {!isSignup && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={busy}
                  className="text-xs text-muted-foreground hover:text-foreground hover:underline disabled:opacity-60"
                >
                  {resetLoading ? "Sending..." : "Forgot password?"}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isSignup ? "Minimum 6 characters" : "••••••••"}
                disabled={busy}
                className={`${inputClass} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </label>

          {isSignup && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-foreground/90">
                Confirm password
              </span>
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                disabled={busy}
                className={inputClass}
              />
            </label>
          )}

          <button
            type="submit"
            disabled={busy || !firebaseConfigured}
            className="mt-1 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {isSignup ? "Create account" : "Sign in"}
          </button>
        </form>
      </div>

      {/* Subtle footer toggle outside card */}
      <p className="mt-5 text-center text-[13px] text-muted-foreground">
        {isSignup ? "Already have an account? " : "Don't have an account? "}
        <Link
          to={isSignup ? "/login" : "/signup"}
          search={redirectTo ? { redirect: targetPath } : {}}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {isSignup ? "Sign in" : "Sign up"}
        </Link>
      </p>
    </div>
  );
}
