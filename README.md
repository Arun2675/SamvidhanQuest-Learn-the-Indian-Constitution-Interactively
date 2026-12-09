# SamvidhanQuest — Learn the Indian Constitution Interactively

SamvidhanQuest is a web app that helps college students learn the Constitution of India through levels, quizzes and an AI tutor. Students work through eight levels, from the Preamble to landmark Supreme Court cases. Each level has short lesson cards and a quiz, and passing a quiz unlocks the next level. Claude, Anthropic's AI model, powers a tutor chat, a bonus quiz round with fresh questions, and a case explainer.

> **Learning aid, not legal advice.** The lesson cards and question bank were written for this project and checked against the text of the Constitution. AI answers can contain mistakes, so always check important facts against the [official text of the Constitution](https://legislative.gov.in/constitution-of-india/).

## Screenshots

| Learning map | Lesson card |
|---|---|
| ![Learning map](docs/screenshots/map.png) | ![Lesson card](docs/screenshots/lesson.png) |

| Quiz results | Profile (dark mode) |
|---|---|
| ![Quiz results](docs/screenshots/quiz-results.png) | ![Profile in dark mode](docs/screenshots/profile-dark.png) |

| Mobile |
|---|
| <img src="docs/screenshots/mobile-quiz.png" alt="Quiz on mobile" width="260"> |

<!-- Add AI Tutor and Case Explainer screenshots here once your API key is set up:
     docs/screenshots/tutor.png and docs/screenshots/cases.png -->

## Features

- **Learning map with 8 levels:** Preamble; Parts & Schedules; Fundamental Rights; Directive Principles; Fundamental Duties; Union Government; State Government & Judiciary; Amendments & Landmark Cases. Each level unlocks after you score **60% or more** on the one before it.
- **Lesson cards:** 4 to 6 short cards per level (each under 120 words), with the relevant Articles tagged.
- **Quizzes:** 10 random questions per attempt, drawn from a bank of 16 to 18 questions per level. The answer options are shuffled too. Every answer shows an explanation that cites the Article, amendment or case.
- **AI bonus round:** once you pass a level, Claude writes 5 new multiple-choice questions on that level's topic.
- **AI Tutor:** ask any question about the Constitution and get an answer in simple English that cites Article numbers and says when something is uncertain.
- **Case Explainer:** choose one of 14 landmark cases (Kesavananda Bharati, Maneka Gandhi, Minerva Mills, S.R. Bommai, Puttaswamy and more) and get a breakdown into Facts, Issue, Judgment and Why it matters.
- **Profile:** XP points, a rank, a daily streak, overall accuracy, a Bronze, Silver or Gold badge for each level, and a chart of your best score per level (it can also be shown as a table).
- **Dark and light mode:** follows your system setting by default and remembers your choice.
- **Mobile-friendly:** responsive layout with a bottom tab bar on phones.
- **No account needed:** progress is saved in the browser's `localStorage`.

## Project structure

```
.
├── client/                 React + Vite + Tailwind CSS front end
│   ├── src/data/content.json   lesson cards + question bank (all 8 levels)
│   ├── src/lib/            scoring, unlocking, streaks, storage, API client (unit-tested)
│   ├── src/pages/          Map, Level, Quiz, Tutor, Cases, Profile
│   └── vercel.json         SPA rewrite for Vercel
├── server/                 Node.js + Express API that calls Claude
│   ├── src/app.js          routes, rate limiting, error handling
│   ├── src/claude.js       Anthropic SDK wrapper (errors, JSON retry)
│   ├── src/prompts.js      system prompts + JSON schemas
│   └── test/               route tests (SDK mocked)
├── .env.example
├── render.yaml             Render blueprint for the server
└── LICENSE                 MIT
```

## Setup

**You need:** Node.js 20 or newer, and an Anthropic API key from the [Claude Console](https://platform.claude.com/). The app works without a key, but the AI features will show a "not set up" message until you add one.

```bash
# 1. Clone the repository and install dependencies in both folders
git clone https://github.com/<your-username>/samvidhanquest.git
cd samvidhanquest
cd server && npm install && cd ..
cd client && npm install && cd ..

# 2. Add your API key (server only)
cp .env.example server/.env
#    then open server/.env and set ANTHROPIC_API_KEY=sk-ant-...

# 3. Start the API (terminal 1)
cd server
npm run dev          # http://localhost:3001

# 4. Start the web app (terminal 2)
cd client
npm run dev          # http://localhost:5173
```

Open http://localhost:5173. During development, Vite forwards `/api/*` requests to the Express server on port 3001.

### Run the tests

```bash
cd client && npm test    # Vitest: scoring, unlocking, streaks, storage, shuffling, content checks
cd server && npm test    # Vitest + Supertest: every route, with the Anthropic SDK mocked
```

The server tests never call the real API, so they need no key and cost nothing.

## How the Claude API is used

The browser never talks to Anthropic directly. It calls the Express server, and only the server reads `ANTHROPIC_API_KEY` from its environment. The key is never sent to the browser or bundled into the client.

The server uses the official [`@anthropic-ai/sdk`](https://www.npmjs.com/package/@anthropic-ai/sdk) with the model `claude-sonnet-5-5`. You can change the model with `CLAUDE_MODEL`.

| Route | What it does | How Claude is called |
|---|---|---|
| `POST /api/tutor` | AI Tutor chat | Sends the recent conversation (up to 20 messages, 2,000 characters each) with a system prompt that asks Claude to use simple English, cite Article numbers, say when it is unsure, and stay on topic. Uses `effort: "low"` for quick replies. |
| `POST /api/quiz/bonus` | 5 new questions for a level | Uses **structured outputs** (`output_config.format` with a JSON schema) so the reply is JSON. The server also checks each question: 4 distinct options, a valid `answerIndex`, and an explanation. |
| `POST /api/cases/explain` | Case breakdown | Structured JSON with the fields `facts`, `issue`, `judgment`, `whyItMatters` and `articles`. Only case IDs from the server's own list are accepted. |
| `GET /api/cases` | List of landmark cases | No AI call. |
| `GET /api/health` | Health check | No AI call. Reports whether AI features are enabled. |

**Handling failures**

- **No API key:** the AI routes return `503 NO_API_KEY`, and the UI explains how to add a key.
- **Network problems:** if the server can't reach Anthropic, it returns `503 NETWORK_ERROR`. If the browser can't reach the server, the UI tells the student to start it.
- **Invalid JSON from the model:** if the reply can't be parsed or fails validation, the server **retries once**. If the second reply is also invalid, it returns `502 INVALID_MODEL_JSON` and the UI shows a **Try again** button.
- **Other API errors:** a rejected key, a rate limit (429) and other API errors each get a clear message. The SDK retries short-lived failures once.
- **Refusals:** requests use Anthropic's server-side refusal fallback (`fallbacks: "default"`). If the model declines a request on safety grounds, the API reruns it on a fallback model. If every model declines, the student sees a "try rephrasing" message. To turn the fallback off, set `CLAUDE_FALLBACKS=off`.
- **Rate limits:** each IP address gets 10 AI requests per minute and 300 API requests per 15 minutes, using [`express-rate-limit`](https://www.npmjs.com/package/express-rate-limit). Both limits can be changed with environment variables.

## Deployment

Deploy the server first, then point the client at it.

### Server on Render

1. Push the repository to GitHub.
2. In Render, choose **New → Blueprint** and pick the repository. Render reads `render.yaml`. To set it up by hand instead, create a **Web Service** with root directory `server`, build command `npm ci`, and start command `npm start`.
3. Set these environment variables:
   - `ANTHROPIC_API_KEY`: your key.
   - `CLIENT_ORIGIN`: your Vercel URL, for example `https://samvidhanquest.vercel.app`. Separate several URLs with commas.
   - `TRUST_PROXY=1`: needed so rate limiting sees each student's real IP address behind Render's proxy.
4. Check that `https://<your-service>.onrender.com/api/health` returns `{"ok":true,...}`.

On Render's free plan the server sleeps when it isn't being used, so the first request after a pause can take up to a minute.

### Client on Vercel

1. In Vercel, choose **Add New → Project**, import the repository, and set the **Root Directory** to `client`. Vercel detects the Vite framework preset.
2. Add the environment variable `VITE_API_URL=https://<your-service>.onrender.com`.
3. Deploy. `client/vercel.json` sends every route to `index.html`, so links such as `/level/fr` work when opened directly.

## Content sources

The lesson cards and the question bank were written for this project from the text of the Constitution of India and well-known Supreme Court judgments. If you spot an error, please open an issue or a pull request that edits `client/src/data/content.json`. The content tests check the format of your change automatically.

## License

[MIT](LICENSE)
