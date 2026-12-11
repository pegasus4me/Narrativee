import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { Router, type Request, type Response } from "express";
import { mcpApi } from "../auth/auth";
import { createMcpServer } from "./mcp-server";

/** The public origin of this API, which MCP clients use as the protected resource. */
function apiOrigin(request: Request): string {
  const configured = process.env.BETTER_AUTH_URL;
  return configured
    ? new URL(configured).origin
    : `${request.protocol}://${request.get("host")}`;
}

function headersOf(request: Request): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers))
    if (value)
      headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  return headers;
}

function refuseUnauthenticated(request: Request, response: Response): void {
  const metadata = `${apiOrigin(request)}/.well-known/oauth-protected-resource`;
  response
    .status(401)
    .set("WWW-Authenticate", `Bearer resource_metadata="${metadata}"`)
    .json({
      jsonrpc: "2.0",
      error: {
        code: -32000,
        message: "Sign in to Narrativee to use these tools.",
      },
      id: null,
    });
}

/** POST /mcp: stateless Streamable HTTP, one server per request, as the token's user. */
async function handleMcp(request: Request, response: Response): Promise<void> {
  const session = await mcpApi.getMcpSession({ headers: headersOf(request) });
  if (!session?.userId) return refuseUnauthenticated(request, response);
  const server = createMcpServer(session.userId);
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  response.on("close", () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(request, response, request.body);
  } catch (error) {
    console.error("MCP request failed", error);
    if (!response.headersSent)
      response.status(500).json({
        jsonrpc: "2.0",
        error: { code: -32603, message: "Internal server error" },
        id: null,
      });
  }
}

export const mcpRouter = Router();
mcpRouter.post("/", handleMcp);
// Stateless server: no event stream to resume and no session to delete.
mcpRouter.all("/", (_request, response) => {
  response
    .status(405)
    .set("Allow", "POST")
    .json({
      jsonrpc: "2.0",
      error: { code: -32000, message: "Method not allowed." },
      id: null,
    });
});

/**
 * OAuth discovery documents MCP clients read at the API root. The protected resource
 * points clients at this API as the authorization server.
 */
export const mcpDiscoveryRouter = Router();
mcpDiscoveryRouter.get(
  [
    "/oauth-authorization-server",
    "/oauth-authorization-server/*splat",
    "/openid-configuration",
  ],
  async (_request, response) => {
    response.json(await mcpApi.getMcpOAuthConfig());
  },
);
mcpDiscoveryRouter.get(
  ["/oauth-protected-resource", "/oauth-protected-resource/*splat"],
  async (request, response) => {
    const metadata = await mcpApi.getMCPProtectedResource();
    response.json({ ...metadata, resource: `${apiOrigin(request)}/mcp` });
  },
);
