import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import express from "express";
import cookieParser from "cookie-parser";
import { Pool } from "pg";
import sharp from "sharp";

test(
  "products and private photos persist, stay within their brand, and archive together",
  {
    skip: !process.env.TEST_DATABASE_URL,
  },
  async () => {
    const url = process.env.TEST_DATABASE_URL!;
    assert.match(new URL(url).pathname, /^\/brand_products_test_[a-z0-9_]+$/);
    process.env.LOCAL_DATABASE_URL = url;
    process.env.BRAND_BRAIN_LOCAL_DIR = await mkdtemp(
      join(tmpdir(), "narrativee-products-test-"),
    );
    process.env.NODE_ENV = "test";
    process.env.BETTER_AUTH_SECRET =
      "isolated-product-test-secret-000000000000000";
    process.env.BETTER_AUTH_URL = "http://localhost:3002";
    for (const key of [
      "SUPABASE_STORAGE_ENDPOINT",
      "SUPABASE_STORAGE_REGION",
      "SUPABASE_STORAGE_ACCESS_KEY_ID",
      "SUPABASE_STORAGE_SECRET_ACCESS_KEY",
      "SUPABASE_STORAGE_BUCKET",
    ])
      delete process.env[key];
    const pool = new Pool({ connectionString: url });
    for (const file of [
      "0000_windy_toxin.sql",
      "0004_site_analysis.sql",
      "0005_competitor_analysis.sql",
      "0006_brands.sql",
      "0007_discovery_messages.sql",
      "0008_studio_projects.sql",
      "0010_brand_brain.sql",
      "0011_brand_brain_discovery.sql",
      "0019_trial_credits.sql",
      "0020_studio_project_title.sql",
      "0021_billing.sql",
      "0023_brand_products.sql",
      "0038_brand_competitors.sql",
      "0041_competitor_spying.sql",
      "0042_social_spying.sql",
      "0040_studio_asset_source.sql",
      "0024_trial_allowance.sql",
      "0026_studio_campaigns.sql",
      "0027_campaign_workflow_state.sql",
      "0028_studio_project_product.sql",
      "0031_campaign_goal.sql",
      "0032_campaign_context.sql",
    ]) {
      await pool.query(await readFile(`drizzle/${file}`, "utf8"));
    }
    // The deployment runner replays additive migrations; this one must be safe twice.
    await pool.query(await readFile("drizzle/0023_brand_products.sql", "utf8"));
    const { auth, pool: authPool } = await import("../src/auth/auth");
    const { toNodeHandler } = await import("better-auth/node");
    const { brandBrainRouter } = await import(
      "../src/Brand/brand-brain/brand-brain.routes"
    );
    const { loadBrandBrainContext } = await import(
      "../src/Brand/brand-brain/context"
    );
    const app = express();
    app.use(cookieParser());
    app.all("/api/auth/*splat", toNodeHandler(auth));
    app.use(express.json());
    app.use("/api/brands", brandBrainRouter);
    const server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api`;
    const call = (path: string, cookie = "", body?: object, method = "GET") =>
      fetch(`${base}${path}`, {
        method,
        headers: {
          Cookie: cookie,
          Origin: "http://localhost:3010",
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    try {
      async function signup(email: string) {
        const response = await call(
          "/auth/sign-up/email",
          "",
          { name: "Product owner", email, password: "TestPassword123!" },
          "POST",
        );
        assert.equal(response.status, 200);
        return {
          id: (await response.json()).user.id,
          cookie: response.headers
            .getSetCookie()
            .map((value) => value.split(";")[0])
            .join("; "),
        };
      }
      const owner = await signup("products-owner@example.test");
      const stranger = await signup("products-stranger@example.test");
      const brandId = randomUUID();
      const otherBrandId = randomUUID();
      for (const id of [brandId, otherBrandId])
        await pool.query(
          "INSERT INTO brand (id, name, url, user_id) VALUES ($1, 'Acme', 'https://acme.example/', $2)",
          [id, owner.id],
        );
      const endpoint = `/brands/${brandId}/brain`;
      const fields = {
        name: " Orange chocolate ",
        description: " Dark chocolate with orange, 100 g. ",
      };
      assert.equal(
        (await call(`${endpoint}/products`, "", fields, "POST")).status,
        401,
      );
      assert.equal(
        (await call(`${endpoint}/products`, stranger.cookie, fields, "POST"))
          .status,
        404,
      );
      assert.equal(
        (
          await call(
            `${endpoint}/products`,
            owner.cookie,
            { ...fields, name: " " },
            "POST",
          )
        ).status,
        400,
      );
      assert.equal(
        (
          await call(
            `${endpoint}/products`,
            owner.cookie,
            { ...fields, description: "x".repeat(4001) },
            "POST",
          )
        ).status,
        400,
      );
      const forbidden = await fetch(`${base}${endpoint}/products`, {
        method: "POST",
        headers: {
          Cookie: owner.cookie,
          Origin: "https://untrusted.example",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(fields),
      });
      assert.equal(forbidden.status, 403);
      const created = await call(
        `${endpoint}/products`,
        owner.cookie,
        fields,
        "POST",
      );
      assert.equal(created.status, 201);
      const product = await created.json();
      assert.equal(product.name, fields.name.trim());
      assert.equal(product.description, fields.description.trim());
      const image = await sharp({
        create: { width: 32, height: 24, channels: 4, background: "#123456" },
      })
        .png()
        .toBuffer();
      const upload = (target = endpoint, bytes = image) =>
        fetch(
          `${base}${target}/assets?kind=rule&category=imagery&productId=${product.id}`,
          {
            method: "POST",
            headers: {
              Cookie: owner.cookie,
              Origin: "http://localhost:3010",
              "Content-Type": "image/png",
              "X-Filename": "product.png",
            },
            body: new Uint8Array(bytes),
          },
        );
      assert.equal((await upload(`/brands/${otherBrandId}/brain`)).status, 404);
      assert.equal(
        (await upload(endpoint, Buffer.from("not an image"))).status,
        400,
      );
      const photos = [];
      for (let index = 0; index < 2; index++) {
        const response = await upload();
        assert.equal(response.status, 201);
        photos.push(await response.json());
      }
      const stored = await (await call(endpoint, owner.cookie)).json();
      assert.equal(stored.products.length, 1);
      assert.equal(stored.assets.length, 2);
      assert.ok(
        stored.assets.every(
          (asset: { productId: string }) => asset.productId === product.id,
        ),
      );
      assert.equal(
        (await call(`${endpoint}/assets/${photos[0].id}`)).status,
        401,
      );
      assert.equal(
        (await call(`${endpoint}/assets/${photos[0].id}`, stranger.cookie))
          .status,
        404,
      );
      assert.equal(
        (await call(`${endpoint}/assets/${photos[0].id}`, owner.cookie)).status,
        200,
      );
      await assert.rejects(
        pool.query("UPDATE brand_brain_asset SET brand_id = $1 WHERE id = $2", [
          otherBrandId,
          photos[0].id,
        ]),
        (error: { code?: string }) => error.code === "23503",
      );
      assert.equal(
        (
          await call(
            `/brands/${otherBrandId}/brain/products/${product.id}`,
            owner.cookie,
            fields,
            "PATCH",
          )
        ).status,
        404,
      );
      assert.equal(
        (
          await call(
            `${endpoint}/products/${product.id}`,
            owner.cookie,
            {
              name: "Orange chocolate",
              description: "Updated product details",
            },
            "PATCH",
          )
        ).status,
        200,
      );
      const context = await loadBrandBrainContext(brandId);
      assert.equal(
        context.products?.[0]?.description,
        "Updated product details",
      );
      assert.deepEqual(
        context.products?.[0]?.photoIds.sort(),
        photos.map((photo) => photo.id).sort(),
      );
      assert.equal(
        context.approvedRules.length,
        0,
        "Product facts are not global brand rules",
      );
      assert.equal(
        (
          await call(
            `${endpoint}/assets/${photos[0].id}`,
            owner.cookie,
            undefined,
            "DELETE",
          )
        ).status,
        204,
      );
      assert.equal(
        (await loadBrandBrainContext(brandId)).products?.[0]?.photoIds.length,
        1,
      );
      assert.equal(
        (
          await call(
            `${endpoint}/products/${product.id}`,
            stranger.cookie,
            undefined,
            "DELETE",
          )
        ).status,
        404,
      );
      assert.equal(
        (
          await call(
            `${endpoint}/products/${product.id}`,
            owner.cookie,
            undefined,
            "DELETE",
          )
        ).status,
        204,
      );
      const archived = await (await call(endpoint, owner.cookie)).json();
      assert.deepEqual(archived.products, []);
      assert.deepEqual(archived.assets, []);
      assert.equal(
        (await call(`${endpoint}/assets/${photos[1].id}`, owner.cookie)).status,
        404,
      );
      assert.equal((await upload()).status, 404);
      assert.deepEqual((await loadBrandBrainContext(brandId)).products, []);
      assert.equal(
        (
          await call(
            `${endpoint}/products/${product.id}`,
            owner.cookie,
            fields,
            "PATCH",
          )
        ).status,
        404,
      );
      const protectedProduct = await (
        await call(
          `${endpoint}/products`,
          owner.cookie,
          {
            name: "Protected product",
            description: "Keep my edited description",
          },
          "POST",
        )
      ).json();
      const originalFetch = globalThis.fetch;
      const originalKey = process.env.FIRECRAWL_API_KEY;
      process.env.FIRECRAWL_API_KEY = "test-no-network";
      let providerCalls = 0;
      globalThis.fetch = async (input, init) => {
        if (String(input) !== "https://api.firecrawl.dev/v2/scrape")
          return originalFetch(input, init);
        providerCalls++;
        const request = JSON.parse(String(init?.body));
        return Response.json({
          success: true,
          data: request.url.endsWith("/products/soap")
            ? {
                json: {
                  products: [
                    {
                      name: "Extracted soap",
                      description: "Actual soap description",
                      url: "/products/soap",
                      images: [
                        `data:image/png;base64,${image.toString("base64")}`,
                        "data:image/png;base64,YmFk",
                      ],
                    },
                  ],
                },
              }
            : {
                links: [
                  "https://acme.example/products/soap",
                  "https://unrelated.example/products/other",
                ],
                json: {
                  products: [
                    {
                      name: "Orange chocolate",
                      description: "Restores archived chocolate",
                      url: "/products/orange",
                      images: [],
                    },
                    {
                      name: "Protected product",
                      description: "Must not overwrite manual edits",
                      url: "/products/protected",
                      images: [],
                    },
                  ],
                },
              },
        });
      };
      try {
        assert.equal(
          (await call(`${endpoint}/products/extract`, "", {}, "POST")).status,
          401,
        );
        assert.equal(
          (
            await call(
              `${endpoint}/products/extract`,
              stranger.cookie,
              {},
              "POST",
            )
          ).status,
          404,
        );
        assert.equal(providerCalls, 0);
        const extraction = await call(
          `${endpoint}/products/extract`,
          owner.cookie,
          {},
          "POST",
        );
        assert.equal(extraction.status, 200);
        const result = await extraction.json();
        assert.equal(result.imported, 2);
        assert.equal(result.photos, 1);
        assert.ok(
          result.warnings.some((warning: string) =>
            warning.includes("could not be imported"),
          ),
        );
        const library = await (await call(endpoint, owner.cookie)).json();
        const extracted = library.products.find(
          (entry: { name: string }) => entry.name === "Extracted soap",
        );
        assert.equal(extracted.description, "Actual soap description");
        assert.equal(
          library.products.find(
            (entry: { id: string }) => entry.id === protectedProduct.id,
          ).description,
          "Keep my edited description",
        );
        assert.equal(library.products.length, 3);
        // The chocolate comes back with the photo removed alongside it, not the one removed on its own before.
        assert.deepEqual(
          library.assets
            .filter((asset: { productId: string }) => asset.productId === product.id)
            .map((asset: { id: string }) => asset.id),
          [photos[1].id],
        );
        const photo = library.assets.find(
          (asset: { productId: string }) => asset.productId === extracted.id,
        );
        assert.ok(photo);
        assert.equal(photo.sourceUrl, "https://acme.example/products/soap");
        assert.equal(
          (await call(`${endpoint}/assets/${photo.id}`, owner.cookie)).status,
          200,
        );
        assert.equal(
          (await call(`${endpoint}/assets/${photo.id}`, stranger.cookie))
            .status,
          404,
        );
        const repeated = await (
          await call(`${endpoint}/products/extract`, owner.cookie, {}, "POST")
        ).json();
        assert.equal(repeated.imported, 0);
        assert.equal(repeated.photos, 0);
        assert.equal(
          (await (await call(endpoint, owner.cookie)).json()).assets.length,
          2,
        );
        assert.equal(
          (
            await call(
              `${endpoint}/products/${extracted.id}`,
              owner.cookie,
              undefined,
              "DELETE",
            )
          ).status,
          204,
        );
        const afterRemoval = await (
          await call(`${endpoint}/products/extract`, owner.cookie, {}, "POST")
        ).json();
        assert.equal(afterRemoval.imported, 1);
        assert.equal(afterRemoval.photos, 0);
        const restored = await (await call(endpoint, owner.cookie)).json();
        assert.equal(restored.products.length, 3);
        assert.equal(restored.assets.length, 2);
      } finally {
        globalThis.fetch = originalFetch;
        if (originalKey === undefined) delete process.env.FIRECRAWL_API_KEY;
        else process.env.FIRECRAWL_API_KEY = originalKey;
      }
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      await authPool.end();
      await pool.end();
      await rm(process.env.BRAND_BRAIN_LOCAL_DIR!, {
        recursive: true,
        force: true,
      });
    }
  },
);
