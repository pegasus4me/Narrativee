"use client";

import { useLanguage } from "../../providers/language-context";
import type { AngleEvidence } from "./angle-evidence";

const LINK_CLASSES = "underline underline-offset-2 hover:text-foreground";

function EvidenceLine({ item }: { item: AngleEvidence }): React.ReactNode {
  const { t } = useLanguage();
  if (item.kind === "trend")
    return (
      <>
        <span className="font-medium text-foreground">
          {t("Rising search")}
        </span>{" "}
        “{item.search}” · {item.growth}
      </>
    );
  if (item.kind === "competitor")
    return (
      <>
        <span className="font-medium text-foreground">
          {t("Competitor ad")}
        </span>{" "}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASSES}
        >
          {item.advertiser}
        </a>
      </>
    );
  const quote = `“${item.quote}”`;
  return (
    <>
      <span className="font-medium text-foreground">
        {t("Your customers")} · {item.topic}
      </span>{" "}
      {item.url ? (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK_CLASSES}
        >
          {quote}
        </a>
      ) : (
        quote
      )}
    </>
  );
}

/** The customer words, rising searches and competitor ads one angle rests on. */
export default function AngleEvidenceList({
  items,
}: {
  items: readonly AngleEvidence[];
}): React.ReactNode {
  const { t } = useLanguage();
  if (!items.length) return null;
  return (
    <div className="space-y-1.5">
      <h4 className="text-xs font-medium text-muted-foreground">
        {t("Based on")}
      </h4>
      <ul className="m-0 list-none space-y-1.5 p-0 text-xs leading-5 text-muted-foreground">
        {items.map((item, index) => (
          <li key={`${item.kind}-${index}`} className="line-clamp-3">
            <EvidenceLine item={item} />
          </li>
        ))}
      </ul>
    </div>
  );
}
