"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe } from "lucide-react";
import StartCreatingLink from "../landing/StartCreatingLink";
import BrandLogo from "./BrandLogo";
import { authLink } from "@/lib/auth-destination";
import { usePostHog } from "posthog-js/react";
import { buttonVariants } from "@/components/ui/button";
import { useLanguage } from "../providers/language-context";

export default function Header() {
  const ph = usePostHog();
  const { language, setLanguage, t } = useLanguage();
  const pathname = usePathname();
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const handleScroll = () => setStuck(window.scrollY > 20);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      data-stuck={stuck}
      className="sticky top-0 z-50 w-full px-4 pb-3"
    >
      {/* Masked so the blur fades out downward instead of ending on a hard edge. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-white/80 to-white/0 backdrop-blur-md [mask-image:linear-gradient(to_bottom,black_55%,transparent)] transition-opacity duration-300 motion-reduce:transition-none ${stuck ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`mx-auto grid w-full max-w-[1504px] grid-cols-[1fr_auto] items-center gap-3 px-3 py-3 text-[15px] font-medium text-[#292929] transition-[width] duration-300 ease-out motion-reduce:transition-none lg:grid-cols-3 lg:px-4 ${stuck ? "lg:w-[90%]" : "lg:w-full"}`}
      >
        <BrandLogo className="ml-2 lg:col-start-1 lg:row-start-1 lg:ml-0 lg:justify-self-start" />

        <nav
          className="hidden h-10 lg:flex flex-row items-center gap-1 rounded-full bg-[#f3f3f4] px-1.5 lg:col-start-2 lg:row-start-1 justify-self-center leading-[1.38]"
          aria-label={t("Main navigation")}
        >
          <Link
            className={`flex h-7 items-center rounded-full px-4 transition-colors duration-200 hover:bg-white hover:text-[#292929] ${pathname === "/" ? "bg-white text-[#292929] shadow-sm" : "text-[#737373]"}`}
            href="/#features"
            onClick={() => ph?.capture("nav_clicked", { target: "features" })}
          >
            {t("Explore")}
          </Link>
          <Link
            className="flex h-7 items-center rounded-full px-4 text-[#737373] transition-colors duration-200 hover:bg-white hover:text-[#292929]"
            href="/#solution"
            onClick={() => ph?.capture("nav_clicked", { target: "solution" })}
          >
            {t("Solution")}
          </Link>
          <Link
            className={`flex h-7 items-center rounded-full px-4 transition-colors duration-200 hover:bg-white hover:text-[#292929] ${pathname === "/pricing" ? "bg-white text-[#292929] shadow-sm" : "text-[#737373]"}`}
            href="/pricing"
            aria-current={pathname === "/pricing" ? "page" : undefined}
            onClick={() => ph?.capture("nav_clicked", { target: "pricing" })}
          >
            {t("Pricing")}
          </Link>
        </nav>

        <div className="flex h-10 items-center justify-self-end gap-3 lg:col-start-3 lg:row-start-1">
          <label
            className="relative flex size-8 items-center justify-center rounded-full transition-colors hover:bg-[#f3f3f4] focus-within:ring-2 focus-within:ring-[#292929]/20"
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
            className="rounded-full bg-transparent px-3 py-2 font-sf-rounded text-base font-bold text-[#292929] transition-colors duration-200 hover:brightness-95"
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
