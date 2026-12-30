import { ShieldCheck, Info } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export function TrustBar() {
  const { t } = useTranslation();

  return (
    <div className="border-b border-leaf/20 bg-leaf/[0.06]">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 text-[11px] sm:px-6 sm:text-xs">
        <div className="flex min-w-0 items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-leaf" />
          <span className="truncate font-medium text-foreground/85">
            {t("common:trust.aligned")}
          </span>
        </div>
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="inline-flex shrink-0 items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={t("common:trust.source")}
              >
                <Info className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("common:trust.source")}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom" className="max-w-[260px] text-[11px] leading-relaxed">
              {t("common:trust.sourceInfo")}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
