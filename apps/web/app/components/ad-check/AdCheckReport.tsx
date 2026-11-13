import type { CompetitorReport, RankedAd } from "@/lib/api/ad-check";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
const LINK = "font-semibold text-[#171717] underline underline-offset-2";

function RankedAdRow({
  ad,
  rank,
}: Readonly<{ ad: RankedAd; rank: number }>): React.ReactNode {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-[#ececec] p-4 sm:flex-row sm:gap-5">
      <div className="shrink-0 sm:w-36">
        <p className="m-0 text-sm font-semibold text-[#8a8a8a]">#{rank}</p>
        <p className="m-0 text-3xl font-semibold tracking-[-0.03em]">
          {ad.daysLive} {ad.daysLive === 1 ? "day" : "days"}
        </p>
        <p className="m-0 text-sm text-[#747474]">
          live since {DATE_FORMAT.format(new Date(ad.startedAt))}
        </p>
        {ad.versions > 1 && (
          <p className="m-0 mt-1 text-sm text-[#747474]">
            {ad.versions} active versions
          </p>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="m-0 text-lg font-semibold">
          {ad.angle ?? "Angle not named: this ad has too little text"}
        </p>
        {ad.text && (
          <p className="m-0 mt-2 line-clamp-3 whitespace-pre-line text-sm text-[#525252]">
            {ad.text}
          </p>
        )}
        <a
          href={ad.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className={`${LINK} mt-3 inline-block text-sm`}
        >
          View this ad on Meta
        </a>
      </div>
    </li>
  );
}

/** One competitor's result: its longest-running ads, or a clear reason there are none. */
export default function AdCheckReport({
  report,
}: Readonly<{ report: CompetitorReport }>): React.ReactNode {
  const pageLink = (
    <a
      href={report.pageUrl}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className={LINK}
    >
      Open its Ad Library page
    </a>
  );
  if (report.status === "no_ads")
    return (
      <section className="rounded-2xl border border-[#ececec] p-5">
        <h2 className="m-0 text-2xl font-semibold tracking-[-0.03em]">
          {report.name}
        </h2>
        <p className="m-0 mt-2 text-[#525252]">
          This page has no active ads with a start date in the chosen country
          right now. {pageLink}
        </p>
      </section>
    );

  return (
    <section>
      <h2 className="m-0 text-2xl font-semibold tracking-[-0.03em]">
        {report.name}
      </h2>
      <p className="m-0 mt-1 text-sm text-[#747474]">
        {report.isPartial
          ? `Ranked from the first ${report.adsRead} active ads Meta returned; this page has more. `
          : `Ranked from ${report.adsRead} active ${report.adsRead === 1 ? "ad" : "ads"}. `}
        {pageLink}
      </p>
      <ol className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
        {report.ads.map((ad, index) => (
          <RankedAdRow key={ad.id} ad={ad} rank={index + 1} />
        ))}
      </ol>
    </section>
  );
}
