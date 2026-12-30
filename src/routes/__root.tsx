import { Outlet, Link, createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Toaster } from "@/components/ui/sonner";
import { PreferencesProvider } from "@/lib/preferences";
import "@/lib/i18n";
import appCss from "../styles.css?url";

function NotFoundComponent() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">
          {t("common:errors.pageNotFound")}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{t("common:errors.pageMissing")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t("common:actions.goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "VoteRoute — Your Personal Voting Journey Assistant" },
      {
        name: "description",
        content:
          "VoteRoute is the GPS for your vote. From registration to election day — personalised, step by step, in plain language.",
      },
      { name: "author", content: "VoteRoute" },
      { name: "theme-color", content: "#1d4ed8" },
      { property: "og:title", content: "VoteRoute — Your Personal Voting Journey Assistant" },
      {
        property: "og:description",
        content:
          "VoteRoute is the GPS for your vote. From registration to election day — personalised, step by step, in plain language.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "VoteRoute — Your Personal Voting Journey Assistant" },
      {
        name: "twitter:description",
        content:
          "VoteRoute is the GPS for your vote. From registration to election day — personalised, step by step, in plain language.",
      },
      {
        property: "og:image",
        content: "https://vote-route.onrender.com/logo.png",
      },
      {
        name: "twitter:image",
        content: "https://vote-route.onrender.com/logo.png",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png" },
      { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.json" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {import.meta.env.VITE_GOOGLE_MAPS_API_KEY &&
          import.meta.env.VITE_GOOGLE_MAPS_API_KEY !== "AIzaSyPlaceholder" &&
          import.meta.env.VITE_GOOGLE_MAPS_API_KEY !== "your_google_maps_api_key_here" && (
            <script
              async
              defer
              src={`https://maps.googleapis.com/maps/api/js?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&libraries=places`}
            />
          )}
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded-md"
        >
          Skip to main content
        </a>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider } from "@/lib/auth";
import { initAnalyticsSession } from "@/services/analytics";

function RootComponent() {
  initAnalyticsSession();
  return (
    <ErrorBoundary>
      <PreferencesProvider>
        <AuthProvider>
          <Outlet />
          <Toaster position="top-center" richColors closeButton />
        </AuthProvider>
      </PreferencesProvider>
    </ErrorBoundary>
  );
}
