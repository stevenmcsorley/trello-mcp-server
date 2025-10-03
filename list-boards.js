// list-boards.js
const axios = require('axios');

const KEY = process.env.TRELLO_KEY;
const TOKEN = process.env.TRELLO_TOKEN;

if (!KEY || !TOKEN) {
  console.error('Set TRELLO_KEY and TRELLO_TOKEN environment variables');
  process.exit(1);
}

async function listBoards() {
  try {
    const res = await axios.get('https://api.trello.com/1/members/me/boards', {
      params: {
        key: KEY,
        token: TOKEN,
        fields: 'name,url,id,closed'
      }
    });
    res.data.forEach(b => {
      console.log(`${b.id}  ${b.name}  ${b.url}  closed=${b.closed}`);
    });
  } catch (err) {
    console.error('Error:', err.response ? err.response.data : err.message);
  }
}

listBoards();
