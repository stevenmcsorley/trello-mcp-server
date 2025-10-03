/*
Trello MCP helper scripts - single-file CLI

Files / commands (this is one file, run with `node trello-mcp-scripts.js <command> [options]`)

Prereqs:
  - Node.js 16+
  - npm install axios
  - Set env vars: TRELLO_KEY, TRELLO_TOKEN

Commands:
  setup                -> creates a "MCSP Test Board" with three lists: Backlog, In Progress, Done
  create               -> create tasks (cards) from a JSON array or simple defaults
  move <cardId> <to>   -> move a card to list name (Backlog, In Progress, Done)
  report               -> prints progress: counts by list and percent complete

Examples:
  TRELLO_KEY=... TRELLO_TOKEN=... node trello-mcp-scripts.js setup
  TRELLO_KEY=... TRELLO_TOKEN=... node trello-mcp-scripts.js create tasks.json
  TRELLO_KEY=... TRELLO_TOKEN=... node trello-mcp-scripts.js move 5f3a1234 Done
  TRELLO_KEY=... TRELLO_TOKEN=... node trello-mcp-scripts.js report

Note: This script stores nothing remotely; after "setup" it prints the board and list IDs for later use.
*/

const axios = require('axios');
const fs = require('fs');

const KEY = process.env.TRELLO_KEY;
const TOKEN = process.env.TRELLO_TOKEN;
if (!KEY || !TOKEN) {
  console.error('Set TRELLO_KEY and TRELLO_TOKEN environment variables');
  process.exit(1);
}

const API = axios.create({
  baseURL: 'https://api.trello.com/1',
  params: { key: KEY, token: TOKEN },
  timeout: 15000,
});

async function createBoard(name = 'MCSP Test Board') {
  const res = await API.post('/boards/', { name });
  return res.data;
}

async function createList(boardId, name, pos = 'bottom') {
  const res = await API.post(`/boards/${boardId}/lists`, { name, pos });
  return res.data;
}

async function createCard(listId, name, desc = '') {
  const res = await API.post(`/cards`, { idList: listId, name, desc });
  return res.data;
}

async function getBoardLists(boardId) {
  const res = await API.get(`/boards/${boardId}/lists`, { params: { fields: 'name,id,closed' } });
  return res.data;
}

async function getCardsOnBoard(boardId) {
  const res = await API.get(`/boards/${boardId}/cards`, { params: { fields: 'name,id,idList,url' } });
  return res.data;
}

async function moveCard(cardId, listId) {
  const res = await API.put(`/cards/${cardId}`, { idList: listId });
  return res.data;
}

async function setupBoard() {
  console.log('Creating board...');
  const board = await createBoard('MCSP Test Board');
  console.log('Board created:', board.id, board.name, board.url);

  const backlog = await createList(board.id, 'Backlog');
  const inProgress = await createList(board.id, 'In Progress');
  const done = await createList(board.id, 'Done');

  console.log('\nLists:');
  console.log('Backlog:', backlog.id);
  console.log('In Progress:', inProgress.id);
  console.log('Done:', done.id);

  console.log('\nYou can now create tasks (cards) on the Backlog list.');
  return { board, lists: { backlog, inProgress, done } };
}

async function createTasksFromFile(boardId, path) {
  let tasks;
  try {
    tasks = JSON.parse(fs.readFileSync(path, 'utf8'));
  } catch (e) {
    console.error('Failed to read file:', e.message);
    process.exit(1);
  }
  const lists = await getBoardLists(boardId);
  const backlog = lists.find(l => /backlog/i.test(l.name));
  if (!backlog) { console.error('No Backlog list found on board'); process.exit(1); }

  const created = [];
  for (const t of tasks) {
    const card = await createCard(backlog.id, t.name || t.title, t.desc || t.description || '');
    console.log('Created card:', card.id, card.name);
    created.push(card);
  }
  return created;
}

async function createSampleTasks(boardId) {
  const lists = await getBoardLists(boardId);
  const backlog = lists.find(l => /backlog/i.test(l.name));
  if (!backlog) { console.error('No Backlog list found on board'); process.exit(1); }

  const samples = [
    { name: 'Design MCP API surface', desc: 'Define endpoints and authentication' },
    { name: 'Implement registration tool', desc: 'Taiga/Gitea registration feature' },
    { name: 'Write unit tests for tools', desc: 'Ensure edge cases' },
    { name: 'Deploy MCP server to staging', desc: 'Docker compose and env' },
  ];
  const created = [];
  for (const s of samples) {
    const card = await createCard(backlog.id, s.name, s.desc);
    console.log('Created:', card.id, card.name);
    created.push(card);
  }
  return created;
}

async function moveCardByNameOrId(boardId, cardIdentifier, toListName) {
  // try to find card by id or name
  const cards = await getCardsOnBoard(boardId);
  let card = cards.find(c => c.id === cardIdentifier || c.id === cardIdentifier.trim());
  if (!card) {
    card = cards.find(c => c.name.toLowerCase() === cardIdentifier.toLowerCase());
  }
  if (!card) {
    console.error('Card not found on board:', cardIdentifier);
    process.exit(1);
  }
  const lists = await getBoardLists(boardId);
  const target = lists.find(l => l.name.toLowerCase() === toListName.toLowerCase());
  if (!target) { console.error('Target list not found:', toListName); process.exit(1); }

  const moved = await moveCard(card.id, target.id);
  console.log(`Moved card ${card.id} (${card.name}) -> ${target.name}`);
  return moved;
}

async function reportProgress(boardId) {
  const lists = await getBoardLists(boardId);
  const cards = await getCardsOnBoard(boardId);

  const counts = {};
  for (const l of lists) counts[l.name] = 0;
  for (const c of cards) {
    const list = lists.find(l => l.id === c.idList);
    if (list) counts[list.name] = (counts[list.name] || 0) + 1;
  }

  const total = cards.length;
  const doneCount = Object.entries(counts).reduce((acc, [name, v]) => {
    if (/done/i.test(name) || /complete/i.test(name)) return acc + v; return acc;
  }, 0);

  console.log('Board Progress Report');
  console.log('Total cards:', total);
  for (const [name, v] of Object.entries(counts)) console.log(`  ${name}: ${v}`);
  const percent = total === 0 ? 0 : Math.round((doneCount / total) * 100);
  console.log(`Progress: ${doneCount}/${total} (${percent}%)`);
  return { total, counts, doneCount, percent };
}

// --- CLI parsing ---
(async function main(){
  const argv = process.argv.slice(2);
  const cmd = argv[0];

  try {
    if (!cmd || cmd === 'help') {
      console.log('Commands: setup | create <boardId|tasks.json> | create-sample <boardId> | move <boardId> <cardId|name> <ListName> | report <boardId>');
      process.exit(0);
    }

    if (cmd === 'setup') {
      await setupBoard();
      process.exit(0);
    }

    if (cmd === 'create-sample') {
      const boardId = argv[1];
      if (!boardId) { console.error('Usage: create-sample <boardId>'); process.exit(1); }
      await createSampleTasks(boardId);
      process.exit(0);
    }

    if (cmd === 'create') {
      const arg = argv[1];
      if (!arg) { console.error('Usage: create <boardId|tasks.json>'); process.exit(1); }
      // if file exists, treat as JSON file of tasks plus a boardId property
      if (fs.existsSync(arg)) {
        // if JSON contains boardId and tasks
        const obj = JSON.parse(fs.readFileSync(arg,'utf8'));
        if (obj.boardId && Array.isArray(obj.tasks)) {
          const lists = await getBoardLists(obj.boardId);
          const backlog = lists.find(l => /backlog/i.test(l.name));
          if (!backlog) { console.error('No Backlog list found'); process.exit(1); }
          for (const t of obj.tasks) {
            const card = await createCard(backlog.id, t.name, t.desc || '');
            console.log('Created:', card.id, card.name);
          }
          process.exit(0);
        } else {
          // assume it's an array of tasks and boardId must be provided as second arg
          console.error('If using a file, it must be { boardId: "", tasks: [{name,desc}] }');
          process.exit(1);
        }
      } else {
        console.error('File not found. To create tasks from file, pass a JSON file with { boardId, tasks }');
        process.exit(1);
      }
    }

    if (cmd === 'move') {
      const boardId = argv[1];
      const cardIdent = argv[2];
      const to = argv[3];
      if (!boardId || !cardIdent || !to) { console.error('Usage: move <boardId> <cardId|name> <ListName>'); process.exit(1); }
      await moveCardByNameOrId(boardId, cardIdent, to);
      process.exit(0);
    }

    if (cmd === 'report') {
      const boardId = argv[1];
      if (!boardId) { console.error('Usage: report <boardId>'); process.exit(1); }
      await reportProgress(boardId);
      process.exit(0);
    }

    console.error('Unknown command:', cmd);
    process.exit(1);
  } catch (err) {
    if (err.response) console.error('Trello API error:', err.response.status, err.response.data);
    else console.error('Error:', err.message || err);
    process.exit(1);
  }
})();
