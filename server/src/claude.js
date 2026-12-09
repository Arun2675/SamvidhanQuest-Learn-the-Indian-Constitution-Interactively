import Anthropic from '@anthropic-ai/sdk';

export const MODEL = process.env.CLAUDE_MODEL || 'claude-sonnet-5-5';
// Server-side refusal fallbacks (beta). Set CLAUDE_FALLBACKS=off to send plain requests.
const USE_FALLBACKS = process.env.CLAUDE_FALLBACKS !== 'off';
const FALLBACK_PARAMS = USE_FALLBACKS ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {};

/** An error that is safe to show to the browser: HTTP status + stable code + message. */
export class AppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createAnthropicClient(apiKey) {
  // 60s per attempt, one SDK retry for transient failures (429 / 5xx / connection).
  return new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1 });
}

/** Map SDK errors to user-friendly AppErrors. Most specific classes first. */
export function toAppError(err) {
  if (err instanceof AppError) return err;
  if (err instanceof Anthropic.APIConnectionError) {
    return new AppError(503, 'NETWORK_ERROR', 'Could not reach the Claude API. Check the server\'s internet connection and try again.');
  }
  if (err instanceof Anthropic.AuthenticationError) {
    return new AppError(502, 'INVALID_API_KEY', 'The server\'s Anthropic API key was rejected. Check ANTHROPIC_API_KEY in server/.env.');
  }
  if (err instanceof Anthropic.PermissionDeniedError) {
    return new AppError(502, 'PERMISSION_DENIED', 'The server\'s API key does not have access to this model.');
  }
  if (err instanceof Anthropic.RateLimitError) {
    return new AppError(429, 'UPSTREAM_RATE_LIMIT', 'The AI is busy right now. Please wait a minute and try again.');
  }
  if (err instanceof Anthropic.APIError) {
    return new AppError(502, 'UPSTREAM_ERROR', `The Claude API returned an error${err.status ? ` (${err.status})` : ''}. Please try again.`);
  }
  return new AppError(500, 'INTERNAL_ERROR', 'Something went wrong on the server.');
}

/**
 * One Messages API call. Server-side refusal fallbacks are on: if the model declines a
 * request on safety grounds, the API re-runs it on a fallback model inside the same call.
 */
export async function sendMessage(client, params) {
  let response;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      ...FALLBACK_PARAMS,
      ...params,
    });
  } catch (err) {
    throw toAppError(err);
  }
  if (response.stop_reason === 'refusal') {
    throw new AppError(422, 'REFUSED', 'The AI declined to answer that. Try rephrasing your question.');
  }
  const text = (response.content ?? [])
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('')
    .trim();
  return { text, stopReason: response.stop_reason };
}

/**
 * Ask for JSON matching `schema`, parse it and run `validate` (which returns the cleaned
 * value or throws). If the model's output is not valid JSON or fails validation, retry once.
 */
export async function createJSON(client, params, schema, validate) {
  let lastProblem;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const { text } = await sendMessage(client, {
      ...params,
      output_config: { ...(params.output_config ?? {}), format: { type: 'json_schema', schema } },
    });
    try {
      return validate(JSON.parse(text));
    } catch (err) {
      lastProblem = err.message;
      console.warn(`[claude] invalid JSON on attempt ${attempt}: ${lastProblem}`);
    }
  }
  throw new AppError(502, 'INVALID_MODEL_JSON', 'The AI returned data in an unexpected format twice. Please try again.');
}
