import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerBoardTools(server: McpServer, trelloApi: TrelloApiService) {
  // List boards
  server.registerTool(
    'list-boards',
    {
      title: 'List Boards',
      description: 'Get all accessible Trello boards for the authenticated user',
      inputSchema: {}
    },
    async () => {
      try {
        const boards = await trelloApi.listBoards();
        const boardList = boards.map(b =>
          `${b.name} (${b.id})\n  URL: ${b.url}\n  Closed: ${b.closed}`
        ).join('\n\n');

        return {
          content: [{
            type: 'text',
            text: `Found ${boards.length} board(s):\n\n${boardList}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error listing boards: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Get board details
  server.registerTool(
    'get-board',
    {
      title: 'Get Board',
      description: 'Get detailed information about a specific Trello board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board to retrieve')
      }
    },
    async ({ boardId }) => {
      try {
        const board = await trelloApi.getBoard(boardId);
        const lists = await trelloApi.getBoardLists(boardId);
        const cards = await trelloApi.getCardsOnBoard(boardId);

        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              board: {
                id: board.id,
                name: board.name,
                desc: board.desc,
                url: board.url,
                closed: board.closed
              },
              lists: lists.map(l => ({ id: l.id, name: l.name, closed: l.closed })),
              cardCount: cards.length
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting board: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Create board
  server.registerTool(
    'create-board',
    {
      title: 'Create Board',
      description: 'Create a new Trello board',
      inputSchema: {
        name: z.string().describe('Name of the board'),
        desc: z.string().optional().describe('Description of the board')
      }
    },
    async ({ name, desc }) => {
      try {
        const board = await trelloApi.createBoard(name, desc);
        return {
          content: [{
            type: 'text',
            text: `Board created successfully!\n\nName: ${board.name}\nID: ${board.id}\nURL: ${board.url}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error creating board: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Get board lists
  server.registerTool(
    'get-board-lists',
    {
      title: 'Get Board Lists',
      description: 'Get all lists on a Trello board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board')
      }
    },
    async ({ boardId }) => {
      try {
        const lists = await trelloApi.getBoardLists(boardId);
        const listInfo = lists.map(l =>
          `${l.name} (${l.id})\n  Position: ${l.pos}\n  Closed: ${l.closed}`
        ).join('\n\n');

        return {
          content: [{
            type: 'text',
            text: `Found ${lists.length} list(s):\n\n${listInfo}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting lists: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Create list
  server.registerTool(
    'create-list',
    {
      title: 'Create List',
      description: 'Create a new list on a Trello board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board'),
        name: z.string().describe('Name of the list'),
        pos: z.string().optional().describe('Position of the list (top, bottom, or a number)')
      }
    },
    async ({ boardId, name, pos }) => {
      try {
        const list = await trelloApi.createList(boardId, name, pos);
        return {
          content: [{
            type: 'text',
            text: `List created successfully!\n\nName: ${list.name}\nID: ${list.id}\nBoard ID: ${list.idBoard}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error creating list: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );
}
