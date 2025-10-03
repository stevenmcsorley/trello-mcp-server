import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerResources(server: McpServer, trelloApi: TrelloApiService) {
  // Resources in MCP SDK can be complex to set up dynamically
  // For the Trello MCP server, we'll primarily use Tools to access data
  // which provides more flexibility and better error handling.

  // Users can access Trello data through tools like:
  // - list-boards
  // - get-board
  // - list-cards
  // - get-card
  // - get-kanban-board

  // This approach is more practical and aligns with the MCP server pattern
  // used in production implementations.
}
