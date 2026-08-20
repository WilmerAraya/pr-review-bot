import { Languages } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { setLanguage } from "@/i18n";

export function LanguageToggle() {
  const { i18n, t } = useTranslation();

  const nextLang = i18n.language === "es" ? "en" : "es";

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLanguage(nextLang)}
      title={t("language.toggle")}
    >
      <Languages className="h-[1.1rem] w-[1.1rem]" />
      {i18n.language === "es" ? "ES" : "EN"}
    </Button>
  );
}
