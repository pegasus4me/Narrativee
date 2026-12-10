import { createHash, randomUUID } from "node:crypto";
import { and, eq, gte, sql } from "drizzle-orm";
import { db } from "../../auth/auth";
import { brand, brandBrainAsset, brandProduct } from "../../auth/schema/schema";
import {
  FirecrawlClient,
  MAX_EXTRACTED_PRODUCTS,
} from "../../analysis/firecrawl.client";
import { BrainError } from "./brain-http";
import { downloadWebsiteImage } from "./website-image";
import { uploadAsset, removeAsset } from "./storage";
import {
  pageDescription,
  productPageUrls,
  websiteProducts,
  type WebsiteProduct,
} from "./website-products";

const extractions = new Map<
  string,
  Promise<{
    imported: number;
    refreshed: number;
    photos: number;
    warnings: string[];
  }>
>();

export function extractBrandProducts(brandId: string) {
  const active = extractions.get(brandId);
  if (active) return active;
  const pending = extract(brandId).finally(() => extractions.delete(brandId));
  extractions.set(brandId, pending);
  return pending;
}

async function extract(brandId: string) {
  const [record] = await db
    .select({ url: brand.url })
    .from(brand)
    .where(eq(brand.id, brandId))
    .limit(1);
  if (!record?.url)
    throw new BrainError(
      400,
      "Add a brand website before extracting products.",
    );
  if (!process.env.FIRECRAWL_API_KEY)
    throw new BrainError(
      503,
      "Product extraction is unavailable. You can add products manually.",
    );
  const scraper = new FirecrawlClient(process.env.FIRECRAWL_API_KEY);
  const homepage = await scraper.extractInitialProducts(record.url);
  const candidates = websiteProducts(homepage, record.url);
  const warnings: string[] = [];
  const visitedPages = new Set([record.url]);
  if (candidates.length < MAX_EXTRACTED_PRODUCTS) {
    const pages = productPageUrls(homepage.links, record.url);
    for (const page of pages) visitedPages.add(page);
    const results = await Promise.allSettled(
      pages.map(async (url) =>
        websiteProducts(await scraper.extractInitialProducts(url), url),
      ),
    );
    for (const result of results) {
      if (result.status === "fulfilled") candidates.push(...result.value);
      else
        warnings.push(
          "A product page could not be read. You can add any missing products manually.",
        );
    }
  }
  const unique = candidates
    .filter(
      (product, index) =>
        candidates.findIndex(
          (other) => other.name.toLowerCase() === product.name.toLowerCase(),
        ) === index,
    )
    .slice(0, MAX_EXTRACTED_PRODUCTS);
  const detailed = await Promise.all(
    unique.map((product) =>
      withPageDescription(scraper, product, visitedPages, warnings),
    ),
  );
  let imported = 0;
  let refreshed = 0;
  let photos = 0;
  for (const product of detailed) {
    const saved = await db.transaction(async (tx) => {
      const [owner] = await tx
        .select({ id: brand.id })
        .from(brand)
        .where(eq(brand.id, brandId))
        .for("update")
        .limit(1);
      if (!owner) throw new BrainError(404, "Brand not found");
      const [existing] = await tx
        .select()
        .from(brandProduct)
        .where(
          and(
            eq(brandProduct.brandId, brandId),
            sql`lower(trim(${brandProduct.name})) = ${product.name.toLowerCase()}`,
          ),
        )
        .limit(1);
      // shortcut: an unedited import is recognised by still matching the listing card text,
      // so a description taken from an earlier page read is not refreshed when the site changes it.
      const description =
        existing &&
        existing.description === product.cardDescription &&
        existing.description !== product.description
          ? product.description
          : existing?.description;
      if (existing?.archivedAt) {
        // Extraction is an explicit request, so it brings back a removed product and the photos removed with it.
        const [restored] = await tx
          .update(brandProduct)
          .set({ archivedAt: null, description, updatedAt: new Date() })
          .where(eq(brandProduct.id, existing.id))
          .returning();
        await tx
          .update(brandBrainAsset)
          .set({ archivedAt: null })
          .where(
            and(
              eq(brandBrainAsset.productId, existing.id),
              gte(brandBrainAsset.archivedAt, existing.archivedAt),
            ),
          );
        return { product: restored!, created: true };
      }
      if (existing && description !== existing.description) {
        const [updated] = await tx
          .update(brandProduct)
          .set({ description, updatedAt: new Date() })
          .where(eq(brandProduct.id, existing.id))
          .returning();
        return { product: updated!, created: false, refreshed: true };
      }
      if (existing) return { product: existing, created: false };
      const [created] = await tx
        .insert(brandProduct)
        .values({
          brandId,
          name: product.name,
          description: product.description,
        })
        .returning();
      return { product: created!, created: true };
    });
    if (saved.created) imported++;
    if ("refreshed" in saved) refreshed++;
    if (!product.images.length)
      warnings.push(
        `No product photos were found for ${product.name}. You can add photos manually.`,
      );
    for (const image of product.images) {
      try {
        if (await importPhoto(brandId, saved.product.id, product, image))
          photos++;
      } catch {
        warnings.push(
          `A photo for ${product.name} could not be imported. Its title and description are saved.`,
        );
      }
    }
  }
  return { imported, refreshed, photos, warnings };
}

// Reads the product's own page for its description; the card text is kept to recognise unedited imports.
async function withPageDescription(
  scraper: FirecrawlClient,
  product: WebsiteProduct,
  visitedPages: ReadonlySet<string>,
  warnings: string[],
): Promise<WebsiteProduct & { cardDescription: string }> {
  const card = { ...product, cardDescription: product.description };
  if (visitedPages.has(product.url)) return card;
  try {
    const page = websiteProducts(
      await scraper.extractInitialProducts(product.url),
      product.url,
    );
    return { ...card, description: pageDescription(product, page) ?? product.description };
  } catch {
    warnings.push(
      `The product page of ${product.name} could not be read, so its listing description is used.`,
    );
    return card;
  }
}

async function importPhoto(
  brandId: string,
  productId: string,
  product: WebsiteProduct,
  reference: string,
) {
  const sourceKey = `product:${productId}:${createHash("sha256").update(reference).digest("hex").slice(0, 32)}`;
  const [existing] = await db
    .select({ id: brandBrainAsset.id })
    .from(brandBrainAsset)
    .where(
      and(
        eq(brandBrainAsset.brandId, brandId),
        eq(brandBrainAsset.sourceKey, sourceKey),
      ),
    )
    .limit(1);
  if (existing) return false;
  const image = await downloadWebsiteImage(reference, product.url);
  const objectKey = `${brandId}/${randomUUID()}.png`;
  await uploadAsset(objectKey, image.bytes, image.mimeType);
  try {
    const inserted = await db.transaction(async (tx) => {
      const [active] = await tx
        .select({ archivedAt: brandProduct.archivedAt })
        .from(brandProduct)
        .where(
          and(
            eq(brandProduct.id, productId),
            eq(brandProduct.brandId, brandId),
          ),
        )
        .for("update")
        .limit(1);
      if (!active || active.archivedAt) return [];
      return tx
        .insert(brandBrainAsset)
        .values({
          brandId,
          productId,
          kind: "rule",
          category: "imagery",
          caption: product.name,
          source: "discovery",
          sourceKey,
          sourceUrl: product.url,
          objectKey,
          filename: "product-photo.png",
          mimeType: image.mimeType,
          bytes: image.bytes.length,
          width: image.width,
          height: image.height,
        })
        .onConflictDoNothing()
        .returning({ id: brandBrainAsset.id });
    });
    if (inserted.length) return true;
    await removeAsset(objectKey);
    return false;
  } catch (error) {
    await removeAsset(objectKey).catch(() => undefined);
    throw error;
  }
}
