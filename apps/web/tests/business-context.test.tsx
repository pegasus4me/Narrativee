import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import BrandBusinessContext from "../app/components/workspace/BrandBusinessContext";
import CustomerCategorySelect from "../app/components/workspace/CustomerCategorySelect";
import AgeRangeSelect from "../app/components/workspace/AgeRangeSelect";
import { selectedAgeRanges, toggleAgeRange } from "../lib/age-ranges";
import TargetSegmentsInput from "../app/components/workspace/TargetSegmentsInput";
import { addTargetSegment, readTargetSegments } from "../lib/target-segments";
import { LanguageContext } from "../app/components/providers/language-context";
import {
  getBusinessContext,
  saveBusinessContext,
} from "../lib/api/brand-brain";

test("customer context uses the authenticated brand-scoped API and preserves save errors", async (t) => {
  const context = {
    customerCategory: "Parents & families",
    ageRange: "18–24, 25–34",
    customerProfile:
      "Parents exercising at home\nProfessionals returning to fitness",
    expectations: "Show manageable routines",
  };
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      calls.push({ url: String(url), init });
      return Response.json(context);
    },
  );
  assert.deepEqual(await saveBusinessContext("brand-one", context), context);
  assert.deepEqual(await getBusinessContext("brand-one"), context);
  assert.match(calls[0]!.url, /\/brands\/brand-one\/brain\/business-context$/);
  assert.equal(calls[0]!.init?.method, "PUT");
  assert.deepEqual(JSON.parse(String(calls[0]!.init?.body)), context);
  assert.equal(calls[1]!.init?.method, undefined);
  assert.ok(
    calls.every(
      ({ init }) =>
        init?.credentials === "include" && init.cache === "no-store",
    ),
  );
  t.mock.restoreAll();
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "Brand not found" }, { status: 404 }),
  );
  await assert.rejects(
    saveBusinessContext("other-brand", context),
    /Brand not found/,
  );
});

test("the reusable form provides a category dropdown, target segment and expectations, and blocks submission while loading", () => {
  const markup = renderToStaticMarkup(
    <LanguageContext.Provider
      value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
    >
      <BrandBusinessContext brandId="brand-one" submitLabel="Access Studio" />
    </LanguageContext.Provider>,
  );
  assert.match(
    markup,
    /<select[^>]*aria-label="Customer category"[^>]*required=""/,
  );
  assert.match(markup, /aria-label="Who do you want to reach\?"/);
  assert.match(markup, /aria-label="Age ranges"/);
  assert.match(markup, /title="All ages"/);
  assert.match(markup, /Describe a type of customer and what they need/);
  assert.match(
    markup,
    /First-time customers who need help choosing the right product/,
  );
  assert.match(markup, /aria-label="Expectations"/);
  assert.equal((markup.match(/maxLength="4000"/g) ?? []).length, 2);
  assert.match(markup, /Saved in Brand Brain/);
  assert.match(markup, /Loading customer context/);
  assert.match(markup, /<button[^>]*disabled=""[^>]*>Access Studio<\/button>/);
});

test("age selection shows multiple saved ranges", () => {
  const markup = renderToStaticMarkup(
    <LanguageContext.Provider
      value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
    >
      <AgeRangeSelect
        value="25–34, 35–44"
        disabled={false}
        onChange={() => {}}
      />
    </LanguageContext.Provider>,
  );
  assert.match(markup, /title="25–34, 35–44"/);
});

test("age ranges toggle independently, keep legacy choices and reset to all ages when cleared", () => {
  assert.deepEqual(selectedAgeRanges("35–44"), ["35–44"]);
  assert.equal(toggleAgeRange("All ages", "25–34"), "25–34");
  assert.equal(toggleAgeRange("35–44", "25–34"), "25–34, 35–44");
  assert.equal(toggleAgeRange("25–34, 35–44", "35–44"), "25–34");
  assert.equal(toggleAgeRange("25–34", "25–34"), "All ages");
  assert.deepEqual(selectedAgeRanges("All ages"), []);
});

test("segments round-trip through existing Brand Brain profiles and retain an uncommitted draft when saving", () => {
  assert.deepEqual(readTargetSegments("An existing customer profile"), [
    "An existing customer profile",
  ]);
  const profile = addTargetSegment(
    "  Parents exercising at home\r\n\n",
    "  Professionals returning to fitness  ",
  );
  assert.equal(
    profile,
    "Parents exercising at home\nProfessionals returning to fitness",
  );
  assert.deepEqual(readTargetSegments(profile), [
    "Parents exercising at home",
    "Professionals returning to fitness",
  ]);
  assert.equal(
    addTargetSegment(profile, " PARENTS EXERCISING AT HOME "),
    profile,
  );
  assert.equal(addTargetSegment(profile, " "), profile);
});

test("saved segments render as separate chips with accessible remove buttons", () => {
  const markup = renderToStaticMarkup(
    <LanguageContext.Provider
      value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
    >
      <TargetSegmentsInput
        customerCategory="Fitness & wellness"
        value={"Parents exercising at home\nBusy professionals"}
        draft=""
        onChange={() => {}}
        onDraftChange={() => {}}
        disabled={false}
      />
    </LanguageContext.Provider>,
  );
  assert.match(markup, /aria-label="Selected target segments"/);
  assert.equal((markup.match(/<li /g) ?? []).length, 2);
  assert.match(
    markup,
    /aria-label="Remove segment: Parents exercising at home"/,
  );
  assert.match(markup, /aria-label="Remove segment: Busy professionals"/);
  assert.match(markup, /Press Enter or \+ to add/);
  assert.match(markup, /Beginners looking for short workouts at home/);
  assert.doesNotMatch(markup, /First-time customers who need help choosing/);
  assert.equal(
    (markup.match(/type="button"/g) ?? []).length,
    3,
    "Adding and removing segments must not submit onboarding",
  );
});

test("category choices use demographic, interest and behaviour groups with broad and custom options", () => {
  const markup = renderToStaticMarkup(
    <LanguageContext.Provider
      value={{
        language: "fr",
        setLanguage: () => {},
        t: (text) =>
          text === "Parents & families" ? "Parents et familles" : text,
      }}
    >
      <CustomerCategorySelect
        value="Parents & families"
        disabled={false}
        onChange={() => {}}
      />
    </LanguageContext.Provider>,
  );
  for (const group of ["Demographics", "Interests", "Behaviours"])
    assert.match(markup, new RegExp(`<optgroup label="${group}">`));
  assert.match(
    markup,
    /value="Parents &amp; families" selected="">Parents et familles/,
  );
  assert.match(markup, /value="Broad audience"/);
  assert.match(markup, /value="Other \/ custom audience"/);
});

test("audience suggestions add as segments and hide ones already chosen", () => {
  const markup = renderToStaticMarkup(
    <LanguageContext.Provider
      value={{ language: "en", setLanguage: () => {}, t: (text) => text }}
    >
      <TargetSegmentsInput
        value="Runners"
        draft=""
        onChange={() => {}}
        onDraftChange={() => {}}
        disabled={false}
        suggestions={["Busy parents", "runners"]}
      />
    </LanguageContext.Provider>,
  );
  assert.match(markup, /aria-label="Add segment: Busy parents"/);
  assert.doesNotMatch(markup, /Add segment: runners/);
});
