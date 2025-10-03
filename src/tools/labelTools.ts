import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerLabelTools(server: McpServer, trelloApi: TrelloApiService) {
  // Get board labels
  server.registerTool(
    'get-board-labels',
    {
      title: 'Get Board Labels',
      description: 'Get all labels on a Trello board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board')
      }
    },
    async ({ boardId }) => {
      try {
        const labels = await trelloApi.getBoardLabels(boardId);
        const labelList = labels.map(l =>
          `${l.name || '(unnamed)'} (${l.id})\n  Color: ${l.color}`
        ).join('\n\n');

        return {
          content: [{
            type: 'text',
            text: `Found ${labels.length} label(s):\n\n${labelList}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting labels: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Create label
  server.registerTool(
    'create-label',
    {
      title: 'Create Label',
      description: 'Create a new label on a Trello board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board'),
        name: z.string().describe('Name of the label'),
        color: z.enum(['yellow', 'purple', 'blue', 'red', 'green', 'orange', 'black', 'sky', 'pink', 'lime'])
          .describe('Color of the label')
      }
    },
    async ({ boardId, name, color }) => {
      try {
        const label = await trelloApi.createLabel(boardId, name, color);
        return {
          content: [{
            type: 'text',
            text: `Label created successfully!\n\nName: ${label.name}\nColor: ${label.color}\nID: ${label.id}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error creating label: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Update label
  server.registerTool(
    'update-label',
    {
      title: 'Update Label',
      description: 'Update an existing label',
      inputSchema: {
        labelId: z.string().describe('The ID of the label to update'),
        name: z.string().optional().describe('New name for the label'),
        color: z.enum(['yellow', 'purple', 'blue', 'red', 'green', 'orange', 'black', 'sky', 'pink', 'lime'])
          .optional().describe('New color for the label')
      }
    },
    async ({ labelId, name, color }) => {
      try {
        const label = await trelloApi.updateLabel(labelId, name, color);
        return {
          content: [{
            type: 'text',
            text: `Label updated successfully!\n\nName: ${label.name}\nColor: ${label.color}\nID: ${label.id}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error updating label: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Delete label
  server.registerTool(
    'delete-label',
    {
      title: 'Delete Label',
      description: 'Delete a label from the board',
      inputSchema: {
        labelId: z.string().describe('The ID of the label to delete')
      }
    },
    async ({ labelId }) => {
      try {
        await trelloApi.deleteLabel(labelId);
        return {
          content: [{
            type: 'text',
            text: `Label ${labelId} deleted successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error deleting label: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Add label to card
  server.registerTool(
    'add-label-to-card',
    {
      title: 'Add Label to Card',
      description: 'Add a label to a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        labelId: z.string().describe('The ID of the label to add')
      }
    },
    async ({ cardId, labelId }) => {
      try {
        await trelloApi.addLabelToCard(cardId, labelId);
        return {
          content: [{
            type: 'text',
            text: `Label added to card successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error adding label to card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Remove label from card
  server.registerTool(
    'remove-label-from-card',
    {
      title: 'Remove Label from Card',
      description: 'Remove a label from a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        labelId: z.string().describe('The ID of the label to remove')
      }
    },
    async ({ cardId, labelId }) => {
      try {
        await trelloApi.removeLabelFromCard(cardId, labelId);
        return {
          content: [{
            type: 'text',
            text: `Label removed from card successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error removing label from card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );
}
