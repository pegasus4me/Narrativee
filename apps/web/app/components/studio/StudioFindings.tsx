"use client";

import type { CreativeRun } from "@/lib/api/harness";
import { useLanguage } from "../providers/language-context";
import { rankedAdSignal, topAdPerAdvertiser } from "./research/ranked-ads";
import AudienceInsights from "./research/AudienceInsights";

type Analysis = NonNullable<CreativeRun["competitiveAnalysis"]>;

// The few ads competitors back hardest say more than the full ranking.
const TOP_ADS_SHOWN = 3;

// Enough of an ad's opening line to recognise it.
const AD_EXCERPT_CHARS = 110;

interface Finding {
  readonly key: string;
  readonly lead?: string;
  readonly body: string;
}

function FindingList({
  title,
  items,
}: {
  title: string;
  items: readonly Finding[];
}): React.ReactNode {
  if (!items.length) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="m-0 list-disc space-y-2 pl-5 text-sm leading-6">
        {items.map(({ key, lead, body }) => (
          <li key={key}>
            {lead && <span className="font-semibold">{lead} </span>}
            {body}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The analysis summary as one point per sentence, so it reads as findings, not a paragraph. */
function keyPoints(summary: string): Finding[] {
  return (summary.match(/[^.!?]+[.!?]+(?=\s|$)|[^.!?]+$/g) ?? [])
    .map((sentence) => sentence.trim())
    .filter(Boolean)
    .map((sentence) => ({ key: sentence, body: sentence }));
}

/**
 * What the research found, always open and point by point: the key points, each
 * competitor's position, what they keep running, where they invest most and the openings left.
 */
export default function StudioFindings({
  run,
  analysis,
}: {
  run: CreativeRun;
  analysis: Analysis;
}): React.ReactNode {
  const { t } = useLanguage();
  const ads = run.competitorAds ?? [];
  const adText = new Map(ads.map(({ id, text }) => [id, text]));
  const advertisers = new Set(ads.map(({ advertiser }) => advertiser)).size;
  const topAds = topAdPerAdvertiser(run.adRanking?.ads ?? []).slice(
    0,
    TOP_ADS_SHOWN,
  );
  return (
    <section aria-labelledby="studio-findings" className="space-y-6">
      <div className="space-y-1">
        <h2 id="studio-findings" className="text-base font-semibold">
          {t("What we found")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t("{ads} live image ads from {brands} competitors studied")
            .replace("{ads}", String(ads.length))
            .replace("{brands}", String(advertisers))}
        </p>
      </div>
      <AudienceInsights insights={run.audienceInsights ?? []} />
      <FindingList
        title={t("Key points")}
        items={keyPoints(analysis.summary)}
      />
      <FindingList
        title={t("Competitors")}
        items={analysis.competitors.map((competitor) => ({
          key: competitor.advertiser,
          lead: `${competitor.advertiser} (${t(competitor.relationship === "direct" ? "Direct" : "Substitute")}, ${competitor.observedAdIds.length} ${t("ads")}):`,
          body: competitor.positioning,
        }))}
      />
      <FindingList
        title={t("What competitors keep running")}
        items={analysis.creativePatterns.map(({ pattern, observation }) => ({
          key: pattern,
          lead: `${pattern}:`,
          body: observation,
        }))}
      />
      <FindingList
        title={t("Where they invest most")}
        items={topAds.map((ad) => {
          const excerpt = adText
            .get(ad.adId)
            ?.split("\n")[0]
            ?.slice(0, AD_EXCERPT_CHARS);
          return {
            key: ad.adId,
            lead: `${ad.advertiser}:`,
            body: [rankedAdSignal(ad, t), excerpt && `“${excerpt}”`]
              .filter(Boolean)
              .join(" · "),
          };
        })}
      />
      <FindingList
        title={t("Openings for you")}
        items={analysis.opportunities.map(({ opportunity, rationale }) => ({
          key: opportunity,
          lead: `${opportunity}:`,
          body: rationale,
        }))}
      />
    </section>
  );
}
