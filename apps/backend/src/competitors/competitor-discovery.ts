import type OpenAI from "openai";
import type {
  FunctionTool,
  ResponseInputItem,
} from "openai/resources/responses/responses";
import { z } from "zod";
import type { BrandDiagnosis } from "../analysis/analysis.schema";
import type { FirecrawlSearchResult } from "../analysis/firecrawl.client";
import {
  MAX_DISCOVERED_COMPETITORS,
  normalizeDomain,
  type DiscoveredCompetitor,
} from "./competitor.schema";
import { COMPETITOR_DISCOVERY_AGENT_PROMPT } from "./competitor-discovery.prompt";
import type { MetaPageCandidate } from "./meta-page-search";

// One round per competitor plus a few for listing, doubts and corrections.
const MAX_AGENT_ROUNDS = 24;
const MAX_WEB_SEARCHES = 4;
// One page search per competitor, plus a retry under another name for a few of them.
const MAX_PAGE_SEARCHES = MAX_DISCOVERED_COMPETITORS + 6;
/** The research the discovery agent can run; injected so tests and billing stay outside. */
export interface CompetitorDiscoveryTools {
  searchWeb(query: string): Promise<FirecrawlSearchResult[]>;
  /** Facebook pages named like the brand; null when page search is not configured. */
  searchMetaPages: ((brand: string) => Promise<MetaPageCandidate[]>) | null;
}

const searchWebArgs = z.object({ query: z.string().min(3).max(200) }).strict();
const searchPagesArgs = z
  .object({ brand: z.string().min(2).max(100) })
  .strict();
const submissionSchema = z
  .object({
    competitors: z
      .array(
        z
          .object({
            name: z.string().min(1).max(120),
            domain: z.string().max(253).nullable(),
            metaPageId: z.string().nullable(),
            type: z.enum(["direct", "substitute"]),
          })
          .strict(),
      )
      .min(1)
      .max(MAX_DISCOVERED_COMPETITORS),
  })
  .strict();

function functionTool(
  name: string,
  description: string,
  schema: z.ZodType,
): FunctionTool {
  return {
    type: "function",
    name,
    description,
    strict: true,
    parameters: z.toJSONSchema(schema, { target: "draft-7" }),
  };
}

const TOOLS: FunctionTool[] = [
  functionTool(
    "search_web",
    `Search the web to settle a competitor or its official domain you are unsure of. At most ${MAX_WEB_SEARCHES} searches.`,
    searchWebArgs,
  ),
  functionTool(
    "search_meta_pages",
    "Find Facebook pages by brand name in the Meta Ad Library directory. Returns each page's ID, name, category, blue verification, likes and Instagram username, so you can tell the brand's own page from namesakes and retailers.",
    searchPagesArgs,
  ),
  functionTool(
    "submit_competitors",
    `Submit up to ${MAX_DISCOVERED_COMPETITORS} competitors. domain is the bare official website domain (for example "acme.com"), or null. metaPageId must be a pageId returned by search_meta_pages, or null when no returned page is clearly the brand's own.`,
    submissionSchema,
  ),
];

/**
 * Checks a submission and returns the competitors to save, or an error the agent can act on.
 * Errors name the exact entry and the fix, because a vague error makes the agent repeat itself.
 */
export function validateSubmission(
  raw: unknown,
  options: { ownDomain: string | null; seenPageIds: ReadonlySet<string> },
): { competitors: DiscoveredCompetitor[] } | { error: string } {
  const parsed = submissionSchema.safeParse(raw);
  if (!parsed.success)
    return { error: `The submission is malformed: ${parsed.error.message}` };
  const names = new Set<string>();
  const competitors: DiscoveredCompetitor[] = [];
  for (const entry of parsed.data.competitors) {
    const name = entry.name.trim();
    const domain = entry.domain ? normalizeDomain(entry.domain) : null;
    if (entry.domain && !domain)
      return {
        error: `"${name}": "${entry.domain}" is not a domain. Give the bare domain such as "acme.com", or null.`,
      };
    if (domain && domain === options.ownDomain)
      return {
        error: `"${name}" uses the analyzed brand's own domain (${domain}). Remove it: never list the brand itself.`,
      };
    if (entry.metaPageId && !options.seenPageIds.has(entry.metaPageId))
      return {
        error: `"${name}": page ${entry.metaPageId} was not returned by search_meta_pages. Use a returned pageId, or null.`,
      };
    const key = name.toLowerCase();
    if (names.has(key))
      return { error: `"${name}" is listed twice. List each brand once.` };
    names.add(key);
    competitors.push({
      name,
      domain,
      metaPageId: entry.metaPageId,
      type: entry.type,
    });
  }
  return { competitors };
}

/**
 * Runs the agent that names up to ten competitors and picks each one's Meta page.
 * Throws when it cannot produce a valid list within its rounds.
 */
export async function runCompetitorDiscovery(options: {
  readonly client: OpenAI;
  readonly model: string;
  readonly companyUrl: string;
  readonly diagnosis: BrandDiagnosis;
  readonly tools: CompetitorDiscoveryTools;
}): Promise<DiscoveredCompetitor[]> {
  const { tools } = options;
  const ownDomain = normalizeDomain(options.companyUrl);
  const seenPageIds = new Set<string>();
  let webSearches = 0;
  let pageSearches = 0;

  const runTool = async (name: string, rawArguments: string) => {
    const raw: unknown = JSON.parse(rawArguments);
    if (name === "search_web") {
      if (webSearches >= MAX_WEB_SEARCHES)
        return { error: "Web search limit reached. Use what you know." };
      webSearches++;
      const { query } = searchWebArgs.parse(raw);
      const results = await tools.searchWeb(query);
      return results.map(({ url, title, description }) => ({
        url,
        title,
        description,
      }));
    }
    if (name === "search_meta_pages") {
      if (!tools.searchMetaPages)
        return {
          error: "Facebook page search is unavailable. Submit metaPageId null.",
        };
      if (pageSearches >= MAX_PAGE_SEARCHES)
        return {
          error:
            "Page search limit reached. Submit with the pages already found.",
        };
      pageSearches++;
      const { brand } = searchPagesArgs.parse(raw);
      const pages = await tools.searchMetaPages(brand);
      for (const page of pages) seenPageIds.add(page.pageId);
      return pages.length
        ? { pages }
        : {
            pages,
            note: "No page has this name. Try the brand's other common name once, or use null.",
          };
    }
    return { error: `Unknown tool ${name}.` };
  };

  const input: ResponseInputItem[] = [
    {
      role: "user",
      content: JSON.stringify({
        companyUrl: options.companyUrl,
        diagnosis: options.diagnosis,
      }),
    },
  ];
  for (let round = 0; round < MAX_AGENT_ROUNDS; round++) {
    const response = await options.client.responses.create({
      model: options.model,
      input: [
        { role: "system", content: COMPETITOR_DISCOVERY_AGENT_PROMPT },
        ...input,
      ],
      tools: TOOLS,
      reasoning: { effort: "medium" },
      store: false,
      include: ["reasoning.encrypted_content"],
    });
    const calls = response.output.filter(
      (item) => item.type === "function_call",
    );
    for (const item of response.output)
      if (
        item.type === "message" ||
        item.type === "reasoning" ||
        item.type === "function_call"
      )
        input.push(item);
    if (!calls.length) {
      input.push({
        role: "user",
        content: "Continue with the tools and finish with submit_competitors.",
      });
      continue;
    }
    for (const call of calls) {
      let output: unknown;
      if (call.name === "submit_competitors") {
        const result = validateSubmission(JSON.parse(call.arguments), {
          ownDomain,
          seenPageIds,
        });
        if ("competitors" in result) return result.competitors;
        output = result;
      } else {
        output = await runTool(call.name, call.arguments).catch(
          (error: unknown) => ({
            error:
              error instanceof Error ? error.message : "The tool call failed.",
          }),
        );
      }
      input.push({
        type: "function_call_output",
        call_id: call.call_id,
        output: JSON.stringify(output),
      });
    }
  }
  throw new Error("Competitor discovery did not submit a valid list");
}
