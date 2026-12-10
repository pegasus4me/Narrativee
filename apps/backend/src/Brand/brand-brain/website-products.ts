import { z } from "zod";
import { normalizePublicUrl } from "../../analysis/url-policy";
import {
  MAX_EXTRACTED_PRODUCTS,
  type FirecrawlDocument,
} from "../../analysis/firecrawl.client";

const productInput = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(4000),
  url: z.string().max(2048),
  images: z.array(z.string().max(8000)).max(20),
});
export type WebsiteProduct = z.infer<typeof productInput>;

function publicUrl(value: string, base: string) {
  try {
    return normalizePublicUrl(new URL(value, base).toString());
  } catch {
    return null;
  }
}

// Sites often redirect between example.com and www.example.com, so both count as the brand's own site.
function siteHost(url: string) {
  return new URL(url).hostname.replace(/^www\./, "");
}

export function websiteProducts(
  document: FirecrawlDocument,
  pageUrl: string,
): WebsiteProduct[] {
  const result = z
    .object({ products: z.array(z.unknown()).max(20) })
    .safeParse(document.json);
  if (!result.success)
    throw new Error(
      "The website did not return usable product information. Please try again or add a product manually.",
    );
  const products: WebsiteProduct[] = [];
  for (const value of result.data.products) {
    const parsed = productInput.safeParse(value);
    if (!parsed.success) continue;
    const url = publicUrl(parsed.data.url || pageUrl, pageUrl);
    if (!url || siteHost(url) !== siteHost(pageUrl)) continue;
    const images = [
      ...new Set(
        parsed.data.images
          .map((image) =>
            /^data:image\/(png|jpeg|webp);base64,/i.test(image)
              ? image
              : publicUrl(image, pageUrl),
          )
          .filter((image): image is string => Boolean(image)),
      ),
    ];
    if (
      !products.some(
        (product) =>
          product.name.toLowerCase() === parsed.data.name.toLowerCase(),
      )
    )
      products.push({ ...parsed.data, url, images: images.slice(0, 3) });
  }
  return products.slice(0, MAX_EXTRACTED_PRODUCTS);
}

/**
 * Returns the description a product's own page gives it, or null when the page does not list it.
 * Listing cards often show only a badge or tagline, so the product page is the better source.
 */
export function pageDescription(
  card: WebsiteProduct,
  pageProducts: readonly WebsiteProduct[],
): string | null {
  const match =
    pageProducts.find((product) => product.url === card.url) ??
    pageProducts.find(
      (product) => product.name.toLowerCase() === card.name.toLowerCase(),
    ) ??
    (pageProducts.length === 1 ? pageProducts[0] : undefined);
  return match?.description ?? null;
}

export function productPageUrls(
  links: string[] | undefined,
  websiteUrl: string,
) {
  return [
    ...new Set(
      (links ?? [])
        .slice(0, 300)
        .map((link) => publicUrl(link, websiteUrl))
        .filter((url): url is string =>
          Boolean(
            url &&
              siteHost(url) === siteHost(websiteUrl) &&
              url !== websiteUrl &&
              /\/(?:products?|shop)\/[^/?#]+/i.test(new URL(url).pathname),
          ),
        ),
    ),
  ].slice(0, 3);
}
