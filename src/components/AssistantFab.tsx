import { Link } from "@tanstack/react-router";
import { MessageSquareText } from "lucide-react";
import { useTranslation } from "react-i18next";

export function AssistantFab() {
  const { t } = useTranslation();

  return (
    <Link
      to="/assistant"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-primary/20 bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-glow transition-all hover:-translate-y-0.5 hover:bg-primary/95"
    >
      <MessageSquareText className="h-4 w-4 shrink-0" />
      <span>{t("common:actions.askAssistant")}</span>
    </Link>
  );
}
