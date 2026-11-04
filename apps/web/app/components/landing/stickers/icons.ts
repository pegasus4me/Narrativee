// The "How it works" stickers, one per workflow step, drawn with the fun-isometric kit.
import {
  VIEWS,
  arc,
  ellipse,
  line,
  onFace,
  pill,
  poly,
  rect,
  ring,
  spark,
} from "./fun";
import { float, hop, jolt, press, sparkle, twinkle, twist } from "./motions";
import type { Icon, Layer, Motion, Shape, Vec } from "./fun";

const LINE = 5;
// the house view: faces turned 18 degrees in their plane and leaned back 36, sides falling down left
const { tilt: FACE, extrude: EXT } = VIEWS.right;

// a white sparkle riding a parent, popped by whatever motion it is given
const glow = (
  parent: string,
  p: Vec,
  r: number,
  m: Motion | ReadonlyArray<Motion>,
): Layer => ({
  parent,
  a: p,
  p,
  m,
  shapes: [{ d: spark(p[0], p[1], r), fill: "white" }],
});

// an ad as it looks in a feed: picture, two lines of copy and a call to action
const adPicture = (
  x: number,
  y: number,
  w: number,
  h: number,
): ReadonlyArray<Shape> => [
  { d: rect(x, y, w, h, 12), fill: "tint" },
  { d: ellipse(x + w * 0.74, y + h * 0.3, h * 0.14), fill: "gold" },
  {
    d: poly(
      [
        [x, y + h],
        [x + w * 0.32, y + h * 0.42],
        [x + w * 0.56, y + h * 0.74],
        [x + w * 0.74, y + h * 0.56],
        [x + w, y + h],
      ],
      4,
    ),
    fill: "main",
  },
];

const SWATCH_FILLS = ["main", "deep", "tint"] as const;
const swatchX = (i: number): number => -76 + i * 76;
const SWATCH_Y = -14;

/** Learn your brand: a website whose brand colours pop out one by one. */
export const brandBrain: Icon = {
  name: "Brand",
  frames: 180,
  // every swatch out, before they drain for the loop
  still: 100,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: "site", p: [250, 262], m: float, shapes: [] },
    {
      id: "window",
      parent: "site",
      tilt: FACE,
      shapes: [
        { d: rect(-130, -110, 260, 220, 24), fill: "white", depth: 1 },
        {
          d: poly(
            [
              [-130, -110],
              [130, -110],
              [130, -66],
              [-130, -66],
            ],
            [24, 24, 0, 0],
          ),
          fill: "tint",
        },
        ...[0, 1, 2].map(
          (i): Shape => ({
            d: ellipse(-100 + i * 24, -88, 7),
            fill: "ink",
            line: false,
          }),
        ),
        { d: line([-100, 64], [60, 64]) },
        { d: line([-100, 88], [10, 88]) },
      ],
    },
    ...SWATCH_FILLS.map(
      (fill, i): Layer => ({
        parent: "window",
        a: [swatchX(i), SWATCH_Y],
        p: [swatchX(i), SWATCH_Y],
        m: [twinkle(14 + i * 14), twinkle(132 + i * 6, true)],
        shapes: [
          {
            d: rect(swatchX(i) - 28, SWATCH_Y - 28, 56, 56, 12),
            fill,
            depth: 0.5,
          },
        ],
      }),
    ),
    glow("site", onFace(FACE, [126, -126]), 24, [
      twinkle(58),
      twinkle(128, true),
    ]),
  ],
};

/** Research: a magnifier sweeping over a competitor ad. */
export const research: Icon = {
  name: "Research",
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    {
      p: [292, 300],
      tilt: FACE,
      shapes: [
        { d: rect(-108, -130, 216, 260, 22), fill: "white", depth: 1 },
        ...adPicture(-84, -106, 168, 116),
        { d: line([-78, 40], [62, 40]) },
        { d: line([-78, 70], [14, 70]) },
        { d: pill(-78, 92, 84, 22), fill: "main", depth: 0.3 },
      ],
    },
    { id: "lens", p: [196, 196], m: twist, shapes: [] },
    {
      parent: "lens",
      tilt: [-20, 28],
      shapes: [
        {
          d: poly(
            [
              [40, 68],
              [68, 40],
              [134, 106],
              [106, 134],
            ],
            [0, 0, 18, 18],
          ),
          fill: "deep",
          depth: 1,
        },
        {
          d: poly(
            [
              [36, 70],
              [70, 36],
              [85, 51],
              [51, 85],
            ],
            5,
          ),
          fill: "grey",
          depth: 1,
        },
        { d: ellipse(0, 0, 60), fill: "white" },
        { d: ring(0, 0, 78, 58), fill: "main", depth: 1 },
        { d: arc(0, 0, 42, 200, 255) },
      ],
    },
    glow("lens", [24, -22], 20, sparkle(20)),
    glow("lens", [-26, 26], 13, sparkle(96)),
  ],
};

const BULB =
  "M-44 64L-44 44C-78 22 -96 -8 -96 -48A96 96 0 0 1 96 -48C96 -8 78 22 44 44L44 64Z";

/** Ideation: a lightbulb hopping as the idea lands. */
export const ideation: Icon = {
  name: "Ideation",
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: "lamp", a: [0, 120], p: [250, 372], m: hop, shapes: [] },
    {
      parent: "lamp",
      tilt: FACE,
      shapes: [
        { d: BULB, fill: "main", depth: 1 },
        {
          d: line([-34, -24], [-17, -46], [0, -24], [17, -46], [34, -24]),
          round: true,
        },
        { d: line([-34, -24], [-30, 44]) },
        { d: line([34, -24], [30, 44]) },
        { d: arc(0, -48, 70, 196, 246) },
        { d: rect(-50, 60, 100, 28, 9), fill: "grey", depth: 0.8 },
        { d: rect(-44, 84, 88, 26, 9), fill: "grey", depth: 0.8 },
        { d: rect(-24, 106, 48, 22, 10), fill: "deep", depth: 0.6 },
      ],
    },
    glow("lamp", [-126, -132], 26, [twinkle(36), twinkle(120, true)]),
    glow("lamp", [134, -150], 30, [twinkle(42), twinkle(126, true)]),
    glow("lamp", [150, -34], 16, [twinkle(48), twinkle(132, true)]),
  ],
};

const CTA: Vec = [-84, 100];
const SHINE = onFace(FACE, [112, -150]);

/** Create: a finished ad card kicking in, its call to action pressed. */
export const create: Icon = {
  name: "Create",
  frames: 180,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: "ad", p: [250, 262], m: jolt(), shapes: [] },
    {
      id: "card",
      parent: "ad",
      tilt: FACE,
      shapes: [
        { d: rect(-112, -140, 224, 280, 24), fill: "white", depth: 1 },
        ...adPicture(-90, -118, 180, 136),
        { d: line([-84, 48], [70, 48]) },
        { d: line([-84, 76], [24, 76]) },
        { d: pill(CTA[0], CTA[1], 120, 28), fill: "grey", depth: 0.4 },
      ],
    },
    {
      parent: "card",
      m: press,
      shapes: [{ d: pill(CTA[0], CTA[1], 120, 28), fill: "deep", depth: 1 }],
    },
    glow("ad", SHINE, 26, [twinkle(30), twinkle(130, true)]),
  ],
};

const BAR_HEIGHTS = [64, 104, 150] as const;
const BAR_FILLS = ["tint", "main", "deep"] as const;
const BAR_BASE = 76;
const barX = (i: number): number => -66 + i * 62;
const PEAK = onFace(FACE, [barX(2) + 30, BAR_BASE - BAR_HEIGHTS[2] - 30]);

/** Analyze: a chart whose bars pop up one by one, the tallest one sparkling. */
export const analyze: Icon = {
  name: "Analyze",
  frames: 180,
  // all three bars up, before they drain for the loop
  still: 100,
  line: LINE,
  extrude: EXT,
  layers: [
    { id: "chart", p: [250, 262], m: float, shapes: [] },
    {
      id: "board",
      parent: "chart",
      tilt: FACE,
      shapes: [
        { d: rect(-130, -112, 260, 224, 24), fill: "white", depth: 1 },
        { d: line([-102, -84], [-102, BAR_BASE + 6], [108, BAR_BASE + 6]) },
      ],
    },
    ...BAR_HEIGHTS.map(
      (h, i): Layer => ({
        parent: "board",
        a: [barX(i), BAR_BASE],
        p: [barX(i), BAR_BASE],
        m: [twinkle(14 + i * 14), twinkle(132 + i * 6, true)],
        shapes: [
          {
            d: rect(barX(i) - 20, BAR_BASE - h, 40, h, 8),
            fill: BAR_FILLS[i],
            depth: 0.4,
          },
        ],
      }),
    ),
    glow("chart", PEAK, 24, [twinkle(58), twinkle(128, true)]),
  ],
};
