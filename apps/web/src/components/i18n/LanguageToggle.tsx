"use client";

import { Languages } from "lucide-react";
import { LOCALE_COOKIE, SOURCE_LOCALE, WEB_CHINESE } from "@asobeast/shared";
import { Button } from "@/components/ui/button";

export function LanguageToggle() {
  if (process.env.NEXT_PUBLIC_BILINGUAL !== "true") return null;
  const chinese = process.env.NEXT_PUBLIC_WEB_EDITION === WEB_CHINESE;
  const next = chinese ? SOURCE_LOCALE : WEB_CHINESE;
  const label = chinese ? "Switch to English" : "切换到简体中文";
  return (
    <Button
      variant="ghost"
      size="sm"
      title={label}
      lang={next}
      aria-label={label}
      onClick={() => {
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${LOCALE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
        location.reload();
      }}
    >
      <Languages aria-hidden="true" className="size-4" />
      <span className="hidden sm:inline">{chinese ? "EN" : "中文"}</span>
    </Button>
  );
}
