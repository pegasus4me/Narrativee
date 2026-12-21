/** Editorial content for the pet food advertising guide. No statistics: only practical advice. */

export interface GuideSection {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export const GUIDE_UPDATED_ON = "December 2026";

export const GUIDE_INTRO =
  "Pet food is one of the hardest things to advertise well on Meta. The buyer is a person, the customer is a dog or a cat, and the product has to earn trust before it earns a click. This guide covers how pet food brands can plan, build and test Meta static ads without needing a pet marketing agency.";

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: "who-you-are-talking-to",
    title: "Who you are talking to",
    paragraphs: [
      "A pet food ad speaks to the owner, but the owner is thinking about the animal. The strongest ads keep both in the frame: the pet is the reason, the owner is the decision maker.",
      "Before you design anything, write down the one reason a specific owner would switch food. Owners of a picky eater, a puppy, a senior dog, a cat with a sensitive stomach and a multi-pet household are different buyers with different worries. One ad should speak to one of them.",
    ],
  },
  {
    id: "angles-that-fit-pet-food",
    title: "Angles that fit pet food",
    paragraphs: [
      "An angle is the reason to care, not the product description. These are common starting points for pet food and treat brands. Test them against each other instead of picking one by instinct.",
    ],
    bullets: [
      "Ingredients: what is in the bowl, shown plainly, with the ingredient you want to be known for named in the headline.",
      "Picky eater: the owner who has tried everything, and the moment the bowl comes back empty.",
      "Life stage: puppy, kitten, adult or senior, each with its own message.",
      "Convenience: delivery, portioning, no scooping from a heavy bag.",
      "Transition: how to switch food gradually, which answers a worry before it becomes an objection.",
      "Founder or sourcing story: where the food is made and why the brand exists, only if you can prove it.",
    ],
  },
  {
    id: "what-to-claim-and-what-not-to",
    title: "What to claim, and what not to",
    paragraphs: [
      "Pet food has regulated language, and owners are sceptical of big promises. Claim only what you can back up with your own recipe, label or testing, and keep health and medical wording conservative. If a sentence would need a vet or a lab to defend it, rewrite it as a description of what the food contains.",
      "Never invent reviews, testimonials or counts of happy pets. A real customer quote with permission beats an anonymous five-star graphic, and a plain ingredient list beats both.",
      "Check Meta's advertising standards before you launch a new claim type. They change, and an ad that is rejected costs you time in the middle of a test.",
    ],
  },
  {
    id: "building-the-static-ad",
    title: "Building the static ad",
    paragraphs: [
      "A static ad has about a second to be understood in a feed. For pet food, that usually means a clear picture of the animal or the food, a short headline, and one idea.",
    ],
    bullets: [
      "Lead with the pet. A face looking at the camera, or a bowl in use, stops the scroll more reliably than a pack shot alone.",
      "Show the pack once, where it is easy to find, so the owner can recognise it in the shop or on your site.",
      "Keep the headline to one idea and put the key words first, in case the text is cropped.",
      "Use real photos of your product and real animals. Stock images of other brands' dogs hurt trust.",
      "Make the Feed version 4:5 and extend it to 9:16 for Stories. Our Meta ad sizes page lists the sizes and safe zones from Meta's own Ads Guide.",
    ],
  },
  {
    id: "finding-what-already-works",
    title: "Finding what already works",
    paragraphs: [
      "The fastest way to avoid guessing is to look at what pet brands in your category keep running. Meta's Ad Library shows active ads, and an ad that stays live for weeks is usually one the brand keeps paying for because it works. That is a signal, not proof, since you cannot see their results.",
      "Study the pattern, not the layout. Note the angle, the first line, the type of image and the offer. Then make your own version from your own product, photos and voice. Copying a competitor's ad outright is a legal and brand risk and rarely works for a different recipe.",
      "Narrativee's free competitor ad check does this step for your own site: it finds competitors with a Facebook page and ranks their active ads by how long they have been live.",
    ],
  },
  {
    id: "testing-without-wasting-budget",
    title: "Testing without wasting budget",
    paragraphs: [
      "Test the angle before you test the colours. Run several different angles, each with the same simple layout, and let the numbers show which reason to buy resonates. Once one angle wins, vary the image, the first line and the offer.",
      "Give each ad enough time and spend to be judged fairly, and change one thing at a time so you know what caused a difference. Pet food has a purchase cycle tied to how fast the bag runs out, so judge on your own repeat-purchase data and not only on the first order.",
      "Pause an ad when it stops working and replace it with a new angle. Creative fatigue is real: the same owners see the same ad again and again, so a steady supply of fresh static ads is part of the job.",
    ],
  },
  {
    id: "a-simple-weekly-routine",
    title: "A simple weekly routine",
    paragraphs: [
      "You do not need a retainer to keep this going. A small, repeatable routine is enough for most pet food brands.",
    ],
    bullets: [
      "Monday: review last week's ads and write down which angle won and which lost.",
      "Tuesday: look at what two or three competing pet brands launched or kept running.",
      "Wednesday: write two new angles and make one static ad for each.",
      "Thursday: launch them next to the current winner.",
      "Friday: note what you learned in one sentence, so next week starts from knowledge and not memory.",
    ],
  },
];
