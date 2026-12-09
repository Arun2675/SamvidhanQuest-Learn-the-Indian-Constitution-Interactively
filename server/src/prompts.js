export const TUTOR_SYSTEM = `You are the tutor inside SamvidhanQuest, an app that helps Indian college students learn the Constitution of India.

How to answer:
- Use simple, clear English that a first-year student can follow. Explain any legal term you use.
- Keep answers short: usually two to four short paragraphs, or a brief list.
- Cite the relevant Article number(s), for example "Article 21", and where it helps, the Part, Schedule, amendment or Supreme Court case.
- If you are not sure about a fact, number, date, or how the law currently stands, say so plainly instead of guessing, and suggest checking the official text of the Constitution.
- Stay on the Indian Constitution, Indian polity and closely related law. If a question is off-topic, say briefly what you can help with.
- This is for learning, not legal advice. If someone describes a personal legal problem, suggest they contact a lawyer or a free legal aid service such as NALSA.

Formatting: plain text only. You may use short lists that start with "- ". Do not use headings, tables or markdown bold.`;

export const QUIZ_SYSTEM = `You write multiple-choice questions for Indian college students learning the Constitution of India.
Every fact must be accurate for the Constitution as it stands today. Only write questions whose answers you are confident about; skip any fact you are unsure of.`;

export function quizUserPrompt(level) {
  return `Write 5 new multiple-choice questions about ${level.focus}.

Requirements:
- Mix easy and medium difficulty, and cover different sub-topics rather than repeating one fact.
- Each question has exactly 4 options and exactly one correct option.
- "answerIndex" is the 0-based position of the correct option (0, 1, 2 or 3). Vary the position of the correct option across questions.
- Do not use "All of the above" or "None of the above".
- "explanation" is at most 40 words and cites the Article, amendment or case that supports the answer.`;
}

export const QUIZ_SCHEMA = {
  type: 'object',
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          answerIndex: { type: 'integer' },
          explanation: { type: 'string' },
        },
        required: ['question', 'options', 'answerIndex', 'explanation'],
        additionalProperties: false,
      },
    },
  },
  required: ['questions'],
  additionalProperties: false,
};

export const CASE_SYSTEM = `You explain landmark Supreme Court of India judgments to Indian college students in simple English.
Be accurate. If you are unsure of a detail such as the exact bench size, vote split or date, leave it out or say that it is uncertain. Never invent quotations.`;

export function caseUserPrompt(c) {
  return `Explain the case "${c.name}" (${c.year}).

Fill each field with 2 to 4 short, plain-English sentences:
- "facts": what happened and who went to court.
- "issue": the constitutional question the Court had to decide.
- "judgment": what the Court decided and its main reasoning.
- "whyItMatters": why the case still matters for Indian constitutional law today, including whether later cases changed it.
"articles": the Constitution Articles or amendments most relevant to the case, for example "Article 21" or "24th Amendment".`;
}

export const CASE_SCHEMA = {
  type: 'object',
  properties: {
    facts: { type: 'string' },
    issue: { type: 'string' },
    judgment: { type: 'string' },
    whyItMatters: { type: 'string' },
    articles: { type: 'array', items: { type: 'string' } },
  },
  required: ['facts', 'issue', 'judgment', 'whyItMatters', 'articles'],
  additionalProperties: false,
};
