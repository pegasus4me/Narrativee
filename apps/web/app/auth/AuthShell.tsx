"use client";

import type { ReactNode } from "react";
import { Globe } from "lucide-react";
import BrandLogo from "../components/commons/BrandLogo";
import { useLanguage } from "../components/providers/language-context";

/** Dark, centered frame for sign-in and sign-up: logo on top, the form below. */
export default function AuthShell({ children }: { children: ReactNode }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <main className="relative flex min-h-svh flex-col items-center bg-[#0a0a0b] px-6 py-10 font-sans text-white antialiased [color-scheme:dark]">
      <label className="absolute right-6 top-6 flex items-center text-xs text-zinc-400">
        <span className="sr-only">{t("Language")}</span>
        <Globe
          aria-hidden="true"
          className="pointer-events-none absolute left-2 size-4"
        />
        <select
          aria-label={t("Language")}
          value={language}
          onChange={(event) =>
            setLanguage(event.target.value === "fr" ? "fr" : "en")
          }
          className="rounded-md border border-white/15 bg-transparent py-1 pl-7 pr-2 text-zinc-200"
        >
          <option value="en">EN</option>
          <option value="fr">FR</option>
        </select>
      </label>
      <div className="flex w-full max-w-[400px] flex-1 flex-col justify-center py-8">
        <BrandLogo className="mx-auto mb-12 w-max" wordmarkImage />
        {children}
      </div>
    </main>
  );
}
