import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerCompetitorWinners } from "./tools/competitor-winners.tool";
import { registerFindCompetitor } from "./tools/find-competitor.tool";
import { registerViewCreatives } from "./tools/view-creatives.tool";

const SERVER_INFO = { name: "narrativee", version: "0.1.0" };
const INSTRUCTIONS =
  "Narrativee reads what is working in a brand's Meta ads market. To study a competitor: find_competitor (name → page id), competitor_winners (page id → scored ad concepts), then view_creatives on the top concepts' imageUrl. Link every claim to an ad's libraryUrl and never state spend, ROAS or sales: the Ad Library does not show them.";

/** One server per request, bound to the signed-in user so every billable tool charges them. */
export function createMcpServer(userId: string): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });
  registerFindCompetitor(server, userId);
  registerCompetitorWinners(server, userId);
  registerViewCreatives(server);
  return server;
}
