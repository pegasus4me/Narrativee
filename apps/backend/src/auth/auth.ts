import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { mcp } from "better-auth/plugins";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { Pool } from "pg";
import * as schema from "./schema/schema";
import dotenv from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import path from "node:path";
import fs from "node:fs";

// Load .env: walk up from CWD until we find it (works for both turbo & docker)
const loadEnv = () => {
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    const candidate = path.join(dir, ".env");
    if (fs.existsSync(candidate)) {
      dotenv.config({ path: candidate });
      return;
    }
    dir = path.dirname(dir);
  }
  dotenv.config(); // fallback
};
loadEnv();

const databaseUrl =
  process.env.NODE_ENV === "production" || process.env.RENDER === "true"
    ? process.env.DATABASE_URL
    : process.env.LOCAL_DATABASE_URL || process.env.DATABASE_URL;

// Hosted database URLs include sslmode=verify-full and the trusted CA path.
export const pool = new Pool({
  connectionString: databaseUrl,
  // Supabase session mode allows 15 clients shared by live and deploying processes.
  max: 5,
  connectionTimeoutMillis: 10_000,
  idleTimeoutMillis: 10_000,
  application_name:
    process.env.NODE_ENV === "production" ? "narrativee-api" : "narrativee-dev",
  allowExitOnIdle: true,
});

// Prevent crash on idle client error
pool.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

export const db = drizzle(pool, { schema: schema });

function webAppOrigin(): string {
  return new URL(
    process.env.WEB_APP_URL ||
      process.env.FRONTEND_URL ||
      "http://localhost:3010",
  ).origin;
}

export const auth = betterAuth({
  debug: true,
  baseURL: process.env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      enabled: true,
    },
  },

  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google", "microsoft"],
      allowDifferentEmails: true,
    },
  },
  secret: process.env.BETTER_AUTH_SECRET,
  // Lets Claude and other MCP clients sign a user in with OAuth and call /mcp as that user.
  plugins: [
    mcp({ loginPage: `${webAppOrigin()}/auth/signin` }) as BetterAuthPlugin,
  ],
  trustedOrigins: [
    "http://localhost:3000",
    "http://localhost:3010",
    "https://narrativee.com",
  ],
  advanced: {
    useSecureCookies: process.env.NODE_ENV === "production",
    // Behind Cloudflare + Render, x-forwarded-for holds several hops, which Better Auth rejects.
    // shortcut: cf-connecting-ip is spoofable by calls made straight to the onrender.com URL; list Cloudflare/Render CIDRs in trustedProxies if that matters.
    ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          return {
            data: {
              ...user,
              image:
                user.image ||
                "https://static.vecteezy.com/system/resources/previews/059/545/358/non_2x/abstract-pixel-art-background-soft-purple-and-pale-yellow-mosaic-ideal-for-website-banners-digital-art-presentations-and-tech-designs-conveys-a-sense-of-modern-technology-and-digital-fluidity-vector.jpg",
            },
          };
        },
      },
    },
  },
});

/**
 * The MCP OAuth endpoints. `auth` itself is typed without the plugin: its inferred type could not be named
 * from the web app's type check, which reads this file through shared imports.
 */
export const mcpApi = auth.api as unknown as ReturnType<
  typeof mcp
>["endpoints"];
