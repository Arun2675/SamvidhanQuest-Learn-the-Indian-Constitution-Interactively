import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { AppError, MODEL, createAnthropicClient, createJSON, sendMessage } from './claude.js';
import { LEVELS } from './data/levels.js';
import { CASES, findCase } from './data/cases.js';
import {
  CASE_SCHEMA,
  CASE_SYSTEM,
  QUIZ_SCHEMA,
  QUIZ_SYSTEM,
  TUTOR_SYSTEM,
  caseUserPrompt,
  quizUserPrompt,
} from './prompts.js';
import { validateCase, validateChat, validateQuiz } from './validate.js';

const rateLimitHandler = (req, res) =>
  res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Please slow down and try again in a minute.' } });

/**
 * Build the Express app.
 * @param {object} [options]
 * @param {string} [options.apiKey]     defaults to process.env.ANTHROPIC_API_KEY
 * @param {object} [options.client]     an Anthropic client (tests pass a mock)
 * @param {number} [options.aiLimit]    AI requests per IP per minute
 * @param {number} [options.apiLimit]   all /api requests per IP per 15 minutes
 * @param {string[]} [options.origins]  allowed CORS origins
 */
export function createApp(options = {}) {
  const apiKey = 'apiKey' in options ? options.apiKey : process.env.ANTHROPIC_API_KEY;
  const client = options.client ?? (apiKey ? createAnthropicClient(apiKey) : null);
  const origins =
    options.origins ??
    (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

  const app = express();
  app.disable('x-powered-by');
  // Behind a proxy (Render, etc.) set TRUST_PROXY=1 so rate limiting sees real client IPs.
  app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));
  app.use(cors({ origin: origins }));
  app.use(express.json({ limit: '50kb' }));

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: options.apiLimit ?? Number(process.env.API_RATE_LIMIT || 300),
      standardHeaders: 'draft-8',
      legacyHeaders: false,
      handler: rateLimitHandler,
    }),
  );
  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: options.aiLimit ?? Number(process.env.AI_RATE_LIMIT || 10),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: rateLimitHandler,
  });

  const requireClient = (req, res, next) => {
    if (!client) {
      return next(
        new AppError(503, 'NO_API_KEY', 'The AI features are not set up: add ANTHROPIC_API_KEY to server/.env and restart the server.'),
      );
    }
    next();
  };

  app.get('/api/health', (req, res) => {
    res.json({ ok: true, model: MODEL, aiEnabled: Boolean(client) });
  });

  app.get('/api/cases', (req, res) => {
    res.json({ cases: CASES });
  });

  app.post('/api/tutor', aiLimiter, requireClient, async (req, res) => {
    let messages;
    try {
      messages = validateChat(req.body?.messages);
    } catch (err) {
      throw new AppError(400, 'BAD_REQUEST', err.message);
    }
    const { text } = await sendMessage(client, {
      system: TUTOR_SYSTEM,
      messages,
      output_config: { effort: 'low' },
    });
    if (!text) throw new AppError(502, 'EMPTY_RESPONSE', 'The AI returned an empty answer. Please try again.');
    res.json({ reply: text });
  });

  app.post('/api/quiz/bonus', aiLimiter, requireClient, async (req, res) => {
    const level = LEVELS[req.body?.levelId];
    if (!level) throw new AppError(400, 'BAD_REQUEST', 'Unknown levelId.');
    const questions = await createJSON(
      client,
      {
        system: QUIZ_SYSTEM,
        messages: [{ role: 'user', content: quizUserPrompt(level) }],
        output_config: { effort: 'medium' },
      },
      QUIZ_SCHEMA,
      (data) => validateQuiz(data, 5),
    );
    res.json({ levelId: req.body.levelId, questions });
  });

  app.post('/api/cases/explain', aiLimiter, requireClient, async (req, res) => {
    const found = findCase(req.body?.caseId);
    if (!found) throw new AppError(400, 'BAD_REQUEST', 'Unknown caseId.');
    const explanation = await createJSON(
      client,
      {
        system: CASE_SYSTEM,
        messages: [{ role: 'user', content: caseUserPrompt(found) }],
        output_config: { effort: 'medium' },
      },
      CASE_SCHEMA,
      validateCase,
    );
    res.json({ case: found, explanation });
  });

  app.use('/api', (req, res) => {
    res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No such API route.' } });
  });

  // Express 5 forwards rejected promises from async handlers here.
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Request body is not valid JSON.' } });
    }
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: { code: 'TOO_LARGE', message: 'Request body is too large.' } });
    }
    if (err instanceof AppError) {
      return res.status(err.status).json({ error: { code: err.code, message: err.message } });
    }
    console.error(err);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on the server.' } });
  });

  return app;
}
