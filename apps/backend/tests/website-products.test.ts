import assert from "node:assert/strict";
import test from "node:test";
import {
  pageDescription,
  productPageUrls,
  websiteProducts,
} from "../src/Brand/brand-brain/website-products";
import { FirecrawlClient } from "../src/analysis/firecrawl.client";

test("website products require real titles and descriptions and resolve safe product photos", () => {
  const product = {
    name: " Orange soap ",
    description: " Handmade orange soap. ",
    url: "/products/orange",
    images: [
      "/images/soap.png",
      "/images/soap.png",
      "http://127.0.0.1/photo",
      "javascript:alert(1)",
    ],
  };
  const products = websiteProducts(
    {
      json: {
        products: [
          product,
          product,
          { ...product, description: "" },
          { ...product, url: "https://another.example/product" },
        ],
      },
    },
    "https://shop.example/",
  );
  assert.deepEqual(products, [
    {
      name: "Orange soap",
      description: "Handmade orange soap.",
      url: "https://shop.example/products/orange",
      images: ["https://shop.example/images/soap.png"],
    },
  ]);
  assert.throws(
    () => websiteProducts({ json: {} }, "https://shop.example/"),
    /usable product information/,
  );
  assert.deepEqual(
    productPageUrls(
      [
        "/products/orange",
        "/products/orange",
        "https://another.example/products/one",
        "/products/",
        "/about",
        "/shop/two",
        "/product/three",
        "/products/four",
      ],
      "https://shop.example/",
    ),
    [
      "https://shop.example/products/orange",
      "https://shop.example/shop/two",
      "https://shop.example/product/three",
    ],
  );
});

test("Firecrawl product extraction requests bounded JSON fields and preserves homepage scrape formats", async (t) => {
  const requests: Record<string, unknown>[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (_url: unknown, init?: RequestInit) => {
      requests.push(JSON.parse(String(init?.body)));
      return Response.json({
        success: true,
        data: { json: { products: [] }, links: [] },
      });
    },
  );
  const client = new FirecrawlClient("test-key", null);
  await client.extractInitialProducts("https://shop.example/");
  await client.scrapeInitialHomepage("https://shop.example/");
  const formats = requests[0]!.formats as Array<
    | string
    | {
        type: string;
        schema: { properties: { products: { maxItems: number } } };
      }
  >;
  assert.equal(formats[0], "links");
  assert.equal(typeof formats[1] === "object" && formats[1].type, "json");
  assert.equal(
    typeof formats[1] === "object" &&
      formats[1].schema.properties.products.maxItems,
    10,
  );
  assert.deepEqual(requests[1]!.formats, [
    "markdown",
    "links",
    "branding",
    "screenshot",
  ]);
});

test("website products on www belong to a brand saved without www", () => {
  const products = websiteProducts(
    {
      json: {
        products: [
          {
            name: "Collagen",
            description: "Marine collagen.",
            url: "https://www.shop.example/products/collagen",
            images: [],
          },
        ],
      },
    },
    "https://shop.example/",
  );
  assert.equal(products[0]?.url, "https://www.shop.example/products/collagen");
  assert.deepEqual(
    productPageUrls(
      ["https://www.shop.example/products/collagen"],
      "https://shop.example/",
    ),
    ["https://www.shop.example/products/collagen"],
  );
});

test("a product's own page description replaces its listing card badge", () => {
  const card = {
    name: "Créatine Glow™",
    description: "Vitamines B6 & B12 incluses",
    url: "https://shop.example/products/creatine-glow",
    images: [],
  };
  const page = (name: string, url: string, description: string) => ({
    name,
    description,
    url,
    images: [],
  });
  const related = page(
    "Omega 3",
    "https://shop.example/products/omega-3",
    "Huile de poisson en gélules.",
  );
  assert.equal(
    pageDescription(card, [
      related,
      page("Creatine Glow", card.url, "Créatine en poudre pour femmes, 3 g par jour."),
    ]),
    "Créatine en poudre pour femmes, 3 g par jour.",
  );
  assert.equal(
    pageDescription(card, [
      related,
      page("créatine glow™", "https://shop.example/x", "Matched by name."),
    ]),
    "Matched by name.",
  );
  assert.equal(pageDescription(card, [related, { ...related, name: "Zinc" }]), null);
});
