import { z } from "zod";
import { normalizePublicUrl } from "../analysis/url-policy";
import {
  MAX_EXTRACTED_PRODUCTS,
  type FirecrawlDocument,
} from "../analysis/firecrawl.client";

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
    if (!url || new URL(url).origin !== new URL(pageUrl).origin) continue;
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

export function productPageUrls(
  links: string[] | undefined,
  websiteUrl: string,
) {
  const origin = new URL(websiteUrl).origin;
  return [
    ...new Set(
      (links ?? [])
        .slice(0, 300)
        .map((link) => publicUrl(link, websiteUrl))
        .filter((url): url is string =>
          Boolean(
            url &&
              new URL(url).origin === origin &&
              url !== websiteUrl &&
              /\/(?:products?|shop)\/[^/?#]+/i.test(new URL(url).pathname),
          ),
        ),
    ),
  ].slice(0, 3);
}
