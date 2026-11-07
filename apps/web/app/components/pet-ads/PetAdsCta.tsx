import StartCreatingLink from "../landing/StartCreatingLink";

/** Closing call to action shared by the pet ad pages. */
export default function PetAdsCta(): React.ReactNode {
  return (
    <section
      aria-labelledby="pet-ads-cta-title"
      className="mt-16 rounded-3xl bg-[#f5f5f5] px-6 py-12 text-center"
    >
      <h2
        id="pet-ads-cta-title"
        className="m-0 text-3xl font-semibold tracking-[-0.03em] md:text-4xl"
      >
        Get ads like these for your pet brand
      </h2>
      <p className="mx-auto mt-4 max-w-[560px] text-lg text-[#525252]">
        Narrativee studies the pet ads winning in your category and turns them
        into on-brand static ads for your products. No briefs, no agency.
      </p>
      <div className="mx-auto mt-8 w-full max-w-xl">
        <StartCreatingLink
          location="pet-ads-cta"
          websiteInput
          className="inline-flex items-center rounded-full px-6 py-4 text-base font-semibold text-white"
        >
          Get my first pet ads →
        </StartCreatingLink>
      </div>
    </section>
  );
}
