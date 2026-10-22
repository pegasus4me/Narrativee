import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import WorkspaceHeader from "../app/components/workspace/WorkspaceHeader";
import { LanguageProvider } from "../app/components/providers/LanguageProvider";
import { BrandContext } from "../app/components/workspace/BrandProvider";

test("workspace header shows the current page and an upgrade action", () => {
  for (const title of ["Studio", "Brand brain", "Overview"]) {
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <BrandContext.Provider
          value={{
            brands: [],
            active: null,
            loading: false,
            error: null,
            legacyId: null,
            retry: () => {},
            select: () => {},
            remove: async () => null,
          }}
        >
          <WorkspaceHeader title={title} />
        </BrandContext.Provider>
      </LanguageProvider>,
    );
    assert.ok(markup.includes(title));
    assert.match(markup, /<button[^>]*>Upgrade now<\/button>/);
    assert.doesNotMatch(markup, /Available credits|Workspace|Narrativee/);
  }
});
