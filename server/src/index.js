import 'dotenv/config';
import { createApp } from './app.js';
import { MODEL } from './claude.js';

const port = Number(process.env.PORT || 3001);
const app = createApp();

app.listen(port, () => {
  console.log(`SamvidhanQuest API listening on http://localhost:${port}`);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.warn('ANTHROPIC_API_KEY is not set: AI routes will return 503 NO_API_KEY. Copy .env.example to server/.env and add your key.');
  } else {
    console.log(`AI features enabled (model: ${MODEL})`);
  }
});
