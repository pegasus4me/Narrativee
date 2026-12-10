import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { asAccessError } from "../../billing/catalog";
import { billable } from "../../usage/operations";

const PRICING_PATH = "/pricing";
const PAYMENT_REQUIRED = 402;

function webAppOrigin(): string {
  return new URL(
    process.env.WEB_APP_URL || process.env.FRONTEND_URL || "http://localhost:3010",
  ).origin;
}

/** A tool answer the model reads as JSON. */
export function jsonResult(value: unknown): CallToolResult {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }] };
}

/** A tool error the model can relay to the user as-is. */
export function errorResult(message: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text: message }] };
}

/**
 * Runs a tool as one billable operation on the user's credits. Out-of-credit and expired
 * trials come back as a readable error with the upgrade link instead of a crash.
 */
export async function runBillable(
  userId: string,
  action: string,
  work: () => Promise<CallToolResult>,
): Promise<CallToolResult> {
  try {
    return await billable(userId, `mcp:${action}`, work);
  } catch (error) {
    const access = asAccessError(error);
    if (access)
      return errorResult(
        access.status === PAYMENT_REQUIRED
          ? `${access.message} Add credits or upgrade at ${webAppOrigin()}${PRICING_PATH}`
          : access.message,
      );
    console.error(`MCP tool ${action} failed`, error);
    return errorResult(
      error instanceof Error ? error.message : "The tool failed. Please retry.",
    );
  }
}
