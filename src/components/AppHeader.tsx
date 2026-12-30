import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Menu,
  X,
  LayoutDashboard,
  Map,
  Sparkles,
  Gauge,
  HelpCircle,
  User,
  LogOut,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import type { UserProfile } from "@/lib/storage";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const NAV = [
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { to: "/timeline", key: "timeline", icon: Map },
  { to: "/readiness", key: "readiness", icon: Gauge },
  { to: "/assistant", key: "assistant", icon: Sparkles },
  { to: "/help", key: "help", icon: HelpCircle },
] as const;

export function AppHeader({
  profile,
  onReset,
  showNav = true,
}: {
  profile?: UserProfile | null;
  onReset?: () => void;
  showNav?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const hasProfile = !!profile;
  const { t } = useTranslation();
  const { user, isAuthenticated, loading: authLoading, signOut } = useAuth();

  const userLabel = user?.displayName?.trim() || user?.email?.split("@")[0] || "Account";

  async function handleSignOut() {
    try {
      await signOut();
      toast.success("Signed out");
      navigate({ to: "/" });
    } catch {
      toast.error("Failed to sign out. Please try again.");
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <img
            src="/logo.png"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-lg border border-border object-cover"
          />
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            {t("common:app.name")}
          </span>
        </Link>

        {showNav && hasProfile && (
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-primary-soft text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0" />
                  {t(`common:nav.${item.key}`)}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center sm:flex">
            <LanguageSwitcher compact />
          </div>

          <div className="hidden h-4 w-px bg-border sm:block" aria-hidden="true" />

          {!authLoading && isAuthenticated && user && (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/profile"
                className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
                title={user.email || userLabel}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    className="h-4 w-4 shrink-0 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <User className="h-3.5 w-3.5 shrink-0 text-primary" />
                )}
                <span className="max-w-[120px] truncate">{userLabel}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-card px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </div>
          )}

          {!authLoading && !isAuthenticated && (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                to="/login"
                className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-primary px-3 text-[13px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Sign up
              </Link>
            </div>
          )}

          {showNav && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground md:hidden"
              aria-label={open ? t("common:header.menuClose") : t("common:header.menuOpen")}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {open && showNav && (
        <div className="border-t border-border bg-card px-4 py-3 md:hidden">
          <div className="mb-3 flex items-center justify-between sm:hidden">
            <LanguageSwitcher compact />
          </div>
          <nav className="grid gap-1">
            {hasProfile &&
              NAV.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-primary-soft font-medium text-primary"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {t(`common:nav.${item.key}`)}
                  </Link>
                );
              })}

            <div className="my-1 h-px bg-border" />

            {isAuthenticated && user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <User className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{userLabel}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    handleSignOut();
                  }}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  Sign out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-card text-sm font-medium text-foreground hover:bg-muted"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Sign up
                </Link>
              </div>
            )}

            {onReset && hasProfile && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onReset();
                }}
                className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
              >
                <X className="h-4 w-4 shrink-0" />
                {t("common:header.resetEverything")}
              </button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
