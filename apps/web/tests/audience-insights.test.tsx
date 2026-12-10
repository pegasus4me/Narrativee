import assert from "node:assert/strict";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageContext } from "../app/components/providers/language-context";
import AudienceInsights from "../app/components/studio/research/AudienceInsights";
import type { AudienceInsight } from "../lib/api/harness";

const render = (insights: AudienceInsight[]): string =>
  renderToStaticMarkup(
    <LanguageContext.Provider value={{ language: "en", setLanguage: () => {}, t: (value) => value }}>
      <AudienceInsights insights={insights} />
    </LanguageContext.Provider>,
  );

test("each audience insight shows its kind and the customer words behind it", () => {
  const html = render([
        {
          kind: "objection",
          insight: "Buyers drop greens powders because they taste like grass.",
          evidence: [
            { kind: "customer", label: "Taste", detail: "Tastes like grass", url: "https://ig/p/1" },
            { kind: "trend", label: "greens that taste good", detail: "+120%", url: null },
          ],
        },
  ]);
  assert.match(html, /What your customers and the market say/);
  assert.match(html, /Objection:<\/span> Buyers drop greens powders/);
  assert.match(html, /href="https:\/\/ig\/p\/1"/);
  assert.match(html, /greens that taste good/);
});

test("nothing renders for a run without insights", () => {
  assert.equal(render([]), "");
});
