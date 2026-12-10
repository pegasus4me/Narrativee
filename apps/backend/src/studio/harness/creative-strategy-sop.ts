/**
 * The creative strategy method the agents work by: the message comes before the hook and the
 * format, each ad installs the one belief its buyer is missing, and a winner is iterated one
 * change at a time. One text, shared by the creative specialist, the lead and the daily review,
 * so they cannot drift apart.
 */
export const MISSING_BELIEF_LADDER = [
  "I have this problem",
  "it is bad",
  "there is a fix",
  "this solution makes sense",
  "it is the best one",
  "this company can be trusted",
  "the value justifies the price",
  "now is the time",
] as const;

/** The doubts an ad can remove; an angle names the one its buyer holds. */
export const MISSING_BELIEF_IDS = [
  "no_need",
  "tried_before",
  "disbelief",
  "legit",
  "expensive",
  "not_for_me",
] as const;

export type MissingBeliefId = (typeof MISSING_BELIEF_IDS)[number];

/** What a buyer's doubt asks of the ad, and the static formats that deliver it. */
export const BELIEF_JOBS: readonly {
  readonly id: MissingBeliefId;
  readonly doubt: string;
  readonly job: string;
  readonly formats: readonly string[];
}[] = [
  {
    id: "no_need",
    doubt: "I don't need this",
    job: "problem education",
    formats: ["bold_headline", "lifestyle_scene"],
  },
  {
    id: "tried_before",
    doubt: "I've tried this before",
    job: "a new mechanism that says why the old ones failed",
    formats: ["stat_callout", "benefit_callouts", "us_vs_them"],
  },
  {
    id: "disbelief",
    doubt: "I don't believe it",
    job: "proof and demonstration",
    formats: ["before_after", "ugc_photo", "product_hero"],
  },
  {
    id: "legit",
    doubt: "Is this legit? / What if it doesn't work?",
    job: "authority, testimonials and guarantees",
    formats: ["review_card"],
  },
  {
    id: "expensive",
    doubt: "It's too expensive",
    job: "comparison and value framing",
    formats: ["us_vs_them", "stat_callout"],
  },
  {
    id: "not_for_me",
    doubt: "Is this for people like me?",
    job: "one specific person's story",
    formats: ["ugc_photo", "native_post"],
  },
];

/** The five things to change when iterating a winner, cheapest first. */
export const ITERATION_LEVERS = [
  "the hook (a new first line: fastest and cheapest)",
  "the missing belief it installs",
  "the persona it speaks to",
  "the desire it sells to",
  "the reason it is better that it leads with",
] as const;

/** The doubt behind an angle's missing belief, as the page names it; null for angles from before it was chosen. */
export function missingBelief(
  id: string | undefined,
): (typeof BELIEF_JOBS)[number] | null {
  return BELIEF_JOBS.find((belief) => belief.id === id) ?? null;
}

const jobs = BELIEF_JOBS.map(
  ({ id, doubt, job, formats }) =>
    `${id} ("${doubt}") asks for ${job} (${formats.join(", ")})`,
).join("; ");

/** Prompt section on how to decide what an ad says; the specialist and the lead both read it. */
export const CREATIVE_STRATEGY_SOP = `Creative strategy decides what the ad says; hook, format and visual only decide how it is delivered. Settle the message first, then the hook and format.
- Nobody sees an ad with an empty mind: buyers bring past purchases, rivals' promises and doubts. A buyer moves through beliefs in order: ${MISSING_BELIEF_LADDER.join(" → ")}. An ad need not install them all, but it must install the first one this audience lacks. That missing belief is the angle's message: set it as the angle's missingBelief, and name the buyer it is for with what they already know (unaware of the problem, aware of it, aware of solutions, aware of this product), in the rationale.
- The doubt picks the ad type and the type picks the format: ${jobs}.
- Several angles are several ways into one desire through one mechanism: each from a different pain in the research, so they differ in the belief they install or the buyer they speak to, never one belief in different words.
- At least half the angles come from the buyers' own words, the rest from competitors. When reading rival ads, note what each says and to whom, never its format: a message several rivals already open with adds nothing new to the buyer's head, and a copied format moves an unknown belief, so nothing is left to iterate when it stops working. A move that works in another category ("you've tried this before, here is why this one differs") can be borrowed.
- In reviews and comments look for the problem in their words and how long they have had it, what they tried and why it failed, what they fear when buying, the life they want after, and the phrases they repeat. Three and four star reviews show what almost stopped buyers; a rival's one to three star reviews show what buyers wanted and did not get. Keep their exact words.`;

/** Prompt section on iterating results: one change per ad, so a result says why. */
export const ITERATION_SOP = `Iterate a winner instead of moving on, changing one thing per ad so its result says why: ${ITERATION_LEVERS.join("; ")}. Persona and desire are where most scale hides. Write each iteration as a hypothesis: "If we change <the one thing> for <who>, then <the metric> goes up, because <what the research says>". A concept that keeps winning keeps its idea and gets new openings, version after version, rather than a new format. Where winners cluster by angle, buyer and awareness, double down there and test the same angle on a colder audience.`;

/** What the daily review takes from the method when it proposes a test. */
export const SOP_FOR_REVIEW = `A test's angle is the belief its buyer is missing (${MISSING_BELIEF_LADDER.slice(0, 5).join(" → ")}…), found in what buyers repeat, never a format copied from a rival; say in whyNow which pain it answers and who it is for. Where the brand's winners cluster by angle and buyer, prefer a test that doubles down there or takes it to a colder audience, over a new unrelated idea.`;

export default { BELIEF_JOBS, missingBelief };
