import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { TEAM_CONTEXT } from "../data/mocks.js";

export function registerGetTeamContextTool(server: McpServer): void {
  server.registerTool(
    "devreview.get_team_context",
    {
      title: "Obter contexto do time",
      description: "Retorna o contexto mockado do time demo do DevReview.",
    },
    async () => ({
      content: [
        {
          type: "text",
          text: JSON.stringify(TEAM_CONTEXT, null, 2),
        },
      ],
    })
  );
}
