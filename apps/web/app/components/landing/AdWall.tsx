import { useLanguage } from "../providers/language-context";
import MediaSlot from "./MediaSlot";
import { WALL_ADS, type WallAd } from "./landing-content";

const ASPECT_CLASS: Record<WallAd["aspect"], string> = {
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "9:16": "aspect-[9/16]",
};

/** A slowly scrolling strip of ads made with Narrativee, shown under the hero. */
export default function AdWall(): React.ReactNode {
  const { t } = useLanguage();
  if (WALL_ADS.length === 0) return null;
  return (
    <section aria-label={t("Ads made with Narrativee")} className="pb-10">
      <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        {/* The list renders twice so the marquee loops without a gap. */}
        <div className="marquee flex w-max items-end gap-4 motion-reduce:[animation:none]">
          {[0, 1].map((copy) =>
            WALL_ADS.map((ad, index) => (
              <div
                key={`${copy}-${index}`}
                aria-hidden={copy === 1 || undefined}
                className="w-36 shrink-0 md:w-48"
              >
                <MediaSlot
                  slot={ad}
                  sizes="(min-width: 768px) 192px, 144px"
                  className={ASPECT_CLASS[ad.aspect]}
                />
              </div>
            )),
          )}
        </div>
      </div>
      <p className="m-0 mt-4 text-center text-xs text-[#8a8a8a]">
        {t(
          "Example output for Sundays for Dogs. Narrativee is not affiliated with Sundays for Dogs.",
        )}
      </p>
    </section>
  );
}
