const CALL_TIMEOUT_MS = 45_000;

/** How one treg catalog call is sent: GET with a query string, or POST with a JSON body. */
export type TregRequest =
  | { readonly query: Readonly<Record<string, string>> }
  // DataForSEO live routes take a one-task array as their body.
  | { readonly body: Readonly<Record<string, unknown>> | readonly unknown[] };

/**
 * Calls one treg catalog endpoint with the server's token and returns the provider's JSON.
 * `maxCostUsd` only stops a mispriced call; treg refuses before charging above it.
 */
export async function callTreg(
  token: string,
  endpointId: string,
  request: TregRequest,
  maxCostUsd: number,
): Promise<unknown> {
  const url = new URL(`https://treg.to/call/${endpointId}`);
  const headers: Record<string, string> = {
    "X-Treg-Token": token,
    "X-Treg-Route-Max-Cost": String(maxCostUsd),
  };
  let body: string | undefined;
  if ("query" in request)
    for (const [key, value] of Object.entries(request.query))
      url.searchParams.set(key, value);
  else {
    body = JSON.stringify(request.body);
    headers["Content-Type"] = "application/json";
  }
  const response = await fetch(url, {
    method: body ? "POST" : "GET",
    body,
    redirect: "error",
    signal: AbortSignal.timeout(CALL_TIMEOUT_MS),
    headers,
  });
  if (!response.ok)
    throw new Error(`${endpointId} failed (HTTP ${response.status}).`);
  return response.json();
}
