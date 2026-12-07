/** Copy for the dog food and cat food ads guide; kept apart from the page so editing text never touches layout. */
export interface GuideSection {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export const GUIDE_UPDATED_ON = "December 2026";

export const GUIDE_INTRO =
  "Dog food and cat food ads all seem to promise the same thing: a healthier, happier pet. The ones worth learning from are the ads that stay live for weeks, because advertisers stop paying for ads that do not work. This guide shows how to read dog food and cat food ads like a marketer, what to write down, and how to turn it into static ads of your own.";

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: "where",
    title: "Where to find dog food and cat food ads",
    paragraphs: [
      "Meta publishes every ad that is currently running in its Ad Library, and you can search it by brand name for free. That is the most reliable source, because you see the real ad and the date it started.",
      "Our pet ad gallery collects live static ads from pet brands in one place, so you can compare several brands without searching each one. Treat any ad you find as a lead for your own thinking, not as a template to copy.",
    ],
  },
  {
    id: "longevity",
    title: "Start with how long an ad has been live",
    paragraphs: [
      "An ad that has run for months has probably earned its budget. An ad that ran for three days may have been a test that did not work. Neither fact is proof, because you cannot see results, but run time is the best public signal you have.",
      "When you list the ads you find, record the start date next to each one. Sort by run time and study the oldest first.",
    ],
  },
  {
    id: "read",
    title: "What to write down for each ad",
    paragraphs: [
      "Do not just save screenshots. Write the same six notes for every ad so you can compare them later:",
    ],
    bullets: [
      "The buyer: puppy owner, senior dog owner, owner of a picky cat, owner of a pet with a sensitive stomach.",
      "The angle: ingredients, convenience, a feeding problem, a life stage, or the brand itself.",
      "The first line of text and the headline.",
      "The image: the pet, the product, the bowl, or a person.",
      "The offer: a trial, a bundle, a discount, or none.",
      "The call to action button.",
    ],
  },
  {
    id: "angles",
    title: "Angles you will see again and again",
    paragraphs: [
      "Once you have notes on twenty or thirty ads, patterns appear. In dog food and cat food they tend to fall into a handful of families.",
    ],
    bullets: [
      "Ingredients: what is in the food and what is left out.",
      "Convenience: delivery, portioning or subscriptions.",
      "A problem: a fussy eater, a sensitive stomach, a dull coat.",
      "Life stage: puppy, adult, senior, kitten.",
      "Trust: vets, nutritionists, or a clear explanation of how the food is made.",
      "The pet: a close-up of a happy animal eating.",
    ],
  },
  {
    id: "layout",
    title: "Look at the layout, not only the words",
    paragraphs: [
      "In a crowded feed, the image does most of the work. Notice whether the pet fills the frame, whether the product is visible, and how much text sits on the image. Notice what you could read if the ad appeared for one second on a phone.",
      "Pet food is a category where many ads use similar photography. A clear, uncluttered image with one idea often stands out more than a busy one.",
    ],
  },
  {
    id: "claims",
    title: "Watch the claims, and do not copy them",
    paragraphs: [
      "Food and supplement ads sit close to health claims. Seeing a claim in someone else's ad does not mean you can make it. Each brand is responsible for what it can support, and Meta reviews ads against its own advertising standards.",
      "Borrow the structure of an ad, such as the angle or the layout, and write your own claims from what you can document about your product.",
    ],
  },
  {
    id: "gaps",
    title: "Find the gap",
    paragraphs: [
      "The point of studying competitors is not to repeat them. Look at your notes and ask which buyers and angles nobody is addressing. If every ad speaks to puppy owners, a clear ad for owners of senior dogs may be easy to notice. If every ad is about ingredients, an ad about the feeding routine may be different enough to get attention.",
      "Write two or three gaps, then make one ad for each.",
    ],
  },
  {
    id: "test",
    title: "Turn your notes into a small test",
    paragraphs: [
      "Pick one product and one buyer. Make three static ads that change one thing at a time: the angle, the image, or the offer. Run them to the same audience with equal budgets, and give them enough time to collect data before you decide.",
      "Keep what you learn in a short document: what you changed, what happened and what you will try next. After a few rounds you will know more about your buyers than any single competitor ad can tell you.",
    ],
  },
  {
    id: "fresh",
    title: "Refresh the research regularly",
    paragraphs: [
      "Competitors change their ads often, so a list from three months ago is out of date. Set a monthly reminder to check the same brands again, note what is new and what has quietly disappeared, and add the findings to your document.",
      "Narrativee helps pet brands do this with fresh Meta static ads built from their own brand details, so the creative stays current without a long production cycle.",
    ],
  },
];
