import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerReviewRulesTools } from "./tools/review-rules.js";
import { registerEchoTool } from "./tools/echo.js";
import { registerGetTeamContextTool } from "./tools/get-team-context.js";

export function registerTools(server: McpServer): void {
  registerReviewRulesTools(server);
  registerEchoTool(server);
  registerGetTeamContextTool(server);
}
