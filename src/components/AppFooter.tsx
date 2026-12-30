import { ShieldCheck, ExternalLink, Heart } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AppFooter() {
  const year = new Date().getFullYear();
  const { t } = useTranslation();

  return (
    <footer className="mt-16 border-t border-border bg-card">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-3">
          <div>
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt=""
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-lg border border-border object-cover"
              />
              <div>
                <div className="text-sm font-semibold tracking-tight text-foreground">
                  {t("common:app.name")}
                </div>
                <div className="text-[11px] text-muted-foreground">{t("common:app.tagline")}</div>
              </div>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
              {t("common:footer.about")}
            </p>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("common:footer.sources")}
            </div>
            <ul className="mt-3 space-y-2.5 text-xs">
              <li>
                <a
                  href="https://eci.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-foreground/85 transition-colors hover:text-primary"
                >
                  {t("common:footer.eci")}
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </li>
              <li>
                <a
                  href="https://voters.eci.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-foreground/85 transition-colors hover:text-primary"
                >
                  {t("common:footer.votersPortal")}
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </li>
              <li>
                <a
                  href="https://electoralsearch.eci.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-foreground/85 transition-colors hover:text-primary"
                >
                  {t("common:footer.boothSearch")}
                  <ExternalLink className="h-3 w-3 text-muted-foreground" />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("common:footer.trust")}
            </div>
            <div className="mt-3 inline-flex items-start gap-2.5 rounded-lg border border-leaf/25 bg-leaf/[0.06] p-3">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf" />
              <p className="text-xs leading-relaxed text-foreground/85">
                {t("common:footer.trustCopy")}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border pt-5 text-[11px] text-muted-foreground sm:flex-row">
          <div>
            © {year} {t("common:app.name")} · {t("common:footer.builtFor")}
          </div>
          <div className="inline-flex items-center gap-1">
            {t("common:footer.madeWith")} <Heart className="h-3 w-3 text-saffron" />{" "}
            {t("common:footer.forCivic")}
          </div>
        </div>
      </div>
    </footer>
  );
}
