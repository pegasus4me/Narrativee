import assert from "node:assert/strict";
import test from "node:test";
import { readRisingQueries, watchMarket, type TrendsDependencies } from "../src/market-trends/market-trends";
import type { RisingQuery, TrendTerms } from "../src/market-trends/market-trends.types";
import { normalizeRisingQueries } from "../src/market-trends/treg-trends";

const rising = (term: string, query: string): RisingQuery => ({
  term,
  query,
  growth: 100,
  isBreakout: false,
  geo: "US",
  url: `https://trends.google.com/${encodeURIComponent(query)}`,
});

test("rising searches are read from SerpApi's answer, lowercased, with Breakout flagged and bad rows dropped", () => {
  const queries = normalizeRisingQueries(
    {
      related_queries: {
        rising: [
          { query: "Homemade Dog Food Risks", value: "Breakout", extracted_value: 5000, link: "https://trends.google.com/a" },
          { query: "best fresh dog food", value: "+50%", extracted_value: 50.4, link: "https://trends.google.com/b" },
          { query: "", value: "+10%", extracted_value: 10, link: "https://trends.google.com/c" },
          { query: "no link", value: "+10%", extracted_value: 10 },
        ],
      },
    },
    "dog food",
    "US",
  );
  assert.deepEqual(
    queries.map(({ query, growth, isBreakout, term }) => [query, growth, isBreakout, term]),
    [
      ["homemade dog food risks", 5000, true, "dog food"],
      ["best fresh dog food", 50, false, "dog food"],
    ],
  );
  assert.deepEqual(normalizeRisingQueries({ related_queries: null }, "dog food", "US"), []);
  assert.deepEqual(normalizeRisingQueries("not json", "dog food", "US"), []);
});

test("a failing term is counted, not thrown, and a search seen under two terms is kept once", async (t) => {
  t.mock.method(console, "error", () => {});
  const terms: TrendTerms = { terms: ["dog food", "fresh dog food", "dog treats"], geo: "US" };
  const result = await readRisingQueries(terms, {
    risingQueries: async (term) => {
      if (term === "dog treats") throw new Error("treg down");
      return [rising(term, "best fresh dog food"), rising(term, `${term} delivery`)];
    },
  });
  assert.equal(result.failed, 1);
  assert.deepEqual(result.queries.map(({ query }) => query), [
    "best fresh dog food",
    "dog food delivery",
    "fresh dog food delivery",
  ]);
});

function fakes(): TrendsDependencies & { savedTerms: TrendTerms[]; labelled: string[]; chosen: number } {
  const stored: { id: string; term: string; query: string }[] = [];
  const state = {
    savedTerms: [] as TrendTerms[],
    labelled: [] as string[],
    chosen: 0,
  };
  return Object.assign(state, {
    reader: { risingQueries: async (term: string) => [rising(term, "best fresh dog food"), rising(term, "french bulldog")] },
    chooseTerms: async () => {
      state.chosen++;
      return { terms: ["dog food"], geo: "US" };
    },
    saveTerms: async (terms: TrendTerms) => {
      state.savedTerms.push(terms);
    },
    saveQueries: async (queries: readonly RisingQuery[]) => {
      const fresh = queries.filter(({ query }) => !stored.some((row) => row.query === query));
      stored.push(...fresh.map(({ term, query }) => ({ id: query, term, query })));
      return fresh.length;
    },
    pending: async (limit: number) => stored.filter(({ id }) => !state.labelled.includes(id)).slice(0, limit),
    saveAnalysis: async (id: string) => {
      state.labelled.push(id);
    },
    analyze: async (queries: readonly Pick<RisingQuery, "term" | "query">[]) =>
      queries.map(({ query }) => (query === "french bulldog" ? null : { relevant: true, why: "Buyers compare fresh food." })),
  });
}

test("a market pass chooses the brand's terms once, stores new searches and labels what waits", async () => {
  const deps = fakes();
  const first = await watchMarket({ id: "b1", name: "Acme", terms: null }, deps);
  assert.deepEqual(first, { read: 2, added: 2, analyzed: 1, failed: 0 });
  assert.equal(deps.chosen, 1);
  assert.deepEqual(deps.savedTerms, [{ terms: ["dog food"], geo: "US" }]);

  // Saved terms are reused; a search the model could not label is tried again.
  const second = await watchMarket({ id: "b1", name: "Acme", terms: { terms: ["dog food"], geo: "US" } }, deps);
  assert.deepEqual(second, { read: 2, added: 0, analyzed: 0, failed: 0 });
  assert.equal(deps.chosen, 1);
  assert.deepEqual(deps.labelled, ["best fresh dog food"]);
});
