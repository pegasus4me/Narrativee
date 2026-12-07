import Link from "next/link";
import { useLanguage } from "../providers/language-context";

const LINK_CLASS = "hover:text-[#171717] dark:hover:text-white";

/** Footer with a tagline, the links a visitor expects, and a oversized wordmark to close the page. */
export default function LandingFooter(): React.ReactNode {
  const { t } = useLanguage();
  return (
    <footer className="overflow-x-clip pt-12 md:pt-16">
      <div className="mx-auto w-[calc(100%-48px)] max-w-[1504px]">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-6 text-[15px] text-[#747474]">
          <p className="m-0 max-w-[320px] text-[#525252] dark:text-zinc-400">
            {t("Ads for pet brands, made by AI agents.")}
          </p>
          <nav
            aria-label={t("Footer")}
            className="flex flex-wrap gap-x-8 gap-y-3"
          >
            <Link className={LINK_CLASS} href="/pricing">
              {t("Pricing")}
            </Link>
            <Link className={LINK_CLASS} href="/pet-ads">
              {t("Pet ad examples")}
            </Link>
            <Link className={LINK_CLASS} href="/meta-ad-sizes">
              {t("Meta ad sizes")}
            </Link>
            <Link className={LINK_CLASS} href="/guides/pet-food-advertising">
              {t("Pet food advertising guide")}
            </Link>
            <Link className={LINK_CLASS} href="/guides/pet-brand-marketing">
              {t("Pet brand marketing guide")}
            </Link>
            <Link className={LINK_CLASS} href="/guides/dog-food-ads">
              {t("Dog food ads guide")}
            </Link>
            <Link className={LINK_CLASS} href="/privacy">
              {t("Privacy")}
            </Link>
            <a className={LINK_CLASS} href="mailto:contact@narrativee.com">
              contact@narrativee.com
            </a>
          </nav>
        </div>
        {/* Decorative: the page already names the product everywhere else. */}
        <p
          aria-hidden="true"
          className="m-0 mt-12 select-none whitespace-nowrap bg-gradient-to-b from-[#171717]/25 to-transparent bg-clip-text text-center font-sf-rounded text-[clamp(3.5rem,25vw,24rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-transparent dark:from-white/30 md:mt-16"
        >
          narrativee
        </p>
        <p className="m-0 py-6 text-sm text-[#747474]">
          © {new Date().getFullYear()} Narrativee
        </p>
      </div>
    </footer>
  );
}
