import { useLanguage } from "../providers/language-context";
import SectionHeading from "./SectionHeading";
import { WIDE_BLOCK_CLASS } from "./layout";

const VIDEO_SRC = "/landing/walkthrough.mp4";
const VIDEO_POSTER = "/landing/walkthrough-poster.jpg";

/** A silent product walkthrough: creating a campaign and launching the agents. */
export default function WalkthroughVideo(): React.ReactNode {
  const { t } = useLanguage();

  return (
    <section aria-labelledby="walkthrough-title" className="py-20 md:py-28">
      <SectionHeading
        id="walkthrough-title"
        eyebrow="See it in action"
        title="Set the goal. Your agents do the rest."
        subtitle="Create a campaign, then launch your agents to research, plan and make the ads."
      />
      <video
        controls
        playsInline
        preload="metadata"
        poster={VIDEO_POSTER}
        aria-label={t(
          "Walkthrough: creating a campaign and launching your agents",
        )}
        className={`mt-14 aspect-[1600/956] rounded-3xl bg-black md:mt-20 ${WIDE_BLOCK_CLASS}`}
      >
        <source src={VIDEO_SRC} type="video/mp4" />
      </video>
    </section>
  );
}
