import assert from "node:assert/strict";
import test from "node:test";
import { compileBrandBrainContext } from "../src/Brand/brand-brain/context";
import { businessContextKeys } from "../src/Brand/brand-brain/business-context.schema";

test("agents receive user-provided customers and expectations separately from visual rules and website assumptions", () => {
  const context = compileBrandBrainContext(
    [
      {
        kind: "rule",
        category: "other",
        source: "user",
        sourceKey: businessContextKeys.ageRange,
        content: "25–34, 35–44",
      },
      {
        kind: "rule",
        category: "other",
        source: "user",
        sourceKey: businessContextKeys.customerCategory,
        content: "Parents & families",
      },
      {
        kind: "rule",
        category: "other",
        source: "user",
        sourceKey: businessContextKeys.customerProfile,
        content: "Parents exercising at home",
      },
      {
        kind: "rule",
        category: "other",
        source: "user",
        sourceKey: businessContextKeys.expectations,
        content: "Show realistic routines without guilt",
      },
      {
        kind: "rule",
        category: "other",
        source: "discovery",
        sourceKey: "research:audience",
        content: "Hypothesis: competitive athletes",
      },
      { kind: "rule", category: "color", source: "user", content: "Use blue" },
    ],
    [],
  );
  assert.deepEqual(context.businessContext, {
    ageRange: "25–34, 35–44",
    customerCategory: "Parents & families",
    customerProfile: "Parents exercising at home",
    expectations: "Show realistic routines without guilt",
  });
  assert.deepEqual(context.approvedRules, [
    { category: "color", content: "Use blue", source: "user" },
  ]);
  assert.equal(
    context.websiteObservations[0].content,
    "Hypothesis: competitive athletes",
  );
  assert.deepEqual(compileBrandBrainContext([], []).businessContext, {
    ageRange: "All ages",
    customerCategory: "",
    customerProfile: "",
    expectations: "",
  });
});

test("Brand Brain keeps approved rules separate from inspiration and feedback", () => {
  const context = compileBrandBrainContext(
    [
      { kind: "rule", category: "color", content: "Use blue", source: "user" },
      {
        kind: "inspiration",
        category: "imagery",
        content: "Editorial photography",
        source: "user",
      },
      {
        kind: "feedback",
        category: "layout",
        content: "Less crowded",
        source: "user",
      },
    ],
    [
      {
        kind: "inspiration",
        category: "imagery",
        caption: "Warm light",
        filename: "photo.png",
      },
    ],
  );
  assert.deepEqual(context.approvedRules, [
    { category: "color", content: "Use blue", source: "user" },
  ]);
  assert.deepEqual(context.inspirations, [
    { category: "imagery", content: "Editorial photography" },
  ]);
  assert.deepEqual(context.feedback, [
    { category: "layout", content: "Less crowded" },
  ]);
  assert.deepEqual(context.assets, [
    {
      kind: "inspiration",
      category: "imagery",
      caption: "Warm light",
      filename: "photo.png",
      source: "user",
    },
  ]);
});

test("website observations are not silently promoted to approved rules", () => {
  const context = compileBrandBrainContext(
    [
      {
        kind: "rule",
        category: "color",
        content: "Primary: #123456",
        source: "discovery",
        sourceUrl: "https://acme.example/",
      },
      {
        kind: "rule",
        category: "color",
        content: "Primary: #654321",
        source: "user",
      },
    ],
    [
      {
        kind: "rule",
        category: "identity",
        caption: "Detected logo",
        filename: "website-logo.png",
        source: "discovery",
      },
    ],
  );
  assert.equal(context.approvedRules.length, 1);
  assert.equal(context.approvedRules[0].content, "Primary: #654321");
  assert.equal(
    context.websiteObservations[0].sourceUrl,
    "https://acme.example/",
  );
  assert.equal(context.assets[0].source, "discovery");
});
