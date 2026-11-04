import Link from "next/link";
import { useLanguage } from "../providers/language-context";

/** One-line footer with the links a visitor expects to find. */
export default function LandingFooter(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-[#e5e5e5] dark:border-white/10">
      <div className="mx-auto flex w-[calc(100%-48px)] max-w-[1040px] flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6 text-sm text-[#747474]">
        <span>© {new Date().getFullYear()} Narrativee</span>
        <nav
          aria-label={t("Footer")}
          className="flex flex-wrap gap-x-6 gap-y-3"
        >
          <Link
            className="hover:text-[#171717] dark:hover:text-white"
            href="/pricing"
          >
            {t("Pricing")}
          </Link>
          <Link
            className="hover:text-[#171717] dark:hover:text-white"
            href="/privacy"
          >
            {t("Privacy")}
          </Link>
          <a
            className="hover:text-[#171717] dark:hover:text-white"
            href="mailto:contact@narrativee.com"
          >
            contact@narrativee.com
          </a>
        </nav>
      </div>
    </footer>
  );
}
