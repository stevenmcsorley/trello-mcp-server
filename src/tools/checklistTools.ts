import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerChecklistTools(server: McpServer, trelloApi: TrelloApiService) {
  // Get card checklists
  server.registerTool(
    'get-card-checklists',
    {
      title: 'Get Card Checklists',
      description: 'Get all checklists on a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card')
      }
    },
    async ({ cardId }) => {
      try {
        const checklists = await trelloApi.getCardChecklists(cardId);
        let output = `Found ${checklists.length} checklist(s):\n\n`;

        for (const checklist of checklists) {
          output += `${checklist.name} (${checklist.id})\n`;
          if (checklist.checkItems && checklist.checkItems.length > 0) {
            for (const item of checklist.checkItems) {
              const checkbox = item.state === 'complete' ? '[x]' : '[ ]';
              output += `  ${checkbox} ${item.name}\n`;
            }
          }
          output += '\n';
        }

        return {
          content: [{
            type: 'text',
            text: output
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting checklists: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Create checklist
  server.registerTool(
    'create-checklist',
    {
      title: 'Create Checklist',
      description: 'Create a new checklist on a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        name: z.string().describe('Name of the checklist')
      }
    },
    async ({ cardId, name }) => {
      try {
        const checklist = await trelloApi.createChecklist(cardId, name);
        return {
          content: [{
            type: 'text',
            text: `Checklist created successfully!\n\nName: ${checklist.name}\nID: ${checklist.id}\nCard: ${checklist.idCard}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error creating checklist: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Delete checklist
  server.registerTool(
    'delete-checklist',
    {
      title: 'Delete Checklist',
      description: 'Delete a checklist from a card',
      inputSchema: {
        checklistId: z.string().describe('The ID of the checklist to delete')
      }
    },
    async ({ checklistId }) => {
      try {
        await trelloApi.deleteChecklist(checklistId);
        return {
          content: [{
            type: 'text',
            text: `Checklist ${checklistId} deleted successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error deleting checklist: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Add checklist item
  server.registerTool(
    'add-checklist-item',
    {
      title: 'Add Checklist Item',
      description: 'Add a new item to a checklist',
      inputSchema: {
        checklistId: z.string().describe('The ID of the checklist'),
        name: z.string().describe('Name/text of the checklist item'),
        checked: z.boolean().optional().describe('Whether the item is checked (default: false)')
      }
    },
    async ({ checklistId, name, checked }) => {
      try {
        const item = await trelloApi.createCheckItem(checklistId, name, checked || false);
        return {
          content: [{
            type: 'text',
            text: `Checklist item added successfully!\n\nName: ${item.name}\nState: ${item.state}\nID: ${item.id}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error adding checklist item: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Update checklist item
  server.registerTool(
    'update-checklist-item',
    {
      title: 'Update Checklist Item',
      description: 'Update the state of a checklist item (check/uncheck)',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        checkItemId: z.string().describe('The ID of the checklist item'),
        state: z.enum(['complete', 'incomplete']).describe('New state of the item')
      }
    },
    async ({ cardId, checkItemId, state }) => {
      try {
        await trelloApi.updateCheckItem(cardId, checkItemId, state);
        return {
          content: [{
            type: 'text',
            text: `Checklist item updated to ${state}!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error updating checklist item: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Delete checklist item
  server.registerTool(
    'delete-checklist-item',
    {
      title: 'Delete Checklist Item',
      description: 'Delete an item from a checklist',
      inputSchema: {
        checklistId: z.string().describe('The ID of the checklist'),
        checkItemId: z.string().describe('The ID of the item to delete')
      }
    },
    async ({ checklistId, checkItemId }) => {
      try {
        await trelloApi.deleteCheckItem(checklistId, checkItemId);
        return {
          content: [{
            type: 'text',
            text: `Checklist item deleted successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error deleting checklist item: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );
}
