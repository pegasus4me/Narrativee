import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";
import { z } from "zod";

export class MetaError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function metaFrontendOrigin() {
  return new URL(
    process.env.WEB_APP_URL ||
      process.env.FRONTEND_URL ||
      "http://localhost:3010",
  ).origin;
}

export function metaConfig() {
  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const configId = process.env.META_LOGIN_CONFIG_ID;
  const encryptionKey = process.env.ENCRYPTION_KEY;
  const isKeyValid = /^[a-f\d]{64}$/i.test(encryptionKey ?? "");
  if (!appId || !appSecret || !configId || !isKeyValid) {
    // Names only, never values: tells operators which deploy variable to fix.
    const invalid = [
      !appId && "META_APP_ID",
      !appSecret && "META_APP_SECRET",
      !configId && "META_LOGIN_CONFIG_ID",
      !isKeyValid && "ENCRYPTION_KEY (must be 64 hex characters)",
    ].filter(Boolean);
    console.warn("Meta connection not configured:", invalid.join(", "));
    throw new MetaError(
      503,
      "Meta connection is not configured. Contact your workspace administrator.",
    );
  }
  const backend = new URL(
    process.env.BACKEND_URL ||
      process.env.BETTER_AUTH_URL ||
      "http://localhost:3002",
  );
  const frontend = new URL(metaFrontendOrigin());
  if (
    process.env.NODE_ENV === "production" &&
    (backend.protocol !== "https:" || frontend.protocol !== "https:")
  ) {
    console.warn(
      "Meta connection requires HTTPS origins:",
      backend.origin,
      frontend.origin,
    );
    throw new MetaError(503, "Meta connection requires HTTPS.");
  }
  return {
    appId,
    appSecret,
    configId,
    key: Buffer.from(encryptionKey!, "hex"),
    redirectUri: new URL("/api/meta/callback", backend).href,
    frontendOrigin: frontend.origin,
  };
}

export const stateHash = (state: string) =>
  createHash("sha256").update(state).digest("hex");

export function metaLoginUrl(state: string) {
  const config = metaConfig();
  const url = new URL("https://www.facebook.com/v25.0/dialog/oauth");
  url.search = new URLSearchParams({
    client_id: config.appId,
    config_id: config.configId,
    redirect_uri: config.redirectUri,
    response_type: "code",
    state,
  }).toString();
  return url.href;
}

export function encryptMetaToken(token: string, brandId: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", metaConfig().key, iv);
  cipher.setAAD(Buffer.from(brandId));
  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
}

export function decryptMetaToken(value: string, brandId: string) {
  const bytes = Buffer.from(value, "base64");
  const decipher = createDecipheriv(
    "aes-256-gcm",
    metaConfig().key,
    bytes.subarray(0, 12),
  );
  decipher.setAAD(Buffer.from(brandId));
  decipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([
    decipher.update(bytes.subarray(28)),
    decipher.final(),
  ]).toString("utf8");
}

const tokenSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
});

export async function graphRequest(
  path: string,
  params: URLSearchParams,
  token?: string,
  post = false,
): Promise<unknown> {
  const url = new URL(`https://graph.facebook.com/v25.0/${path}`);
  if (token)
    params.set(
      "appsecret_proof",
      createHmac("sha256", metaConfig().appSecret).update(token).digest("hex"),
    );
  if (!post) url.search = params.toString();
  let response: globalThis.Response;
  try {
    response = await fetch(url, {
      method: post ? "POST" : "GET",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: post ? params : undefined,
      signal: AbortSignal.timeout(15_000),
      redirect: "error",
    });
  } catch {
    throw new MetaError(502, "Meta could not be reached. Please retry.");
  }
  const data = await response.json().catch(() => null);
  const error = z
    .object({ error: z.object({ code: z.number().optional() }) })
    .safeParse(data);
  if (!response.ok || error.success) {
    if (error.success && error.data.error.code === 190)
      throw new MetaError(
        409,
        "Your Meta connection has expired or was revoked. Reconnect Meta.",
      );
    throw new MetaError(
      502,
      "Meta could not complete the request. Check your permissions and try again.",
    );
  }
  return data;
}

export async function exchangeMetaCode(code: string) {
  const config = metaConfig();
  const short = z.object({ access_token: z.string().min(1) }).parse(
    await graphRequest(
      "oauth/access_token",
      new URLSearchParams({
        client_id: config.appId,
        client_secret: config.appSecret,
        redirect_uri: config.redirectUri,
        code,
      }),
      undefined,
      true,
    ),
  );
  const token = tokenSchema.parse(
    await graphRequest(
      "oauth/access_token",
      new URLSearchParams({
        client_id: config.appId,
        client_secret: config.appSecret,
        grant_type: "fb_exchange_token",
        fb_exchange_token: short.access_token,
      }),
      undefined,
      true,
    ),
  );
  const permissions = z
    .object({
      data: z.array(z.object({ permission: z.string(), status: z.string() })),
    })
    .parse(
      await graphRequest(
        "me/permissions",
        new URLSearchParams(),
        token.access_token,
      ),
    );
  if (
    !permissions.data.some(
      (permission) =>
        permission.permission === "ads_read" && permission.status === "granted",
    )
  )
    throw new MetaError(
      400,
      "Allow read access to your ad accounts when connecting Meta.",
    );
  const profile = z
    .object({ id: z.string().regex(/^\d+$/), name: z.string() })
    .parse(
      await graphRequest(
        "me",
        new URLSearchParams({ fields: "id,name" }),
        token.access_token,
      ),
    );
  return {
    token: token.access_token,
    expiresAt: new Date(Date.now() + token.expires_in * 1000),
    profile,
  };
}

const adAccountSchema = z.object({
  id: z.string().regex(/^act_\d+$/),
  name: z.string(),
  currency: z.string(),
  account_status: z.number(),
  timezone_name: z.string(),
});
const accountFields = "id,name,currency,account_status,timezone_name";

export async function metaAdAccounts(token: string, cursor?: string) {
  const params = new URLSearchParams({ fields: accountFields, limit: "100" });
  if (cursor) params.set("after", cursor);
  const result = z
    .object({
      data: z.array(adAccountSchema),
      paging: z
        .object({
          next: z.string().optional(),
          cursors: z.object({ after: z.string().optional() }).optional(),
        })
        .optional(),
    })
    .parse(await graphRequest("me/adaccounts", params, token));
  return {
    accounts: result.data,
    cursor: result.paging?.next ? (result.paging.cursors?.after ?? null) : null,
  };
}

export async function metaAdAccount(token: string, accountId: string) {
  const id = z
    .string()
    .regex(/^act_\d+$/)
    .parse(accountId);
  return adAccountSchema.parse(
    await graphRequest(
      id,
      new URLSearchParams({ fields: accountFields }),
      token,
    ),
  );
}
