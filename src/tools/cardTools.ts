import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerCardTools(server: McpServer, trelloApi: TrelloApiService) {
  // Get card
  server.registerTool(
    'get-card',
    {
      title: 'Get Card',
      description: 'Get detailed information about a specific Trello card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card to retrieve')
      }
    },
    async ({ cardId }) => {
      try {
        const card = await trelloApi.getCard(cardId);
        return {
          content: [{
            type: 'text',
            text: JSON.stringify({
              id: card.id,
              name: card.name,
              desc: card.desc,
              url: card.url,
              listId: card.idList,
              boardId: card.idBoard,
              due: card.due,
              dueComplete: card.dueComplete,
              closed: card.closed,
              labels: card.labels,
              members: card.idMembers
            }, null, 2)
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // List cards on a board
  server.registerTool(
    'list-cards',
    {
      title: 'List Cards',
      description: 'Get all cards on a board or list',
      inputSchema: {
        boardId: z.string().optional().describe('The ID of the board'),
        listId: z.string().optional().describe('The ID of the list')
      }
    },
    async ({ boardId, listId }) => {
      try {
        let cards;
        if (listId) {
          cards = await trelloApi.getCardsOnList(listId);
        } else if (boardId) {
          cards = await trelloApi.getCardsOnBoard(boardId);
        } else {
          throw new Error('Either boardId or listId must be provided');
        }

        const cardList = cards.map(c =>
          `${c.name} (${c.id})\n  List: ${c.idList}\n  URL: ${c.url}\n  Closed: ${c.closed}${c.due ? `\n  Due: ${c.due}` : ''}`
        ).join('\n\n');

        return {
          content: [{
            type: 'text',
            text: `Found ${cards.length} card(s):\n\n${cardList}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error listing cards: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Create card
  server.registerTool(
    'create-card',
    {
      title: 'Create Card',
      description: 'Create a new card on a Trello list',
      inputSchema: {
        name: z.string().describe('Name/title of the card'),
        listId: z.string().describe('ID of the list to create the card in'),
        desc: z.string().optional().describe('Description of the card'),
        due: z.string().optional().describe('Due date (ISO 8601 format or date string)'),
        labels: z.array(z.string()).optional().describe('Array of label IDs to add'),
        members: z.array(z.string()).optional().describe('Array of member IDs to assign'),
        pos: z.union([z.string(), z.number()]).optional().describe('Position of the card (top, bottom, or a number)')
      }
    },
    async ({ name, listId, desc, due, labels, members, pos }) => {
      try {
        const card = await trelloApi.createCard({
          name,
          listId,
          desc,
          due,
          labels,
          members,
          pos
        });

        return {
          content: [{
            type: 'text',
            text: `Card created successfully!\n\nName: ${card.name}\nID: ${card.id}\nURL: ${card.url}\nList: ${card.idList}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error creating card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Update card
  server.registerTool(
    'update-card',
    {
      title: 'Update Card',
      description: 'Update an existing Trello card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card to update'),
        name: z.string().optional().describe('New name/title for the card'),
        desc: z.string().optional().describe('New description for the card'),
        due: z.string().optional().describe('New due date'),
        dueComplete: z.boolean().optional().describe('Mark due date as complete'),
        closed: z.boolean().optional().describe('Close/archive the card'),
        pos: z.union([z.string(), z.number()]).optional().describe('New position for the card')
      }
    },
    async ({ cardId, name, desc, due, dueComplete, closed, pos }) => {
      try {
        const card = await trelloApi.updateCard({
          cardId,
          name,
          desc,
          due,
          dueComplete,
          closed,
          pos
        });

        return {
          content: [{
            type: 'text',
            text: `Card updated successfully!\n\nName: ${card.name}\nID: ${card.id}\nURL: ${card.url}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error updating card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Move card
  server.registerTool(
    'move-card',
    {
      title: 'Move Card',
      description: 'Move a card to a different list (by list ID or name)',
      inputSchema: {
        cardId: z.string().describe('The ID of the card to move'),
        toListId: z.string().optional().describe('Target list ID'),
        toListName: z.string().optional().describe('Target list name (case-insensitive)'),
        boardId: z.string().optional().describe('Board ID (required if using toListName)')
      }
    },
    async ({ cardId, toListId, toListName, boardId }) => {
      try {
        const card = await trelloApi.moveCard({
          cardId,
          toListId,
          toListName,
          boardId
        });

        return {
          content: [{
            type: 'text',
            text: `Card moved successfully!\n\nCard: ${card.name}\nNew List: ${card.idList}\nURL: ${card.url}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error moving card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Delete card
  server.registerTool(
    'delete-card',
    {
      title: 'Delete Card',
      description: 'Delete a Trello card permanently',
      inputSchema: {
        cardId: z.string().describe('The ID of the card to delete')
      }
    },
    async ({ cardId }) => {
      try {
        await trelloApi.deleteCard(cardId);
        return {
          content: [{
            type: 'text',
            text: `Card ${cardId} deleted successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error deleting card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Get kanban board view
  server.registerTool(
    'get-kanban-board',
    {
      title: 'Get Kanban Board',
      description: 'Get a kanban-style view of a board with lists and cards',
      inputSchema: {
        boardId: z.string().describe('The ID of the board')
      }
    },
    async ({ boardId }) => {
      try {
        const board = await trelloApi.getBoard(boardId);
        const lists = await trelloApi.getBoardLists(boardId);
        const cards = await trelloApi.getCardsOnBoard(boardId);

        let kanbanView = `Board: ${board.name}\nURL: ${board.url}\n\n`;

        for (const list of lists.filter(l => !l.closed)) {
          const listCards = cards.filter(c => c.idList === list.id && !c.closed);
          kanbanView += `## ${list.name} (${listCards.length})\n`;

          for (const card of listCards) {
            kanbanView += `  - ${card.name}${card.due ? ` [Due: ${card.due}]` : ''}\n`;
          }
          kanbanView += '\n';
        }

        return {
          content: [{
            type: 'text',
            text: kanbanView
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting kanban board: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Progress report
  server.registerTool(
    'progress-report',
    {
      title: 'Progress Report',
      description: 'Generate a progress report for a board showing completion statistics',
      inputSchema: {
        boardId: z.string().describe('The ID of the board')
      }
    },
    async ({ boardId }) => {
      try {
        const report = await trelloApi.getProgressReport(boardId);

        let reportText = `Progress Report for ${report.boardName}\n\n`;
        reportText += `Total Cards: ${report.total}\n\n`;
        reportText += 'Cards per List:\n';

        for (const [listName, count] of Object.entries(report.counts)) {
          reportText += `  ${listName}: ${count}\n`;
        }

        reportText += `\nCompleted: ${report.doneCount}/${report.total} (${report.percentComplete}%)`;

        return {
          content: [{
            type: 'text',
            text: reportText
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error generating progress report: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );
}
