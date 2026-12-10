import type { TimelineEvent } from "@/lib/api/brand-brain";
import type { AppLanguage } from "../providers/language-context";

/** One run of headline text; strong runs are the numbers the reader should see first. */
export interface HeadlineSegment {
  readonly text: string;
  readonly isStrong: boolean;
}

interface WeeklyHeadlineInput {
  readonly events: readonly TimelineEvent[];
  readonly proposalCount: number;
  readonly language: AppLanguage;
  readonly now?: Date;
}

const WEEK_MS = 7 * 86_400_000;

type Finding = "mentions" | "ads" | "posts" | "trends";
type Counts = Record<Finding, number>;
type Plural = Readonly<Record<"one" | "other", string>>;

const FINDING_ORDER = [
  "mentions",
  "ads",
  "posts",
  "trends",
] as const satisfies readonly Finding[];

const COPY = {
  en: {
    findings: {
      mentions: { one: "# customer mention", other: "# customer mentions" },
      ads: { one: "# new competitor ad", other: "# new competitor ads" },
      posts: { one: "# viral post", other: "# viral posts" },
      trends: { one: "# rising search", other: "# rising searches" },
    },
    thisWeek: "This week we spotted ",
    tests: { one: "# test ready", other: "# tests ready" },
    testsReady: " Your strategist has ",
    weighing: " Your strategist is weighing what to test next.",
    quietWeek: "Quiet week so far. In total we've tracked ",
    nothingYet:
      "Your strategist is reading your market. First findings land here.",
  },
  fr: {
    findings: {
      mentions: { one: "# mention client", other: "# mentions clients" },
      ads: {
        one: "# nouvelle pub concurrente",
        other: "# nouvelles pubs concurrentes",
      },
      posts: { one: "# post viral", other: "# posts viraux" },
      trends: { one: "# recherche en hausse", other: "# recherches en hausse" },
    },
    thisWeek: "Cette semaine, nous avons repéré ",
    tests: { one: "# test prêt", other: "# tests prêts" },
    testsReady: " Votre stratège a ",
    weighing: " Votre stratège réfléchit au prochain test.",
    quietWeek: "Semaine calme pour l'instant. Au total, nous avons suivi ",
    nothingYet:
      "Votre stratège étudie votre marché. Les premières trouvailles arrivent ici.",
  },
} as const satisfies Record<AppLanguage, unknown>;

/** How many things each feed found; mentions and ads are grouped per day, so their counts are summed. */
function countFindings(events: readonly TimelineEvent[]): Counts {
  const counts: Counts = { mentions: 0, ads: 0, posts: 0, trends: 0 };
  for (const event of events) {
    if (event.type === "mentions") counts.mentions += event.count;
    else if (event.type === "competitor-ads") counts.ads += event.count;
    else if (event.type === "competitor-post") counts.posts += 1;
    else counts.trends += 1;
  }
  return counts;
}

function pluralize(
  forms: Plural,
  count: number,
  language: AppLanguage,
): string {
  const form =
    new Intl.PluralRules(language).select(count) === "one"
      ? forms.one
      : forms.other;
  return form.replace("#", count.toLocaleString(language));
}

/** "3 rising searches and 2 new competitor ads", with the items strong and the joiners plain. */
function findingList(counts: Counts, language: AppLanguage): HeadlineSegment[] {
  const items = FINDING_ORDER.filter((finding) => counts[finding] > 0).map(
    (finding) =>
      pluralize(COPY[language].findings[finding], counts[finding], language),
  );
  return new Intl.ListFormat(language, { type: "conjunction" })
    .formatToParts(items)
    .map((part) => ({ text: part.value, isStrong: part.type === "element" }));
}

const plain = (text: string): HeadlineSegment => ({ text, isStrong: false });
const hasAny = (counts: Counts): boolean =>
  FINDING_ORDER.some((finding) => counts[finding] > 0);

/** The home headline: what monitoring found this week and what the strategist has ready, falling back to all-time totals on a quiet week. */
export function buildWeeklyHeadline({
  events,
  proposalCount,
  language,
  now = new Date(),
}: WeeklyHeadlineInput): readonly HeadlineSegment[] {
  const copy = COPY[language];
  const weekStart = now.getTime() - WEEK_MS;
  const thisWeek = countFindings(
    events.filter((event) => Date.parse(event.at) >= weekStart),
  );

  if (hasAny(thisWeek)) {
    const next =
      proposalCount > 0
        ? [
            plain(copy.testsReady),
            {
              text: pluralize(copy.tests, proposalCount, language),
              isStrong: true,
            },
            plain("."),
          ]
        : [plain(copy.weighing)];
    return [
      plain(copy.thisWeek),
      ...findingList(thisWeek, language),
      plain("."),
      ...next,
    ];
  }

  const allTime = countFindings(events);
  if (hasAny(allTime))
    return [
      plain(copy.quietWeek),
      ...findingList(allTime, language),
      plain("."),
    ];
  return [plain(copy.nothingYet)];
}
