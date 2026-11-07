import type { Metadata } from "next";
import Link from "next/link";
import MarketingShell from "../components/commons/MarketingShell";
import { PetAdsCta } from "../components/pet-ads";
import {
  PLACEMENT_SPECS,
  SPECS_CHECKED_ON,
  STORY_SAFE_ZONE,
} from "./meta-ad-specs";

export const metadata: Metadata = {
  title: `Meta ad sizes for image ads (${SPECS_CHECKED_ON})`,
  description:
    "Meta ad sizes for Facebook Feed and Facebook and Instagram Stories: aspect ratios, pixel sizes, text limits and Story safe zones, taken from Meta's Ads Guide.",
  alternates: { canonical: "/meta-ad-sizes" },
  openGraph: { title: "Meta ad sizes | Narrativee", url: "/meta-ad-sizes" },
};

const CELL = "border-b border-[#ececec] px-3 py-3 text-left align-top";

/** Reference guide to Meta image ad sizes, built only from numbers Meta publishes. */
export default function MetaAdSizesPage(): React.ReactNode {
  return (
    <MarketingShell>
      <header className="pt-16 pb-10 md:pt-24">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">
          Updated {SPECS_CHECKED_ON}
        </p>
        <h1 className="m-0 mt-4 text-[clamp(2.5rem,6vw,4.5rem)] font-semibold leading-[1.08] tracking-[-0.045em]">
          Meta ad sizes for image ads
        </h1>
        <p className="mt-6 max-w-[680px] text-lg text-[#525252] md:text-xl">
          The image sizes, aspect ratios and text limits Meta recommends for
          single-image ads, taken from Meta&apos;s own Ads Guide. All
          placements accept JPG or PNG files up to 30 MB.
        </p>
      </header>

      <section aria-labelledby="sizes-title">
        <h2 id="sizes-title" className="m-0 text-3xl font-semibold tracking-[-0.03em]">
          Sizes by placement
        </h2>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-[15px]">
            <thead className="text-[#747474]">
              <tr>
                <th scope="col" className={CELL}>Placement</th>
                <th scope="col" className={CELL}>Aspect ratio</th>
                <th scope="col" className={CELL}>Recommended size</th>
                <th scope="col" className={CELL}>Minimum width</th>
                <th scope="col" className={CELL}>Primary text</th>
                <th scope="col" className={CELL}>Headline</th>
              </tr>
            </thead>
            <tbody>
              {PLACEMENT_SPECS.map((spec) => (
                <tr key={spec.placement}>
                  <th scope="row" className={`${CELL} font-semibold`}>
                    <a
                      href={spec.source}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline-offset-2 hover:underline"
                    >
                      {spec.placement}
                    </a>
                  </th>
                  <td className={CELL}>{spec.ratio}</td>
                  <td className={CELL}>{spec.size}</td>
                  <td className={CELL}>{spec.minWidth}</td>
                  <td className={CELL}>{spec.primaryText}</td>
                  <td className={CELL}>{spec.headline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-[#747474]">
          Text lengths are Meta&apos;s recommendations; longer text can be cut
          off with a &ldquo;See more&rdquo; link. Click a placement to open
          Meta&apos;s page for it.
        </p>
      </section>

      <section aria-labelledby="safe-zone-title" className="mt-16 grid gap-10 md:grid-cols-[1fr_220px] md:items-center">
        <div>
          <h2 id="safe-zone-title" className="m-0 text-3xl font-semibold tracking-[-0.03em]">
            Stories safe zone
          </h2>
          <p className="m-0 mt-4 text-[#525252]">
            In Stories, the profile icon and call-to-action button sit on top
            of your image. Meta recommends keeping text, logos and other key
            elements out of the top {STORY_SAFE_ZONE.topPercent}%, the bottom{" "}
            {STORY_SAFE_ZONE.bottomPercent}% and {STORY_SAFE_ZONE.sidePercent}%
            on each side of a 9:16 image.
          </p>
        </div>
        <div
          role="img"
          aria-label={`9:16 frame with the top ${STORY_SAFE_ZONE.topPercent}%, bottom ${STORY_SAFE_ZONE.bottomPercent}% and ${STORY_SAFE_ZONE.sidePercent}% sides shaded as unsafe`}
          className="relative mx-auto aspect-[9/16] w-[180px] overflow-hidden rounded-xl bg-[#ffe1e1]"
        >
          <div
            className="absolute flex items-center justify-center rounded-md border-2 border-dashed border-[#171717] bg-white text-xs font-semibold"
            style={{
              top: `${STORY_SAFE_ZONE.topPercent}%`,
              bottom: `${STORY_SAFE_ZONE.bottomPercent}%`,
              left: `${STORY_SAFE_ZONE.sidePercent}%`,
              right: `${STORY_SAFE_ZONE.sidePercent}%`,
            }}
          >
            Safe zone
          </div>
        </div>
      </section>

      <section aria-labelledby="tips-title" className="mt-16">
        <h2 id="tips-title" className="m-0 text-3xl font-semibold tracking-[-0.03em]">
          Making one design work everywhere
        </h2>
        <ul className="m-0 mt-4 list-disc space-y-2 pl-5 text-[#525252]">
          <li>
            Design the 4:5 Feed version first, then extend the background to
            9:16 for Stories instead of stretching the image.
          </li>
          <li>
            Keep the headline and product inside the Stories safe zone so the
            same layout survives both crops.
          </li>
          <li>
            Export at the recommended size, not the minimum: small images look
            soft on high-density phone screens.
          </li>
        </ul>
        <p className="mt-6 text-[#525252]">
          Want to see these sizes in real campaigns? Browse{" "}
          <Link href="/pet-ads" className="font-semibold text-[#171717] underline">
            live ads from top pet brands
          </Link>
          .
        </p>
      </section>
      <PetAdsCta />
    </MarketingShell>
  );
}
