/** Copy for the pet brand marketing guide; kept apart from the page so editing text never touches layout. */
export interface GuideSection {
  readonly id: string;
  readonly title: string;
  readonly paragraphs: readonly string[];
  readonly bullets?: readonly string[];
}

export const GUIDE_UPDATED_ON = "November 2026";

export const GUIDE_INTRO =
  "Marketing a pet brand is marketing to someone who treats the product as part of caring for a family member. That changes what works in an ad, how you test, and whether you need an agency at all. This guide is a practical plan for small and mid-size pet brands that sell food, treats, supplements, toys or accessories online and want to grow through Meta ads.";

export const GUIDE_SECTIONS: readonly GuideSection[] = [
  {
    id: "buyer",
    title: "Know who is actually buying",
    paragraphs: [
      "The buyer is rarely \"a pet owner\". It is a first-time puppy owner worried about doing things right, a long-time cat owner with a fussy eater, or someone whose senior dog has slowed down. Each of them has a different worry and reads an ad differently.",
      "Before you brief anyone, write three short buyer situations for your product. One sentence each: who they are, what they are worried about, and what would make them try you. These become the basis for every ad you make.",
    ],
  },
  {
    id: "offer",
    title: "Make one clear promise per product",
    paragraphs: [
      "Pet shoppers compare constantly, so a vague brand message loses to a specific one. For each product, pick the one thing it does that you can stand behind: a single protein for a sensitive stomach, a chew that lasts longer, a litter with less dust.",
      "Say only what you can support. Health and nutrition claims need care, and platforms review ads for them. When in doubt, describe what the product is and what is in it rather than promising a result.",
    ],
  },
  {
    id: "channels",
    title: "Why most pet brands start with Meta",
    paragraphs: [
      "Facebook and Instagram let you reach people by interest and behaviour, and pet content is already a big part of what people share there. A static image ad is a low-cost way to test which buyer situation and which promise gets a reaction before you spend on video or on other channels.",
      "You do not need every channel. A small brand usually learns more from testing many ad ideas on one channel than from running a few ads everywhere.",
    ],
  },
  {
    id: "testing",
    title: "Build a simple testing routine",
    paragraphs: [
      "Treat each ad as a question: does this buyer care about this promise? Keep the test small enough that you can read the result.",
    ],
    bullets: [
      "Change one thing at a time: the headline, the image or the offer, not all three.",
      "Run each idea long enough to see a pattern before you cut it, and write down what you expected first.",
      "Keep a list of angles that worked and angles that did not, per product.",
      "Refresh creative on a schedule. Pet feeds are crowded and the same image tires people out.",
    ],
  },
  {
    id: "research",
    title: "Learn from ads that keep running",
    paragraphs: [
      "Meta's Ad Library shows which ads a brand has live, and when each started. An ad that has been running for a long time is not proof it works, but it is a reasonable hint that the advertiser kept paying for it.",
      "Use that as a source of angles, not as something to copy. Our pet ad gallery collects live static ads from pet brands so you can see how food, treat and toy brands present similar products, and our Meta ad sizes page lists the formats you will need to export.",
    ],
  },
  {
    id: "creative",
    title: "Make creative that feels like a pet owner made it",
    paragraphs: [
      "Pet audiences respond to real animals, real homes and real bowls. Polished studio shots can look like every other brand in the feed.",
    ],
    bullets: [
      "Use photos of your own product and real animals, not stock images.",
      "Put the pet in the part of the image the eye lands on first.",
      "Keep text short enough to read on a phone at a glance.",
      "Make several versions of the same idea so you can learn which framing lands.",
    ],
  },
  {
    id: "agency",
    title: "Agency, freelancer or in-house?",
    paragraphs: [
      "A pet marketing agency can make sense when you need strategy, media buying, email and creative handled together and have the budget to retain them. The trade-off is cost and speed: new creative often moves at the pace of the agency's queue.",
      "If your main bottleneck is a steady supply of fresh static ads to test, a tool that produces them from your brand's own products and voice may cover that part for less, while you keep media buying in house or with a freelancer. Narrativee is built for that case: it makes new static Meta ads for pet brands so testing never waits on a design queue. Many brands end up mixing the options, so decide by where your bottleneck is.",
    ],
  },
  {
    id: "next",
    title: "A four-week starting plan",
    paragraphs: ["If you are starting from nothing, this is a reasonable first month."],
    bullets: [
      "Week 1: write your three buyer situations and one promise per product.",
      "Week 2: make eight to ten static ads covering those situations, with one idea per ad.",
      "Week 3: launch them, read the first results, and note which angles got a reaction.",
      "Week 4: cut what did not work, make new versions of what did, and plan the next batch.",
    ],
  },
];
