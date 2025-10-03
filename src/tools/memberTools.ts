import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerMemberTools(server: McpServer, trelloApi: TrelloApiService) {
  // Get board members
  server.registerTool(
    'get-board-members',
    {
      title: 'Get Board Members',
      description: 'Get all members of a board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board')
      }
    },
    async ({ boardId }) => {
      try {
        const members = await trelloApi.getBoardMembers(boardId);
        const memberList = members.map(m =>
          `${m.fullName} (@${m.username})\n  ID: ${m.id}`
        ).join('\n\n');

        return {
          content: [{
            type: 'text',
            text: `Found ${members.length} member(s):\n\n${memberList}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting board members: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Get current member
  server.registerTool(
    'get-current-member',
    {
      title: 'Get Current Member',
      description: 'Get information about the currently authenticated member',
      inputSchema: {}
    },
    async () => {
      try {
        const member = await trelloApi.getCurrentMember();
        return {
          content: [{
            type: 'text',
            text: `Current Member:\n\nName: ${member.fullName}\nUsername: @${member.username}\nID: ${member.id}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error getting current member: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Add member to board
  server.registerTool(
    'add-member-to-board',
    {
      title: 'Add Member to Board',
      description: 'Add a member to a board',
      inputSchema: {
        boardId: z.string().describe('The ID of the board'),
        memberId: z.string().describe('The ID of the member to add')
      }
    },
    async ({ boardId, memberId }) => {
      try {
        await trelloApi.addMemberToBoard(boardId, memberId);
        return {
          content: [{
            type: 'text',
            text: `Member added to board successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error adding member to board: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Add member to card
  server.registerTool(
    'add-member-to-card',
    {
      title: 'Add Member to Card',
      description: 'Assign a member to a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        memberId: z.string().describe('The ID of the member to assign')
      }
    },
    async ({ cardId, memberId }) => {
      try {
        await trelloApi.addMemberToCard(cardId, memberId);
        return {
          content: [{
            type: 'text',
            text: `Member assigned to card successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error assigning member to card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Remove member from card
  server.registerTool(
    'remove-member-from-card',
    {
      title: 'Remove Member from Card',
      description: 'Remove a member from a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        memberId: z.string().describe('The ID of the member to remove')
      }
    },
    async ({ cardId, memberId }) => {
      try {
        await trelloApi.removeMemberFromCard(cardId, memberId);
        return {
          content: [{
            type: 'text',
            text: `Member removed from card successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error removing member from card: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );
}
