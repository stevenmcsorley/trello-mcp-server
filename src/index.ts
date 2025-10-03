#!/usr/bin/env node

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { TrelloApiService } from './services/trelloApi.js';
import { registerBoardTools } from './tools/boardTools.js';
import { registerCardTools } from './tools/cardTools.js';
import { registerLabelTools } from './tools/labelTools.js';
import { registerChecklistTools } from './tools/checklistTools.js';
import { registerMemberTools } from './tools/memberTools.js';
import { registerCommentTools } from './tools/commentTools.js';
import { registerResources } from './resources/trelloResources.js';

const DEFAULT_BASE_URL = 'https://api.trello.com/1';

function getConfig() {
  const apiKey = process.env.TRELLO_API_KEY;
  const apiToken = process.env.TRELLO_API_TOKEN;
  const baseUrl = process.env.TRELLO_BASE_URL || DEFAULT_BASE_URL;

  if (!apiKey || !apiToken) {
    console.error('Error: TRELLO_API_KEY and TRELLO_API_TOKEN environment variables are required');
    console.error('');
    console.error('To get your Trello API credentials:');
    console.error('1. Get your API key: https://trello.com/app-key');
    console.error('2. Generate a token using the link shown on that page');
    console.error('');
    console.error('Then set them as environment variables:');
    console.error('export TRELLO_API_KEY="your-api-key"');
    console.error('export TRELLO_API_TOKEN="your-api-token"');
    process.exit(1);
  }

  return {
    apiKey,
    apiToken,
    baseUrl
  };
}

async function main() {
  const config = getConfig();

  // Initialize Trello API service
  const trelloApi = new TrelloApiService(config);

  // Test connection
  try {
    const isHealthy = await trelloApi.healthCheck();
    if (!isHealthy) {
      console.error('Failed to connect to Trello API');
      console.error('Please check your API key and token');
      process.exit(1);
    }
    const currentMember = await trelloApi.getCurrentMember();
    console.error(`Connected to Trello as: ${currentMember.fullName} (@${currentMember.username})`);
  } catch (error) {
    console.error(`Error connecting to Trello: ${error instanceof Error ? error.message : String(error)}`);
    console.error('Please check your API credentials and try again');
    process.exit(1);
  }

  // Create MCP server
  const server = new McpServer({
    name: 'trello-mcp-server',
    version: '1.0.0'
  });

  // Register all tools
  registerBoardTools(server, trelloApi);
  registerCardTools(server, trelloApi);
  registerLabelTools(server, trelloApi);
  registerChecklistTools(server, trelloApi);
  registerMemberTools(server, trelloApi);
  registerCommentTools(server, trelloApi);

  // Register all resources
  registerResources(server, trelloApi);

  // Configuration management tools
  server.registerTool(
    'get-config',
    {
      title: 'Get Configuration',
      description: 'Get current MCP server configuration',
      inputSchema: {}
    },
    async () => {
      const currentConfig = trelloApi.getConfig();
      return {
        content: [{
          type: 'text',
          text: JSON.stringify({
            baseUrl: currentConfig.baseUrl,
            hasApiKey: !!currentConfig.apiKey,
            hasApiToken: !!currentConfig.apiToken
          }, null, 2)
        }]
      };
    }
  );

  server.registerTool(
    'update-config',
    {
      title: 'Update Configuration',
      description: 'Update MCP server configuration',
      inputSchema: {
        baseUrl: z.string().optional().describe('Trello API base URL'),
        apiKey: z.string().optional().describe('Trello API key'),
        apiToken: z.string().optional().describe('Trello API token')
      }
    },
    async ({ baseUrl, apiKey, apiToken }) => {
      try {
        const updates: any = {};
        if (baseUrl) updates.baseUrl = baseUrl;
        if (apiKey) updates.apiKey = apiKey;
        if (apiToken) updates.apiToken = apiToken;

        trelloApi.updateConfig(updates);

        // Test new configuration
        const isHealthy = await trelloApi.healthCheck();
        if (!isHealthy) {
          throw new Error('Failed to connect with new configuration');
        }

        return {
          content: [{
            type: 'text',
            text: `Configuration updated successfully!\n\n${JSON.stringify({
              baseUrl: trelloApi.getConfig().baseUrl,
              hasApiKey: !!trelloApi.getConfig().apiKey,
              hasApiToken: !!trelloApi.getConfig().apiToken
            }, null, 2)}`
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Error updating configuration: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Health check tool
  server.registerTool(
    'health-check',
    {
      title: 'Health Check',
      description: 'Check connection to Trello API',
      inputSchema: {}
    },
    async () => {
      try {
        const isHealthy = await trelloApi.healthCheck();
        const member = isHealthy ? await trelloApi.getCurrentMember() : null;

        return {
          content: [{
            type: 'text',
            text: `Health check: ${isHealthy ? '✅ Connected' : '❌ Failed'}\n` +
                  `Base URL: ${trelloApi.getConfig().baseUrl}` +
                  (member ? `\nUser: ${member.fullName} (@${member.username})` : '')
          }]
        };
      } catch (error) {
        return {
          content: [{
            type: 'text',
            text: `Health check failed: ${error instanceof Error ? error.message : String(error)}`
          }],
          isError: true
        };
      }
    }
  );

  // Help/documentation tool
  server.registerTool(
    'help',
    {
      title: 'Help',
      description: 'Get help and documentation for the Trello MCP Server',
      inputSchema: {}
    },
    async () => {
      const help = `
# Trello MCP Server

A comprehensive MCP server for integrating with Trello, designed for use with Claude, Cursor, and other AI development tools.

## Configuration

Set these environment variables:
- TRELLO_API_KEY: Your Trello API key (get it from https://trello.com/app-key)
- TRELLO_API_TOKEN: Your Trello API token (generate from the same page)
- TRELLO_BASE_URL: Trello API base URL (optional, defaults to https://api.trello.com/1)

## Available Tools

### Board Management
- list-boards: Get all accessible boards
- get-board: Get specific board details with lists and card count
- create-board: Create a new board
- get-board-lists: Get all lists on a board
- create-list: Create a new list on a board

### Card Management
- get-card: Get detailed card information
- list-cards: List cards on a board or list
- create-card: Create a new card
- update-card: Update an existing card
- move-card: Move a card to a different list
- delete-card: Delete a card permanently
- get-kanban-board: Get kanban-style view of a board
- progress-report: Generate progress statistics for a board

### Label Management
- get-board-labels: Get all labels on a board
- create-label: Create a new label
- update-label: Update label name or color
- delete-label: Delete a label
- add-label-to-card: Add a label to a card
- remove-label-from-card: Remove a label from a card

### Checklist Management
- get-card-checklists: Get all checklists on a card
- create-checklist: Create a new checklist
- delete-checklist: Delete a checklist
- add-checklist-item: Add an item to a checklist
- update-checklist-item: Update checklist item state
- delete-checklist-item: Delete a checklist item

### Member Management
- get-board-members: Get all board members
- get-current-member: Get current authenticated user
- add-member-to-board: Add a member to a board
- add-member-to-card: Assign a member to a card
- remove-member-from-card: Remove a member from a card

### Comments & Attachments
- get-card-comments: Get all comments on a card
- add-comment-to-card: Add a comment to a card
- update-comment: Update an existing comment
- delete-comment: Delete a comment
- get-card-attachments: Get all attachments on a card
- add-attachment-to-card: Add a URL attachment to a card
- delete-attachment: Delete an attachment

### Utility
- get-config: Get current configuration
- update-config: Update server configuration
- health-check: Check Trello API connectivity
- help: Show this help information

## Available Resources

All resources return JSON data and support dynamic URIs:

- trello://boards - All accessible boards
- trello://boards/{boardId} - Specific board with lists
- trello://boards/{boardId}/lists - All lists on a board
- trello://boards/{boardId}/cards - All cards on a board
- trello://boards/{boardId}/kanban - Kanban view of board
- trello://cards/{cardId} - Specific card details
- trello://lists/{listId}/cards - All cards on a list

## Example Usage

1. List your boards: list-boards
2. Create a card: create-card with name="Task", listId="..."
3. Move a card: move-card with cardId="...", toListName="Done"
4. Get progress: progress-report with boardId="..."
5. View kanban board: get-kanban-board with boardId="..."

## Typical Workflow

1. List boards to find the board ID you want to work with
2. Get board lists to find list IDs
3. Create cards in appropriate lists
4. Move cards between lists as work progresses
5. Generate progress reports to track completion

This MCP server enables seamless Trello project management through AI assistants!
      `;

      return {
        content: [{
          type: 'text',
          text: help.trim()
        }]
      };
    }
  );

  // Start the server
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('Trello MCP Server is running...');
  console.error('Use "help" tool for documentation');
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.error('Shutting down Trello MCP Server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.error('Shutting down Trello MCP Server...');
  process.exit(0);
});

// Start the server
main().catch((error) => {
  console.error('Server error:', error);
  process.exit(1);
});
