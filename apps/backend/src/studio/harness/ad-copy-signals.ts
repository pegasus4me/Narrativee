import type { ResearchAd } from "./harness.schema";

const MIN_WORD_LENGTH = 3;
const MAX_HOOK_LENGTH = 140;

// shortcut: covers EN/FR/ES/DE/IT function words, extend when a new market language shows noisy keywords.
const STOPWORDS = new Set(
  `the and for you your with this that are our from have has was will can all not but get its more what when who how out new now just than then them they their there here also into over only very
les des une est pas qui que pour avec dans par sur vous votre vos nous notre nos son ses leur leurs aux ces cette tout tous toute toutes plus mais être avoir fait sans comme sont ont elle ils du au en
los las una por con para del como más pero sus nuestro nuestra este esta esto que tu tus
der die das und mit für ist nicht ein eine auf den dem des von sie ihr ihre wir unser auch
il lo gli della delle per con che non una sono più tuo tua`.split(/\s+/),
);

interface LabeledPattern {
  readonly label: string;
  readonly pattern: RegExp;
}

// shortcut: multilingual EN/FR/ES/DE/IT phrasing, extend when a new market shows missed offers.
const OFFER_PATTERNS: readonly LabeledPattern[] = [
  {
    label: "Percentage discount",
    pattern:
      /-\s?\d{1,2}\s?%|\d{1,2}\s?%\s?(off|de réduction|de remise|descuento|rabatt|sconto)/i,
  },
  {
    label: "Free shipping",
    pattern:
      /free (shipping|delivery)|livraison (gratuite|offerte)|env[ií]o gratis|kostenlose?r? versand|spedizione gratuita/i,
  },
  {
    label: "Free gift",
    pattern: /free gift|\b(gift|cadeau|offert|regalo|geschenk|omaggio)\b/i,
  },
  { label: "Promo code", pattern: /\b(code|coupon|gutschein)\b|cupón/i },
  {
    label: "Price shown",
    pattern: /\d+(?:[.,]\d+)?\s?(€|eur\b|\$|£)|[€$£]\s?\d+/i,
  },
  {
    label: "Subscription",
    pattern: /abonne|subscri|suscrip|abonnement|\babo\b|abonnier/i,
  },
  { label: "Bundle", pattern: /\b(bundle|pack|lot de|kit|duo|trio)\b/i },
  {
    label: "Guarantee",
    pattern:
      /satisfait ou rembours|money.?back|guarantee|garantie|garant[ií]a/i,
  },
  {
    label: "Urgency",
    pattern:
      /limited|limitée?|last chance|dernière chance|derniers jours|ends (today|tonight)|only today|aujourd'hui seulement|nur heute|solo hoy|ultimi giorni/i,
  },
];

const CTA_PATTERNS: readonly LabeledPattern[] = [
  {
    label: "Shop / buy",
    pattern:
      /shop now|buy now|order now|achète|achetez|commande[zr]?|comprar?|compra ya|jetzt kaufen|bestellen|acquista/i,
  },
  {
    label: "Discover / learn",
    pattern:
      /découvr|discover|learn more|en savoir plus|descubr|entdecke|scopri/i,
  },
  {
    label: "Try",
    pattern: /\btry\b|essaie|essayez|teste[zr]?|prueba|probier|prova/i,
  },
  {
    label: "Claim offer",
    pattern: /j'en profite|profite[zr]?|claim|get yours|aprovecha|sichern/i,
  },
  {
    label: "Subscribe",
    pattern: /subscribe|abonne-toi|abonnez|suscríbete|abonniere/i,
  },
];

/** Lower-case words of a text, apostrophes split, numbers and emoji dropped. */
export function adWords(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(/['’]/g, " ")
      .match(/\p{L}[\p{L}\p{M}\p{N}-]*/gu) ?? []
  );
}

/** Words that carry meaning: long enough, not a function word, not an advertiser name. */
export function isKeyword(
  word: string,
  excluded: ReadonlySet<string>,
): boolean {
  return (
    word.length >= MIN_WORD_LENGTH &&
    !STOPWORDS.has(word) &&
    !excluded.has(word)
  );
}

/** Two-word phrases with at least one meaningful word; brand names never count. */
export function adPhrases(
  words: readonly string[],
  excluded: ReadonlySet<string>,
): string[] {
  const phrases: string[] = [];
  for (let index = 1; index < words.length; index++) {
    const [first, second] = [words[index - 1]!, words[index]!];
    const bothLong =
      first.length >= MIN_WORD_LENGTH && second.length >= MIN_WORD_LENGTH;
    const isNamed = excluded.has(first) || excluded.has(second);
    const isFiller = STOPWORDS.has(first) && STOPWORDS.has(second);
    if (bothLong && !isNamed && !isFiller) phrases.push(`${first} ${second}`);
  }
  return phrases;
}

function matchingLabels(
  text: string,
  patterns: readonly LabeledPattern[],
): string[] {
  return patterns
    .filter(({ pattern }) => pattern.test(text))
    .map(({ label }) => label);
}

/** Offer mechanics an ad's copy announces (discount, free shipping, bundle…). */
export const adOffers = (text: string): string[] =>
  matchingLabels(text, OFFER_PATTERNS);

/** Calls to action an ad's copy uses, grouped by intent. */
export const adCtas = (text: string): string[] =>
  matchingLabels(text, CTA_PATTERNS);

/** Meta display formats folded into image, video, carousel or other. */
export function adFormat(ad: Pick<ResearchAd, "format">): string {
  const format = ad.format?.toLowerCase() ?? "";
  if (format.includes("video")) return "video";
  if (/carousel|multi|dpa/.test(format)) return "carousel";
  if (/image|photo/.test(format)) return "image";
  return "other";
}

/** First line or sentence of the copy, which is what a scrolling viewer reads. */
export function adHookLine(text: string): string {
  const firstLine =
    text
      .split(/\n|(?<=[.!?])\s/)
      .map((line) => line.trim())
      .find(Boolean) ?? "";
  return firstLine.slice(0, MAX_HOOK_LENGTH);
}
