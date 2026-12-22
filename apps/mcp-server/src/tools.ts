import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerEchoTool } from "./tools/echo.js";
import { registerGetTeamContextTool } from "./tools/get-team-context.js";
import { registerGetTeamReviewRulesTool } from "./tools/get-team-review-rules.js";
import { registerListRulesTool } from "./tools/list-rules.js";

export function registerTools(server: McpServer): void {
  registerListRulesTool(server);
  registerGetTeamReviewRulesTool(server);
  registerEchoTool(server);
  registerGetTeamContextTool(server);
}
