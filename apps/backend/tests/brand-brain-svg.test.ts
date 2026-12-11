import assert from "node:assert/strict";
import test from "node:test";
import sharp from "sharp";
import { BrainError } from "../src/Brand/brand-brain/brain-http";
import {
  SVG_RASTER_MAX_SIDE,
  rasterizeSvg,
} from "../src/Brand/brand-brain/svg-rasterize";

const svg = (
  body: string,
  size = 'width="120" height="40" viewBox="0 0 120 40"',
) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" ${size}>${body}</svg>`);

test("an SVG logo becomes a sharp PNG with a transparent background", async () => {
  const result = await rasterizeSvg(
    svg('<rect x="10" y="10" width="40" height="20" fill="#ff78e4"/>'),
  );
  assert.equal(result.mimeType, "image/png");
  assert.equal(result.width, SVG_RASTER_MAX_SIDE);
  assert.equal(result.height, Math.round((SVG_RASTER_MAX_SIDE * 40) / 120));
  const metadata = await sharp(result.bytes).metadata();
  assert.equal(metadata.format, "png");
  assert.equal(metadata.hasAlpha, true);
  const { data } = await sharp(result.bytes)
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .raw()
    .toBuffer({ resolveWithObject: true });
  assert.equal(
    data[3],
    0,
    "the corner outside the rectangle stays transparent",
  );
});

test("an SVG with a viewBox only still renders", async () => {
  const result = await rasterizeSvg(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>',
    ),
  );
  assert.equal(Math.max(result.width, result.height), SVG_RASTER_MAX_SIDE);
});

for (const [name, body] of [
  ["script", "<script>alert(1)</script>"],
  [
    "foreignObject",
    "<foreignObject width='10' height='10'><p>x</p></foreignObject>",
  ],
  [
    "external image",
    '<image href="https://example.com/x.png" width="10" height="10"/>',
  ],
  [
    "local file",
    '<image xlink:href="file:///etc/passwd" width="10" height="10"/>',
  ],
  [
    "external css",
    '<rect width="10" height="10" style="fill:url(https://example.com/a)"/>',
  ],
] as const) {
  test(`rejects an SVG with ${name}`, async () => {
    await assert.rejects(
      rasterizeSvg(svg(body)),
      (error: unknown) => error instanceof BrainError && error.status === 400,
    );
  });
}

test("keeps embedded data images and internal references", async () => {
  const dot =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
  const result = await rasterizeSvg(
    svg(
      `<defs><linearGradient id="g"><stop offset="0" stop-color="#000"/></linearGradient></defs><rect width="10" height="10" fill="url(#g)"/><image href="${dot}" width="5" height="5"/>`,
    ),
  );
  assert.equal(result.mimeType, "image/png");
});

test("rejects files that are not SVG or are too large", async () => {
  await assert.rejects(rasterizeSvg(Buffer.from("not an image")), BrainError);
  await assert.rejects(
    rasterizeSvg(Buffer.alloc(2 * 1024 * 1024 + 1, "a")),
    (error: unknown) =>
      error instanceof BrainError && /2 MB/.test(error.message),
  );
});
