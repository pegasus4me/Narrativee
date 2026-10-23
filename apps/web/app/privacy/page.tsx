import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Narrativee collects, uses and protects your data.",
  alternates: { canonical: "/privacy" },
};

const LAST_UPDATED = "October 23, 2026";
const CONTACT_EMAIL = "contact@narrativee.com";

/** Public privacy policy; Meta App Review requires it reachable without sign-in. */
export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 text-foreground">
      <Link href="/" className="text-sm text-muted-foreground hover:underline">
        ← Narrativee
      </Link>
      <h1 className="mt-6 text-3xl font-semibold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last updated: {LAST_UPDATED}
      </p>

      <div className="mt-10 space-y-8 leading-relaxed [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:mt-1 [&_ul]:list-disc [&_ul]:pl-6">
        <section>
          <p>
            Narrativee (&quot;we&quot;, &quot;us&quot;) helps brands research,
            create and measure ad creatives. This policy explains what data we
            collect when you use narrativee.com and our services, why we use it,
            and the choices you have.
          </p>
        </section>

        <section>
          <h2>Data we collect</h2>
          <ul>
            <li>
              <strong>Account data:</strong> your name, email address and, if
              you sign in with Google, your Google profile name and picture.
            </li>
            <li>
              <strong>Brand data you provide:</strong> brand websites, business
              details, uploaded images and logos, and the creatives you generate.
            </li>
            <li>
              <strong>Meta advertising data:</strong> if you connect a Meta
              account, we access, read-only (<code>ads_read</code>), the ad
              accounts you select, their ads, creatives and performance metrics
              (such as impressions, clicks and spend). We never publish, edit or
              delete anything in your Meta account.
            </li>
            <li>
              <strong>Billing data:</strong> your plan and payment status.
              Payments are processed by Stripe; we never see or store your full
              card details.
            </li>
            <li>
              <strong>Usage data:</strong> product analytics such as pages
              visited and features used, and technical logs used to keep the
              service secure and working.
            </li>
          </ul>
        </section>

        <section>
          <h2>How we use your data</h2>
          <ul>
            <li>To provide the service: analyze your brand, generate creatives and show how your ads perform.</li>
            <li>To link your generated creatives to your Meta ads and report their results back to you.</li>
            <li>To manage your account, subscription and credits.</li>
            <li>To secure, maintain and improve the product.</li>
            <li>To contact you about your account or important changes.</li>
          </ul>
          <p className="mt-3">
            We do not sell your data, and we do not use data obtained from Meta
            for advertising, profiling or any purpose other than providing the
            features you requested.
          </p>
        </section>

        <section>
          <h2>Service providers</h2>
          <p>
            We share data only with providers that help us run the service, under
            contracts that limit their use of it: hosting and storage (Render,
            Supabase, Cloudflare), payments (Stripe), AI and content processing
            (such as OpenAI and Firecrawl), email delivery (Resend) and product
            analytics (PostHog). Meta data is processed only to provide your
            requested features.
          </p>
        </section>

        <section>
          <h2>Security and retention</h2>
          <p>
            Meta access tokens are stored encrypted (AES-256-GCM) on our servers
            and are never sent to your browser. We keep your data while your
            account is active. When you disconnect Meta, we delete the stored
            Meta credentials for that brand. When you delete your account, we
            delete your data within 30 days, except where the law requires us to
            keep it (for example, billing records).
          </p>
        </section>

        <section>
          <h2>Deleting your data</h2>
          <p>To delete your data, you can:</p>
          <ul>
            <li>Disconnect Meta at any time in Workspace → Integrations.</li>
            <li>
              Remove Narrativee from your Meta account in Meta Business
              Integrations settings to revoke all access.
            </li>
            <li>
              Email{" "}
              <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
                {CONTACT_EMAIL}
              </a>{" "}
              from your account email to request deletion of your account and
              all associated data. We confirm deletion within 30 days.
            </li>
          </ul>
        </section>

        <section>
          <h2>Your rights</h2>
          <p>
            Depending on where you live, you may have the right to access,
            correct, export or delete your personal data, and to object to or
            restrict its processing. Contact us to exercise these rights. If you
            are in the EU, you may also lodge a complaint with your local data
            protection authority.
          </p>
        </section>

        <section>
          <h2>Changes</h2>
          <p>
            We may update this policy. We will post the new version on this page
            and update the date above.
          </p>
        </section>

        <section>
          <h2>Contact</h2>
          <p>
            Questions about this policy:{" "}
            <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
