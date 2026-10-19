import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import WorkspaceHeader from "../app/components/workspace/WorkspaceHeader";
import { LanguageProvider } from "../app/components/providers/LanguageProvider";

test("workspace header shows the current page and an upgrade action", () => {
  for (const title of ["Studio", "Brand brain", "Overview"]) {
    const markup = renderToStaticMarkup(
      <LanguageProvider>
        <WorkspaceHeader title={title} />
      </LanguageProvider>,
    );
    assert.ok(markup.includes(title));
    assert.match(markup, /<button[^>]*>Upgrade now<\/button>/);
    assert.doesNotMatch(markup, /Available credits|Workspace|Narrativee/);
  }
});
