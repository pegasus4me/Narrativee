import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { metaPageSearch } from "../../competitors/meta-page-search";
import { meteredTool } from "../../usage/tools";
import { errorResult, jsonResult, runBillable } from "./tool-result";

/** Registers find_competitor: brand name → candidate Facebook pages with their page ids. */
export function registerFindCompetitor(server: McpServer, userId: string): void {
  server.registerTool(
    "find_competitor",
    {
      title: "Find a competitor's Facebook page",
      description:
        "Search the Meta Ad Library's page directory by brand name. Returns candidate pages (page id, name, category, likes, Instagram handle), most followed first. Pick the one whose name, category and Instagram match the brand; ask the user when two are plausible.",
      inputSchema: { name: z.string().trim().min(2).max(100) },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ name }) => {
      const search = metaPageSearch();
      if (!search) return errorResult("Page search is not configured on this server.");
      return runBillable(userId, "find_competitor", async () =>
        jsonResult(await meteredTool("treg:pageSearch", () => search(name))),
      );
    },
  );
}
