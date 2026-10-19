import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as Dialog from "@radix-ui/react-dialog";
import StudioHeader from "../app/components/studio/StudioHeader";
import { LanguageProvider } from "../app/components/providers/LanguageProvider";

test("StudioHeader renders a logout option", () => {
  const markup = renderToStaticMarkup(
    <LanguageProvider>
      <Dialog.Root>
        <StudioHeader canOpenBrandBrain={true} />
      </Dialog.Root>
    </LanguageProvider>,
  );

  assert.match(markup, /aria-label="Log out"/);
  assert.match(markup, /title="Log out"/);
  assert.match(markup, /Log out/);
});
