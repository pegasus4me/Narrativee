import assert from "node:assert/strict";
import test from "node:test";
import {
  getOnboardingProfile,
  saveOnboardingProfile,
} from "../lib/api/onboarding";

test("onboarding saves the agency profile through the authenticated API", async (t) => {
  const profile = {
    workspaceType: "agency" as const,
    workspaceName: "North Studio",
    agencySize: "6-10" as const,
  };
  t.mock.method(
    globalThis,
    "fetch",
    async (url: unknown, init?: RequestInit) => {
      assert.match(String(url), /\/api\/onboarding\/profile$/);
      assert.equal(init?.method, "PUT");
      assert.equal(init?.credentials, "include");
      assert.deepEqual(JSON.parse(String(init?.body)), {
        ...profile,
        complete: false,
      });
      return Response.json({ profile: { ...profile, completedAt: null } });
    },
  );
  assert.deepEqual(await saveOnboardingProfile(profile), {
    profile: { ...profile, completedAt: null },
  });
});

test("HTML server errors become readable onboarding errors without exposing the page", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("<!DOCTYPE html><html>Internal server details</html>", {
        status: 500,
        headers: { "Content-Type": "text/html" },
      }),
  );
  await assert.rejects(getOnboardingProfile(), {
    message: "Onboarding is unavailable (HTTP 500). Please try again.",
  });
});

test("onboarding retains JSON API errors and rejects an invalid successful response", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      { error: "Enter valid onboarding details." },
      { status: 400 },
    ),
  );
  await assert.rejects(
    getOnboardingProfile(),
    /Enter valid onboarding details\./,
  );
  t.mock.restoreAll();
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("<!DOCTYPE html>", {
        headers: { "Content-Type": "text/html" },
      }),
  );
  await assert.rejects(
    getOnboardingProfile(),
    /Onboarding returned an invalid response/,
  );
});
