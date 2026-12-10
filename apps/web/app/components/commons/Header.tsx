"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Globe } from "lucide-react";
import StartCreatingLink from "../landing/StartCreatingLink";
import BrandLogo from "./BrandLogo";
import { authLink } from "@/lib/auth-destination";
import { usePostHog } from "posthog-js/react";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "../providers/language-context";

const HEADER_LINKS = [
  { label: "Pricing", href: "/pricing" },
  { label: "Competitor ad check", href: "/competitor-ad-check" },
  { label: "Meta ad sizes", href: "/meta-ad-sizes" },
  { label: "How it works", href: "/#how-it-works" },
] as const;

// Matches the header's rendered height, so the style switches when the dark section leaves the area under it.
const HEADER_HEIGHT_PX = 76;

/** Public site header. With `darkOverSectionId`, it uses its dark style while that section is under it. */
export default function Header({
  darkOverSectionId,
}: {
  darkOverSectionId?: string;
} = {}): React.ReactNode {
  const ph = usePostHog();
  const { language, setLanguage, t } = useLanguage();
  const [stuck, setStuck] = useState(false);
  const [isOverDark, setIsOverDark] = useState(Boolean(darkOverSectionId));

  useEffect(() => {
    const handleScroll = () => {
      setStuck(window.scrollY > 20);
      if (!darkOverSectionId) return;
      const section = document.getElementById(darkOverSectionId);
      setIsOverDark(
        section
          ? section.getBoundingClientRect().bottom > HEADER_HEIGHT_PX
          : false,
      );
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [darkOverSectionId]);

  return (
    <header
      data-stuck={stuck}
      className={`sticky top-0 z-50 w-full px-4 pb-3 ${isOverDark ? "dark" : ""}`}
    >
      {/* Masked so the blur fades out downward instead of ending on a hard edge. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-white/80 to-white/0 dark:from-[#0a0a0b]/80 dark:to-[#0a0a0b]/0 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_55%,transparent)] transition-opacity duration-300 motion-reduce:transition-none ${stuck ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`mx-auto grid w-full max-w-[1504px] grid-cols-[1fr_auto] items-center md:grid-cols-[1fr_auto_1fr] gap-3 px-3 py-3 text-[15px] font-medium text-[#292929] dark:text-zinc-200 transition-[width] duration-300 ease-out motion-reduce:transition-none lg:px-4 ${stuck ? "lg:w-[90%]" : "lg:w-full"}`}
      >
        <BrandLogo className="ml-2 lg:ml-0" wordmarkImage />

        <nav
          aria-label={t("Main")}
          className="hidden items-center gap-8 font-semibold md:flex"
        >
          {HEADER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="transition-colors hover:text-black/60 dark:hover:text-white/70"
            >
              {t(link.label)}
            </Link>
          ))}
        </nav>

        <div className="flex h-10 items-center justify-self-end gap-3">
          <label
            className="relative flex size-8 items-center justify-center rounded-full transition-colors hover:bg-[#f3f3f4] dark:hover:bg-white/10 focus-within:ring-2 focus-within:ring-[#292929]/20"
            htmlFor="public-language"
          >
            <span className="sr-only">{t("Language")}</span>
            <Globe aria-hidden="true" className="pointer-events-none size-4" />
            {/* Invisible native select over the icon keeps the OS picker and keyboard access. */}
            <select
              id="public-language"
              aria-label={t("Language")}
              value={language}
              onChange={(event) =>
                setLanguage(event.target.value === "fr" ? "fr" : "en")
              }
              className="absolute inset-0 cursor-pointer appearance-none opacity-0"
            >
              <option value="en">EN</option>
              <option value="fr">FR</option>
            </select>
          </label>
          <Link
            href={authLink("signin", "/workspace")}
            onClick={() => ph?.capture("nav_clicked", { target: "signin" })}
            className="rounded-full bg-transparent px-3 py-2 font-sf-rounded text-base font-bold text-[#292929] dark:text-white transition-colors duration-200 hover:brightness-95"
          >
            {t("Login")}
          </Link>
          <StartCreatingLink
            location="header"
            className={buttonVariants({
              variant: "primary",
              size: "sm",
              className:
                "h-auto min-h-9 whitespace-nowrap rounded-full px-4 py-2 font-sf-rounded text-sm font-bold leading-tight lg:text-base",
            })}
          >
            {t("Get started")}
          </StartCreatingLink>
        </div>
      </div>
    </header>
  );
}
