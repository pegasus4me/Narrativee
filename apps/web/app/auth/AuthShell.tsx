"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { Globe } from "lucide-react";
import BrandLogo from "../components/commons/BrandLogo";
import { useLanguage } from "../components/providers/language-context";
import authPortrait from "../../public/auth-portrait.png";

export default function AuthShell({ children }: { children: ReactNode }) {
  const { language, setLanguage, t } = useLanguage();

  return (
    <main className="grid min-h-svh bg-background font-sans text-foreground antialiased lg:grid-cols-2">
      <section className="flex min-w-0 flex-col px-6 py-8 sm:px-12 lg:px-16">
        <header className="flex items-center justify-between gap-4">
          <BrandLogo />
          <label className="relative flex items-center text-xs text-muted-foreground">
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
              className="rounded-md border border-border bg-background py-1 pl-7 pr-2 text-foreground"
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
            </select>
          </label>
        </header>
        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[440px]">{children}</div>
        </div>
      </section>
      <aside className="sticky top-0 hidden h-svh flex-col items-center justify-center overflow-hidden bg-neutral-950 text-center text-white lg:flex">
        <Image
          src={authPortrait}
          alt=""
          fill
          priority
          sizes="50vw"
          className="object-cover opacity-60"
        />
        <h2 className="relative max-w-md text-4xl font-medium leading-tight tracking-tight xl:text-5xl">
          {t("A creative designer alongside your team")}
        </h2>
      </aside>
    </main>
  );
}
