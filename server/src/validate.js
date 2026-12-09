const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

/** Validate and clean the AI bonus-round questions. Throws if fewer than `count` usable MCQs. */
export function validateQuiz(data, count = 5) {
  if (!data || !Array.isArray(data.questions)) throw new Error('missing "questions" array');
  const clean = [];
  for (const q of data.questions) {
    if (!q || !isNonEmptyString(q.question) || !isNonEmptyString(q.explanation)) continue;
    if (!Array.isArray(q.options) || q.options.length !== 4 || !q.options.every(isNonEmptyString)) continue;
    const options = q.options.map((o) => o.trim());
    if (new Set(options.map((o) => o.toLowerCase())).size !== 4) continue;
    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) continue;
    clean.push({
      question: q.question.trim(),
      options,
      answerIndex: q.answerIndex,
      explanation: q.explanation.trim(),
    });
  }
  if (clean.length < count) throw new Error(`only ${clean.length} valid questions`);
  return clean.slice(0, count);
}

export function validateCase(data) {
  if (!data) throw new Error('empty response');
  for (const key of ['facts', 'issue', 'judgment', 'whyItMatters']) {
    if (!isNonEmptyString(data[key])) throw new Error(`missing "${key}"`);
  }
  return {
    facts: data.facts.trim(),
    issue: data.issue.trim(),
    judgment: data.judgment.trim(),
    whyItMatters: data.whyItMatters.trim(),
    articles: Array.isArray(data.articles) ? data.articles.filter(isNonEmptyString).map((a) => a.trim()) : [],
  };
}

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

/** Validate tutor chat history from the browser. Returns SDK-shaped messages or throws. */
export function validateChat(messages) {
  if (!Array.isArray(messages) || messages.length === 0) throw new Error('"messages" must be a non-empty array');
  const recent = messages.slice(-MAX_MESSAGES);
  // History must start with a user turn; drop a leading assistant greeting if trimming left one.
  while (recent.length && recent[0]?.role !== 'user') recent.shift();
  if (recent.length === 0) throw new Error('conversation must contain a user message');
  recent.forEach((m, i) => {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) throw new Error(`message ${i} has an invalid role`);
    if (!isNonEmptyString(m.content)) throw new Error(`message ${i} is empty`);
    if (m.content.length > MAX_CHARS) throw new Error(`messages must be under ${MAX_CHARS} characters`);
  });
  if (recent[recent.length - 1].role !== 'user') throw new Error('last message must be from the user');
  return recent.map((m) => ({ role: m.role, content: m.content.trim() }));
}
