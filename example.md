# Jira Clone MCP Server

A comprehensive Model Context Protocol (MCP) server for integrating with your Jira clone instance. This server enables AI assistants like Claude, GitHub Copilot, and OpenAI tools to seamlessly interact with your project management system.

## Features

- **Complete Project Management**: Create, read, update, and delete projects
- **Issue Tracking**: Full lifecycle management of tasks, stories, bugs, and epics
- **Sprint Management**: Agile sprint planning, execution, and completion
- **Time Tracking**: Log and track time spent on issues
- **Kanban Boards**: Visual project status overview
- **User Management**: Handle user accounts and assignments
- **Comments & Collaboration**: Discussion threads on issues
- **Subtasks**: Break down complex issues into manageable pieces
- **Real-time Resources**: Dynamic data access through MCP resources
- **🌐 HTTP Access**: Apps can connect via URL (http://localhost:3001)
- **📱 Universal Integration**: Works with any app that can make HTTP requests

## Installation

```bash
npm install
npm run build
```

## Configuration

Set these environment variables:

```bash
# Required: Base URL of your Jira clone instance
export JIRA_CLONE_BASE_URL="http://localhost:4000"

# Optional: API token for authentication
export JIRA_CLONE_API_TOKEN="your_api_token_here"

# Optional: Your user ID (defaults to 1)
export JIRA_CLONE_USER_ID="1"
```

## Usage

### Development (stdio MCP)
```bash
npm run dev
```

### Production (stdio MCP)
```bash
npm start
```

### HTTP Server (URL Access for Apps)
```bash
npm run http-server
```

**🌐 HTTP Server URL**: `http://localhost:3001`

### With MCP Clients

The server communicates via stdio, making it compatible with any MCP client:

```bash
node dist/index.js
```

### 🔗 **Apps Can Now Connect via URL!**

**For apps that need URL-based access** (mobile apps, web dashboards, integrations), use the HTTP server:

#### **Direct Tool Calls (Recommended for Apps)**
```bash
curl -X POST http://localhost:3001/mcp/direct \
  -H "Content-Type: application/json" \
  -d '{"tool": "list-projects"}'
```

#### **JavaScript/TypeScript Example**
```javascript
const mcpServer = 'http://localhost:3001';

async function callMCPTool(tool, args = {}) {
  const response = await fetch(`${mcpServer}/mcp/direct`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tool, args })
  });
  
  const result = await response.json();
  return result.success ? result.result : null;
}

// Examples
const projects = await callMCPTool('list-projects');
const kanban = await callMCPTool('get-kanban-board', { projectId: 1 });
const newIssue = await callMCPTool('create-issue', {
  title: 'App Integration Test',
  projectId: 1,
  type: 'task',
  status: 'todo',
  reporterId: 1
});
```

#### **Python Example**
```python
import requests

def call_mcp_tool(tool, args={}):
    response = requests.post('http://localhost:3001/mcp/direct', 
                           json={'tool': tool, 'args': args})
    result = response.json()
    return result['result'] if result['success'] else None

# Examples
projects = call_mcp_tool('list-projects')
new_issue = call_mcp_tool('create-issue', {
    'title': 'Python Integration',
    'projectId': 1,
    'type': 'task',
    'status': 'todo',
    'reporterId': 1
})
```

## Tools Available

### Project Management
- `list-projects` - Get all projects
- `get-project` - Get specific project details  
- `create-project` - Create new projects
- `update-project` - Modify project information
- `delete-project` - Remove projects

### Issue Management
- `list-issues` - List issues (with project filtering)
- `get-issue` - Get detailed issue information
- `create-issue` - Create tasks, stories, bugs, or epics
- `update-issue` - Modify existing issues
- `delete-issue` - Remove issues
- `move-issue` - Change issue status
- `get-kanban-board` - Visual board view

### Sprint Management
- `list-sprints` - Get project sprints
- `create-sprint` - Create new sprints
- `start-sprint` - Begin sprint with duration templates
- `complete-sprint` - Close completed sprints
- `add-issue-to-sprint` - Assign issues to sprints
- `remove-issue-from-sprint` - Move issues to backlog
- `get-backlog` - View unplanned issues
- `plan-sprint` - Comprehensive sprint setup

### Time Tracking & Collaboration
- `log-time` - Record work time
- `get-time-logs` - View time entries
- `get-time-summary` - Time tracking overview
- `add-comment` - Comment on issues
- `get-comments` - View discussions
- `create-subtask` - Break down issues
- `get-subtask-progress` - Track completion

### System Management
- `health-check` - Verify connectivity
- `get-config` - View current settings
- `update-config` - Modify configuration
- `help` - Show documentation

## Resources Available

All resources provide JSON data through dynamic URIs:

- `jira://projects` - All projects
- `jira://projects/{projectId}` - Specific project
- `jira://projects/{projectId}/issues` - Project issues
- `jira://projects/{projectId}/kanban` - Kanban board
- `jira://projects/{projectId}/sprints` - Project sprints
- `jira://projects/{projectId}/backlog` - Backlog issues
- `jira://issues/{issueId}` - Issue details
- `jira://issues/{issueId}/comments` - Issue comments
- `jira://issues/{issueId}/time-tracking` - Time data
- `jira://issues/{issueId}/subtasks` - Subtasks
- `jira://sprints/{sprintId}` - Sprint details
- `jira://users` - All users

## Example Workflow

1. **Setup Project**:
   ```
   create-project: name="MCP Integration", key="MCP", description="Building MCP server", leadId=1
   ```

2. **Create Issues**:
   ```
   create-issue: title="Setup TypeScript", type="task", projectId=1, reporterId=1
   create-issue: title="Implement Tools", type="story", projectId=1, reporterId=1
   ```

3. **Plan Sprint**:
   ```
   plan-sprint: projectId=1, sprintName="Sprint 1", issueIds=[1,2], createdById=1
   ```

4. **Start Development**:
   ```
   start-sprint: sprintId=1, duration="2-weeks"
   move-issue: issueId=1, status="in_progress"
   ```

5. **Track Progress**:
   ```
   log-time: issueId=1, timeSpent="2h 30m", description="Initial setup"
   get-kanban-board: projectId=1
   ```

## Integration Examples

### With Claude Desktop (MCP Protocol)

Add to your Claude Desktop configuration:

```json
{
  "mcpServers": {
    "jira-clone": {
      "command": "node",
      "args": ["/path/to/jira-clone-mcp-server/dist/index.js"],
      "env": {
        "JIRA_CLONE_BASE_URL": "http://localhost:4000"
      }
    }
  }
}
```

### With Continue.dev (MCP Protocol)

```json
{
  "models": [...],
  "customCommands": [...],
  "contextProviders": [
    {
      "name": "jira-clone",
      "params": {
        "serverPath": "/path/to/jira-clone-mcp-server/dist/index.js"
      }
    }
  ]
}
```

### 🌐 **For Any App via HTTP**

**Mobile Apps, Web Dashboards, Integration Tools** - use the HTTP server:

```bash
# Start HTTP server
npm run http-server

# Server available at http://localhost:3001
```

**Perfect for:**
- **📱 Mobile Apps** - iOS/Android project management
- **🌐 Web Dashboards** - Custom project status displays  
- **🤖 Slack/Discord Bots** - Project integration bots
- **⚡ Automation Scripts** - Scheduled reporting, task creation
- **🔌 Third-party Software** - Any app needing project data

**HTTP Endpoints:**
- **Health**: `GET http://localhost:3001/health`
- **Server Info**: `GET http://localhost:3001/api/info`  
- **Direct Tool Calls**: `POST http://localhost:3001/mcp/direct`
- **Full MCP Protocol**: `POST http://localhost:3001/mcp`

See [HTTP-USAGE.md](HTTP-USAGE.md) for complete HTTP integration guide.

## Development

### Project Structure
```
src/
├── index.ts              # Main server entry point
├── types/
│   └── jira.ts          # TypeScript interfaces
├── services/
│   └── jiraApi.ts       # API client service  
├── tools/
│   ├── projectTools.ts  # Project management tools
│   ├── issueTools.ts    # Issue management tools
│   ├── sprintTools.ts   # Sprint management tools
│   └── utilityTools.ts  # Utility tools
└── resources/
    └── jiraResources.ts # MCP resources
```

### Adding New Features

1. **Add Types**: Extend interfaces in `src/types/jira.ts`
2. **Update Service**: Add API methods in `src/services/jiraApi.ts`
3. **Create Tools**: Add tools in appropriate `src/tools/*.ts`
4. **Add Resources**: Create resources in `src/resources/jiraResources.ts`
5. **Register**: Wire up in `src/index.ts`

## Testing

```bash
# Build the server
npm run build

# Test with a simple health check
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"health-check","arguments":{}}}' | node dist/index.js
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and questions:
1. Check the built-in `help` tool
2. Review the API documentation in `/home/dev/projects/jira-clone/API.md`
3. Create an issue in the repository

---

This MCP server bridges the gap between AI development tools and project management, enabling seamless workflow automation and intelligent project assistance.
