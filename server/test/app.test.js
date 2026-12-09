import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import Anthropic from '@anthropic-ai/sdk';
import { createApp } from '../src/app.js';

// A stand-in for the Anthropic SDK client: no network calls are made in these tests.
function mockClient() {
  return { beta: { messages: { create: vi.fn() } } };
}
const textResponse = (text, stop_reason = 'end_turn') => ({
  content: [{ type: 'text', text }],
  stop_reason,
});

const goodQuestion = (n) => ({
  question: `Question ${n}?`,
  options: [`A${n}`, `B${n}`, `C${n}`, `D${n}`],
  answerIndex: n % 4,
  explanation: `Because of Article ${n}.`,
});
const goodQuiz = JSON.stringify({ questions: [1, 2, 3, 4, 5].map(goodQuestion) });

const goodCase = JSON.stringify({
  facts: 'Facts here.',
  issue: 'Issue here.',
  judgment: 'Judgment here.',
  whyItMatters: 'It matters.',
  articles: ['Article 368'],
});

let client;
let app;
beforeEach(() => {
  client = mockClient();
  app = createApp({ apiKey: 'test-key', client, origins: ['http://localhost:5173'] });
});

describe('GET /api/health', () => {
  it('reports status and whether AI is enabled', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ok: true, aiEnabled: true });
    expect(res.body.model).toBeTypeOf('string');
  });
});

describe('GET /api/cases', () => {
  it('lists landmark cases', async () => {
    const res = await request(app).get('/api/cases');
    expect(res.status).toBe(200);
    expect(res.body.cases.length).toBeGreaterThanOrEqual(10);
    expect(res.body.cases.map((c) => c.id)).toContain('kesavananda');
  });
});

describe('POST /api/tutor', () => {
  it('returns the model reply and sends the system prompt + effort', async () => {
    client.beta.messages.create.mockResolvedValue(textResponse('Article 21 protects life and personal liberty.'));
    const res = await request(app)
      .post('/api/tutor')
      .send({ messages: [{ role: 'user', content: 'What is Article 21?' }] });
    expect(res.status).toBe(200);
    expect(res.body.reply).toContain('Article 21');
    const params = client.beta.messages.create.mock.calls[0][0];
    expect(params.model).toBe('claude-sonnet-5-5');
    expect(params.system).toMatch(/Article number/);
    expect(params.output_config.effort).toBe('low');
    expect(params.fallbacks).toBe('default');
    expect(params.betas).toContain('server-side-fallback-2026-07-01');
    expect(params.messages).toEqual([{ role: 'user', content: 'What is Article 21?' }]);
  });

  it('rejects an invalid conversation with 400', async () => {
    const res = await request(app).post('/api/tutor').send({ messages: [] });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_REQUEST');
    expect(client.beta.messages.create).not.toHaveBeenCalled();
  });

  it('returns 503 NO_API_KEY when no key is configured', async () => {
    const noKeyApp = createApp({ apiKey: undefined });
    const res = await request(noKeyApp)
      .post('/api/tutor')
      .send({ messages: [{ role: 'user', content: 'Hi' }] });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('NO_API_KEY');
  });

  it('maps a network failure to 503 NETWORK_ERROR', async () => {
    client.beta.messages.create.mockRejectedValue(new Anthropic.APIConnectionError({ message: 'socket hang up' }));
    const res = await request(app)
      .post('/api/tutor')
      .send({ messages: [{ role: 'user', content: 'Hi' }] });
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('NETWORK_ERROR');
  });

  it('maps a rejected API key to INVALID_API_KEY', async () => {
    client.beta.messages.create.mockRejectedValue(
      new Anthropic.AuthenticationError(401, { type: 'error' }, 'invalid x-api-key', new Headers()),
    );
    const res = await request(app)
      .post('/api/tutor')
      .send({ messages: [{ role: 'user', content: 'Hi' }] });
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('INVALID_API_KEY');
  });

  it('reports a refusal clearly', async () => {
    client.beta.messages.create.mockResolvedValue({ content: [], stop_reason: 'refusal' });
    const res = await request(app)
      .post('/api/tutor')
      .send({ messages: [{ role: 'user', content: 'Hi' }] });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('REFUSED');
  });

  it('rate-limits AI routes', async () => {
    const limited = createApp({ apiKey: 'k', client, aiLimit: 2 });
    client.beta.messages.create.mockResolvedValue(textResponse('ok'));
    const body = { messages: [{ role: 'user', content: 'Hi' }] };
    await request(limited).post('/api/tutor').send(body);
    await request(limited).post('/api/tutor').send(body);
    const third = await request(limited).post('/api/tutor').send(body);
    expect(third.status).toBe(429);
    expect(third.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('POST /api/quiz/bonus', () => {
  it('returns 5 validated questions using a JSON schema', async () => {
    client.beta.messages.create.mockResolvedValue(textResponse(goodQuiz));
    const res = await request(app).post('/api/quiz/bonus').send({ levelId: 'fr' });
    expect(res.status).toBe(200);
    expect(res.body.questions).toHaveLength(5);
    expect(res.body.questions[0]).toHaveProperty('answerIndex');
    const params = client.beta.messages.create.mock.calls[0][0];
    expect(params.output_config.format.type).toBe('json_schema');
  });

  it('retries once when the model returns invalid JSON', async () => {
    client.beta.messages.create
      .mockResolvedValueOnce(textResponse('{"questions": [ oops'))
      .mockResolvedValueOnce(textResponse(goodQuiz));
    const res = await request(app).post('/api/quiz/bonus').send({ levelId: 'preamble' });
    expect(res.status).toBe(200);
    expect(client.beta.messages.create).toHaveBeenCalledTimes(2);
  });

  it('gives up with INVALID_MODEL_JSON after two bad responses', async () => {
    client.beta.messages.create.mockResolvedValue(textResponse(JSON.stringify({ questions: [goodQuestion(1)] })));
    const res = await request(app).post('/api/quiz/bonus').send({ levelId: 'preamble' });
    expect(res.status).toBe(502);
    expect(res.body.error.code).toBe('INVALID_MODEL_JSON');
    expect(client.beta.messages.create).toHaveBeenCalledTimes(2);
  });

  it('rejects an unknown level', async () => {
    const res = await request(app).post('/api/quiz/bonus').send({ levelId: 'nope' });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/cases/explain', () => {
  it('returns a Facts / Issue / Judgment / Why it matters breakdown', async () => {
    client.beta.messages.create.mockResolvedValue(textResponse(goodCase));
    const res = await request(app).post('/api/cases/explain').send({ caseId: 'kesavananda' });
    expect(res.status).toBe(200);
    expect(res.body.case.name).toMatch(/Kesavananda/);
    expect(res.body.explanation).toMatchObject({ facts: 'Facts here.', whyItMatters: 'It matters.' });
    expect(client.beta.messages.create.mock.calls[0][0].messages[0].content).toMatch(/Kesavananda Bharati/);
  });

  it('rejects an unknown case', async () => {
    const res = await request(app).post('/api/cases/explain').send({ caseId: 'made-up' });
    expect(res.status).toBe(400);
    expect(client.beta.messages.create).not.toHaveBeenCalled();
  });
});

describe('misc', () => {
  it('returns JSON 400 for malformed JSON bodies', async () => {
    const res = await request(app).post('/api/tutor').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('BAD_JSON');
  });

  it('returns JSON 404 for unknown API routes', async () => {
    const res = await request(app).get('/api/nothing');
    expect(res.status).toBe(404);
  });
});
