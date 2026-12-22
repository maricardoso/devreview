import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerGetTeamReviewRulesTool } from "./review-rules/get-team-review-rules.js";
import { registerListRulesTool } from "./review-rules/list-rules.js";
import { registerListTeamsWithRulesTool } from "./review-rules/list-teams-with-rules.js";

export {
  getTeamReviewRules,
  type GetTeamReviewRulesInput,
} from "./review-rules/get-team-review-rules.js";
export { listReviewRules } from "./review-rules/list-rules.js";

export function registerReviewRulesTools(server: McpServer): void {
  registerListTeamsWithRulesTool(server);
  registerListRulesTool(server);
  registerGetTeamReviewRulesTool(server);
}
