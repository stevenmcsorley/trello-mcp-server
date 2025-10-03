import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { TrelloApiService } from '../services/trelloApi.js';

export function registerCommentTools(server: McpServer, trelloApi: TrelloApiService) {
  // Get card comments
  server.registerTool(
    'get-card-comments',
    {
      title: 'Get Card Comments',
      description: 'Get all comments on a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card')
      }
    },
    async ({ cardId }) => {
      try {
        const comments = await trelloApi.getCardComments(cardId);
        let output = `Found ${comments.length} comment(s):\n\n`;

        for (const comment of comments) {
          const date = new Date(comment.date).toLocaleString();
          output += `[${date}] ${comment.data.text}\n`;
          output += `  ID: ${comment.id}\n`;
          if (comment.memberCreator) {
            output += `  By: ${comment.memberCreator.fullName} (@${comment.memberCreator.username})\n`;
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
            text: `Error getting comments: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Add comment to card
  server.registerTool(
    'add-comment-to-card',
    {
      title: 'Add Comment to Card',
      description: 'Add a comment to a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        text: z.string().describe('The comment text')
      }
    },
    async ({ cardId, text }) => {
      try {
        const comment = await trelloApi.addCommentToCard(cardId, text);
        return {
          content: [{
            type: 'text',
            text: `Comment added successfully!\n\nText: ${comment.data.text}\nID: ${comment.id}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error adding comment: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Update comment
  server.registerTool(
    'update-comment',
    {
      title: 'Update Comment',
      description: 'Update an existing comment on a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        commentId: z.string().describe('The ID of the comment to update'),
        text: z.string().describe('The new comment text')
      }
    },
    async ({ cardId, commentId, text }) => {
      try {
        const comment = await trelloApi.updateComment(cardId, commentId, text);
        return {
          content: [{
            type: 'text',
            text: `Comment updated successfully!\n\nNew text: ${comment.data.text}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error updating comment: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Delete comment
  server.registerTool(
    'delete-comment',
    {
      title: 'Delete Comment',
      description: 'Delete a comment from a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        commentId: z.string().describe('The ID of the comment to delete')
      }
    },
    async ({ cardId, commentId }) => {
      try {
        await trelloApi.deleteComment(cardId, commentId);
        return {
          content: [{
            type: 'text',
            text: `Comment deleted successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error deleting comment: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Get card attachments
  server.registerTool(
    'get-card-attachments',
    {
      title: 'Get Card Attachments',
      description: 'Get all attachments on a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card')
      }
    },
    async ({ cardId }) => {
      try {
        const attachments = await trelloApi.getCardAttachments(cardId);
        let output = `Found ${attachments.length} attachment(s):\n\n`;

        for (const attachment of attachments) {
          output += `${attachment.name}\n`;
          output += `  URL: ${attachment.url}\n`;
          output += `  ID: ${attachment.id}\n`;
          if (attachment.bytes) {
            output += `  Size: ${(attachment.bytes / 1024).toFixed(2)} KB\n`;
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
            text: `Error getting attachments: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Add URL attachment
  server.registerTool(
    'add-attachment-to-card',
    {
      title: 'Add Attachment to Card',
      description: 'Add a URL attachment to a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        url: z.string().describe('The URL to attach'),
        name: z.string().optional().describe('Name for the attachment (defaults to URL)')
      }
    },
    async ({ cardId, url, name }) => {
      try {
        const attachment = await trelloApi.addUrlAttachment(cardId, url, name);
        return {
          content: [{
            type: 'text',
            text: `Attachment added successfully!\n\nName: ${attachment.name}\nURL: ${attachment.url}\nID: ${attachment.id}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error adding attachment: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Delete attachment
  server.registerTool(
    'delete-attachment',
    {
      title: 'Delete Attachment',
      description: 'Delete an attachment from a card',
      inputSchema: {
        cardId: z.string().describe('The ID of the card'),
        attachmentId: z.string().describe('The ID of the attachment to delete')
      }
    },
    async ({ cardId, attachmentId }) => {
      try {
        await trelloApi.deleteAttachment(cardId, attachmentId);
        return {
          content: [{
            type: 'text',
            text: `Attachment deleted successfully!`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error deleting attachment: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );
}
