import { useLanguage } from "../providers/language-context";
import { WIDE_BLOCK_CLASS } from "./wide-block";

const VIDEO_SRC = "/landing/walkthrough.mp4";
const VIDEO_POSTER = "/landing/walkthrough-poster.jpg";

/** A silent product walkthrough: creating a campaign and launching the agents. */
export default function WalkthroughVideo(): React.ReactNode {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="walkthrough-title" className="py-20 md:py-28">
      <h2
        id="walkthrough-title"
        className={`m-0 mb-14 text-center text-[48px] font-medium leading-[1.05] tracking-[-0.04em] md:mb-20 md:text-[88px] ${WIDE_BLOCK_CLASS}`}
      >
        {t("Set the goal. Your agents do the rest.")}
      </h2>
      <video
        controls
        playsInline
        preload="metadata"
        poster={VIDEO_POSTER}
        aria-label={t(
          "Walkthrough: creating a campaign and launching your agents",
        )}
        className={`aspect-[1600/956] rounded-3xl bg-black ${WIDE_BLOCK_CLASS}`}
      >
        <source src={VIDEO_SRC} type="video/mp4" />
      </video>
    </section>
  );
}
