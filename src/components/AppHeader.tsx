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
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
          <img
            src="/logo.png"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 shrink-0 rounded-[8px] border border-border/60 object-cover"
          />
          <span className="text-[15px] font-semibold tracking-tight text-foreground">
            {t("common:app.name")}
          </span>
        </Link>

        {/* Primary nav */}
        {showNav && hasProfile && (
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 overflow-x-auto">
            {NAV.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                    active
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                  )}
                >
                  <item.icon className="h-3.5 w-3.5 shrink-0" />
                  {t(`common:nav.${item.key}`)}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right controls — single clean theme toggle (inside LanguageSwitcher) + auth actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:flex items-center">
            <LanguageSwitcher compact />
          </div>

          <div className="hidden sm:block h-4 w-px bg-border" aria-hidden="true" />

          {!authLoading && isAuthenticated && user && (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/profile"
                className="inline-flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-[8px] border border-border bg-card px-2.5 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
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
                  <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                )}
                <span className="max-w-[120px] truncate">{userLabel}</span>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-border bg-background px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden lg:inline">Sign out</span>
              </button>
            </div>
          )}

          {!authLoading && !isAuthenticated && (
            <div className="hidden sm:flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] border border-border bg-background px-3 text-[13px] font-medium text-foreground transition-colors hover:bg-muted"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-8 shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] bg-foreground px-3 text-[13px] font-medium text-background transition-opacity hover:opacity-90"
              >
                Sign up
              </Link>
            </div>
          )}

          {showNav && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="md:hidden inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label={open ? t("common:header.menuClose") : t("common:header.menuOpen")}
            >
              {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile menu */}
      {open && showNav && (
        <div className="md:hidden border-t border-border bg-background px-4 py-3">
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
                      "flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm transition-colors",
                      active
                        ? "bg-muted font-medium text-foreground"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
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
                  className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-sm text-foreground hover:bg-muted"
                >
                  <User className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{userLabel}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    handleSignOut();
                  }}
                  className="flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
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
                  className="inline-flex h-9 items-center justify-center rounded-[8px] border border-border bg-background text-sm font-medium text-foreground hover:bg-muted"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-9 items-center justify-center rounded-[8px] bg-foreground text-sm font-medium text-background hover:opacity-90"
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
                className="mt-1 flex items-center gap-2.5 rounded-[8px] px-3 py-2 text-left text-sm text-destructive hover:bg-destructive/10"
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
