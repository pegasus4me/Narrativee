import sharp from "sharp";
import { BrainError } from "./brain-http";

/** Longest side, in pixels, of the PNG an SVG is turned into. */
export const SVG_RASTER_MAX_SIDE = 2048;

const MAX_SVG_BYTES = 2 * 1024 * 1024;
const BASE_DENSITY = 72;
const MAX_DENSITY = 2400;

// Anything that makes the renderer read another file or host, or run script. The SVG is only
// rendered once and then discarded, so this guards the renderer, not a later viewer.
const UNSAFE_SVG =
  /<script|<foreignObject|<!ENTITY|<!DOCTYPE|@import|(?:xlink:)?href\s*=\s*["'](?!#|data:)|url\(\s*["']?(?!#|data:)/i;

/** An SVG rendered to a PNG, with the PNG's own size. */
export interface RasterizedSvg {
  readonly bytes: Buffer;
  readonly mimeType: "image/png";
  readonly width: number;
  readonly height: number;
}

/**
 * Renders an SVG upload to a transparent PNG. We store the PNG, never the SVG, because an
 * SVG served from the API origin can carry script, and the image models and canvas only take
 * raster images. shortcut: the safety check is a pattern match; move to a real SVG sanitizer
 * if vector files are ever stored or served.
 */
export async function rasterizeSvg(svg: Buffer): Promise<RasterizedSvg> {
  if (svg.length > MAX_SVG_BYTES)
    throw new BrainError(400, "SVG files can be up to 2 MB");
  if (UNSAFE_SVG.test(svg.toString("utf8")))
    throw new BrainError(
      400,
      "This SVG uses scripts or external files. Export a plain SVG or a PNG.",
    );
  try {
    const { width = 0, height = 0 } = await sharp(svg).metadata();
    if (!width || !height) throw new Error("SVG has no size");
    // Render at the density that fills the target size, so small logos stay sharp.
    const scale = SVG_RASTER_MAX_SIDE / Math.max(width, height);
    const density = Math.min(
      Math.max(Math.round(BASE_DENSITY * scale), BASE_DENSITY),
      MAX_DENSITY,
    );
    const { data, info } = await sharp(svg, {
      density,
      limitInputPixels: 40_000_000,
    })
      .resize({
        width: SVG_RASTER_MAX_SIDE,
        height: SVG_RASTER_MAX_SIDE,
        fit: "inside",
      })
      .png()
      .toBuffer({ resolveWithObject: true });
    return {
      bytes: data,
      mimeType: "image/png",
      width: info.width,
      height: info.height,
    };
  } catch {
    throw new BrainError(400, "Invalid image file");
  }
}
