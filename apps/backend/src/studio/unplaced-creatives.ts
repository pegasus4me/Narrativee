// A finished generation's answer starts with this announcement; a proposal only mentions it later.
const DELIVERY_ANNOUNCEMENT =
  /^(?:I created|Created) \d+ complete creative images?\b/;
const LISTED_NAME = /^- (.+)$/gm;

export interface UnplacedAsset {
  readonly id: string;
  readonly projectId: string;
  readonly createdAt: Date;
  /** Uploads and imported ad references sit in the project but are not creatives. */
  readonly source: "generated" | "upload";
}

export interface AssistantMessage {
  readonly projectId: string;
  readonly content: string;
  readonly createdAt: Date;
}

function deliveredNames(content: string): string[] | null {
  if (!DELIVERY_ANNOUNCEMENT.test(content)) return null;
  return [...content.matchAll(LISTED_NAME)].map(([, name]) => name!.trim());
}

/**
 * Names generated images that never reached a canvas, from the delivery
 * message that followed them: the nth image before a delivery gets its nth
 * listed name. Uploads and assets with no later delivery get none.
 */
export function nameUnplacedCreatives(
  assets: readonly UnplacedAsset[],
  messages: readonly AssistantMessage[],
): Map<string, string> {
  const deliveries = messages
    .map((message) => ({ message, names: deliveredNames(message.content) }))
    .filter(
      (delivery): delivery is { message: AssistantMessage; names: string[] } =>
        delivery.names !== null,
    )
    .sort(
      (a, b) => a.message.createdAt.getTime() - b.message.createdAt.getTime(),
    );
  const assigned = new Map<AssistantMessage, number>();
  const names = new Map<string, string>();
  for (const asset of [...assets]
    .filter(({ source }) => source === "generated")
    .sort(
    (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
  )) {
    const delivery = deliveries.find(
      ({ message }) =>
        message.projectId === asset.projectId &&
        message.createdAt.getTime() >= asset.createdAt.getTime(),
    );
    if (!delivery) continue;
    const index = assigned.get(delivery.message) ?? 0;
    assigned.set(delivery.message, index + 1);
    names.set(
      asset.id,
      delivery.names[index] ?? delivery.names[0] ?? "Creative",
    );
  }
  return names;
}
