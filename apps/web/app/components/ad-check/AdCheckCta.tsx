import StartCreatingLink from "../landing/StartCreatingLink";

/** The single call to action below a result; its click is tracked as `start_creating_clicked` with this location. */
export default function AdCheckCta(): React.ReactNode {
  return (
    <section
      aria-labelledby="ad-check-cta-title"
      className="rounded-3xl bg-[#f5f5f5] px-6 py-10 text-center"
    >
      <h2
        id="ad-check-cta-title"
        className="m-0 text-3xl font-semibold tracking-[-0.03em]"
      >
        Get ads built on these angles for your brand
      </h2>
      <p className="mx-auto mt-3 max-w-[560px] text-lg text-[#525252]">
        Narrativee watches your competitors&apos; ads and turns what lasts into
        ads for your products, each with the reason behind it.
      </p>
      <div className="mt-6">
        <StartCreatingLink
          location="competitor-ad-check"
          className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
        >
          Get ads built on these angles →
        </StartCreatingLink>
      </div>
    </section>
  );
}
