import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  MapPin,
  User,
  Sparkles,
  Trash2,
  RotateCcw,
  Calendar,
  ShieldCheck,
  Sprout,
  Vote,
} from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/lib/auth";
import {
  useProfile,
  clearProfile,
  saveProfile,
  getCompleted,
  setCompleted as persistCompleted,
  INDIAN_STATES,
} from "@/lib/storage";
import { OnboardingDialog } from "@/components/OnboardingDialog";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile & Settings — VoteRoute" },
      { name: "description", content: "Manage your VoteRoute profile, location and progress." },
    ],
  }),
  component: () => (
    <ProtectedRoute>
      <ProfilePage />
    </ProtectedRoute>
  ),
});

function ProfilePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, hydrated, setProfile } = useProfile();
  const [age, setAge] = useState<number | "">("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [firstTime, setFirstTime] = useState<boolean>(true);
  const [completedCount, setCompletedCount] = useState(0);

  useEffect(() => {
    if (profile) {
      setAge(profile.age);
      setState(profile.state);
      setCity(profile.city);
      setFirstTime(profile.firstTimeVoter);
    }
    setCompletedCount(getCompleted().length);
  }, [profile]);

  function save() {
    if (typeof age !== "number" || !state || !city) return;
    const next = {
      age,
      state,
      city: city.trim(),
      firstTimeVoter: firstTime,
      createdAt: profile?.createdAt ?? new Date().toISOString(),
    };
    saveProfile(next);
    setProfile(next);
    toast.success("Profile saved");
  }

  function resetProgress() {
    persistCompleted([]);
    setCompletedCount(0);
    toast("Progress reset");
  }

  function deleteEverything() {
    clearProfile();
    setProfile(null);
    navigate({ to: "/" });
  }

  if (hydrated && !profile) {
    return (
      <PageShell>
        <OnboardingDialog
          onClose={() => window.history.back()}
          onComplete={(p) => setProfile(p)}
          defaultGoal="register"
        />
      </PageShell>
    );
  }

  return (
    <PageShell crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Profile" }]}>
      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Profile &amp; Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update your details — your voting journey adapts automatically.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="space-y-5 rounded-xl border border-border bg-card p-6 shadow-soft">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Your Details
          </h2>

          <Field icon={<User className="h-3.5 w-3.5" />} label="Age">
            <input
              type="number"
              min={14}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value ? Number(e.target.value) : "")}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm tabular-nums outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </Field>

          <Field icon={<MapPin className="h-3.5 w-3.5" />} label="State">
            <select
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
            >
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </Field>

          <Field icon={<MapPin className="h-3.5 w-3.5" />} label="City / Town">
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={60}
              className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </Field>

          <Field icon={<Sparkles className="h-3.5 w-3.5" />} label="Voter Type">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setFirstTime(true)}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors ${
                  firstTime
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <Sprout className="h-4 w-4" /> First-time
              </button>
              <button
                type="button"
                onClick={() => setFirstTime(false)}
                className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors ${
                  !firstTime
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-border bg-background text-muted-foreground hover:text-foreground"
                }`}
              >
                <Vote className="h-4 w-4" /> Returning
              </button>
            </div>
          </Field>

          <button
            type="button"
            onClick={save}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Save changes
          </button>
        </section>

        <div className="space-y-4">
          <section className="rounded-xl border border-border bg-card p-6 shadow-soft">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Account
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              {user?.email && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Email</dt>
                  <dd className="truncate font-medium text-foreground">{user.email}</dd>
                </div>
              )}
              {user?.displayName && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-muted-foreground">Name</dt>
                  <dd className="truncate font-medium text-foreground">{user.displayName}</dd>
                </div>
              )}
              <div className="flex items-center justify-between">
                <dt className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Calendar className="h-3.5 w-3.5" /> Created
                </dt>
                <dd className="font-medium tabular-nums text-foreground">
                  {profile && new Date(profile.createdAt).toLocaleDateString()}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Steps completed</dt>
                <dd className="font-medium tabular-nums text-foreground">{completedCount} / 8</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-leaf/25 bg-leaf/[0.06] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-leaf">
              <ShieldCheck className="h-4 w-4" /> Privacy-first storage
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Your checklist and voter profile stay on your device in <code>localStorage</code>. No
              document uploads or paid Cloud Storage required.
            </p>
          </section>

          <section className="rounded-xl border border-destructive/25 bg-destructive/[0.04] p-5">
            <h2 className="text-sm font-semibold text-destructive">Danger zone</h2>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={resetProgress}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 text-xs font-medium text-foreground transition-colors hover:bg-muted"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset progress
              </button>
              <button
                type="button"
                onClick={deleteEverything}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 text-xs font-medium text-destructive-foreground transition-colors hover:bg-destructive/90"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete local profile
              </button>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}

function Field({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {icon}
        {label}
      </div>
      {children}
    </label>
  );
}
