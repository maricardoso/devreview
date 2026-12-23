import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAdrTools } from "./tools/adrs.js";
import { registerReviewRulesTools } from "./tools/review-rules.js";
import { registerEchoTool } from "./tools/echo.js";
import { registerGetTeamContextTool } from "./tools/get-team-context.js";
import { registerGetReviewMetricsTool } from "./tools/metrics.js";
import { registerListTeamPullRequestsTool } from "./tools/pull-requests.js";
import { registerReviewHistoryTools } from "./tools/review-history.js";

export function registerTools(server: McpServer): void {
  registerAdrTools(server);
  registerReviewRulesTools(server);
  registerEchoTool(server);
  registerGetTeamContextTool(server);
  registerGetReviewMetricsTool(server);
  registerListTeamPullRequestsTool(server);
  registerReviewHistoryTools(server);
}
