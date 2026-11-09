/** Copy for the pet food advertising guide; kept apart from the page so editing text never touches layout. */
export interface GuideSection {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export const GUIDE_UPDATED_ON = "November 2026";

export const GUIDE_INTRO =
  "Pet food is a crowded category on Facebook and Instagram. The buyer is an owner choosing for someone they love, the product is often a subscription, and the same few brands show up in every feed. This guide covers how pet food brands can plan static Meta ads that stand out, using what live brands actually run.";

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: "buyer",
    title: "Start with the owner, not the product",
    paragraphs: [
      "A pet food ad is read by a person who already feels responsible for what their dog or cat eats. The strongest ads speak to a specific worry or hope: a picky eater, a sensitive stomach, a senior dog slowing down, a switch from kibble that feels risky.",
      "Write down the one owner and the one situation each ad is for. An ad aimed at \"all dog owners\" tends to say nothing; an ad aimed at the owner of a dog that leaves half its bowl gives you something concrete to show and say.",
    ],
  },
  {
    id: "angles",
    title: "Six angles pet food brands rely on",
    paragraphs: [
      "Browse the live ads in our gallery and the same angles repeat. They are a useful menu, not a template to copy word for word.",
    ],
    bullets: [
      "Ingredients you can see: a close photo of the food with a short line on what is in it.",
      "The picky eater: a before-and-after of the bowl, or a line from the owner's point of view.",
      "Convenience: pre-portioned, delivered, no more running out on a Sunday.",
      "Transition: how to move from the current food without upsetting the stomach.",
      "Life stage or breed: puppies, seniors, small dogs, cats that live indoors.",
      "Owner story: the founder or a customer explaining why the food exists.",
    ],
  },
  {
    id: "static",
    title: "Why static ads are a good place to start",
    paragraphs: [
      "Video gets the attention, but a static ad is cheap to make, quick to test and easy to produce in many variations. For a food brand with a handful of products, a single clean image with one clear promise is often enough to learn which angle works.",
      "Use real photography of the product and the animal. Pet owners notice stock photos of the wrong breed or a bowl that does not look like your food.",
    ],
  },
  {
    id: "layout",
    title: "Layout choices that help in the feed",
    paragraphs: [
      "Most people see your ad on a phone while scrolling, so the layout has to work at a glance.",
    ],
    bullets: [
      "One idea per image. If you need two sentences, split it into two ads.",
      "Put the pet in the first thing the eye lands on. Faces draw attention.",
      "Keep the headline short enough to read without zooming.",
      "Leave room at the top and bottom of Stories placements; see our Meta ad sizes guide for the safe zone.",
    ],
  },
  {
    id: "claims",
    title: "Be careful with health and nutrition claims",
    paragraphs: [
      "Food ads sit close to health claims, and owners are sensitive to them. Only say what you can back up with your own recipe, testing or formulation, and avoid promising a medical result for a pet. If a claim needs a vet's name or a study, have the source ready before the ad goes live.",
      "Describe what the food is and how it is made. That is easier to defend than a promise about what it will do.",
    ],
  },
  {
    id: "research",
    title: "Learn from ads that keep running",
    paragraphs: [
      "The Meta Ad Library shows every ad a brand has running, with the date it started. Brands tend to stop paying for ads that do not sell, so an ad that has been live for weeks or months is a signal worth studying. Look at the oldest ads of three or four competitors and write down the angle, the proof and the call to action of each.",
      "Then make your own version of the angle with your product, your photos and your voice. Copying the layout of a competitor's ad adds nothing for your customer.",
    ],
  },
  {
    id: "testing",
    title: "A simple testing routine",
    paragraphs: [
      "You do not need dozens of ads at once. Pick two or three angles, make two or three images for each, and run them together for long enough to compare. Keep the audience and offer the same so the difference you see comes from the creative.",
      "When an angle wins, make fresh versions of it rather than running the same image for months. Ads wear out, and a new photo of the same promise keeps it working.",
    ],
  },
  {
    id: "offer",
    title: "Match the ad to the offer",
    paragraphs: [
      "A pet food ad should lead somewhere that continues its promise. If the ad talks about a picky eater, the landing page should open on that same story, show the product and make the first purchase simple. Many food brands lead with a trial box or a first-order discount; whichever you choose, state it plainly in the ad so the click comes from someone who understands what they are getting.",
      "Subscriptions deserve a clear line about how to pause or cancel. Owners worry about being locked into a food their pet may refuse, and saying so openly removes the worry before it becomes a reason not to click.",
    ],
  },
  {
    id: "checklist",
    title: "A checklist before you publish",
    paragraphs: [
      "Run each ad through these questions before it goes live.",
    ],
    bullets: [
      "Can someone name the one owner and situation this ad is for?",
      "Is the pet, the food or the bowl visible in the first second?",
      "Can every claim be backed up by your recipe, testing or formulation?",
      "Does the image hold up at the Feed and Stories sizes you plan to use?",
      "Does the landing page continue the same promise?",
    ],
  },
  {
    id: "fresh",
    title: "Keeping the creative fresh",
    paragraphs: [
      "The hard part for a small team is volume: new angles and new images every few weeks. That is the job Narrativee does for pet brands, turning the ads already winning in your category into on-brand static ads for your own products.",
    ],
  },
];
