import { useEffect, useRef, useState } from 'react';
import { Button, ErrorBox } from '../components/ui.jsx';
import { api } from '../lib/api.js';

const SUGGESTIONS = [
  'What does Article 21 protect, in simple words?',
  'How are Fundamental Rights different from Directive Principles?',
  'What is the basic structure doctrine?',
  'How is the President of India elected?',
];

const GREETING = {
  role: 'assistant',
  content:
    "Namaste! I'm your Constitution tutor. Ask me anything about the Indian Constitution and I'll explain it simply and point you to the relevant Articles.",
};

function Bubble({ role, children }) {
  const mine = role === 'user';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed sm:text-base ${
          mine
            ? 'rounded-br-sm bg-indigo-600 text-white'
            : 'rounded-bl-sm border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export default function TutorPage() {
  // The greeting is shown but not sent to the API: conversations must start with a user turn.
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const endRef = useRef(null);
  const controller = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  useEffect(() => () => controller.current?.abort(), []);

  const send = async (history) => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setLoading(true);
    setError(null);
    try {
      const { reply } = await api.tutor(history, ctrl.signal);
      setMessages([...history, { role: 'assistant', content: reply }]);
    } catch (err) {
      if (err.name !== 'AbortError') setError(err);
    } finally {
      if (controller.current === ctrl) setLoading(false);
    }
  };

  const ask = (text) => {
    const question = text.trim();
    if (!question || loading) return;
    const history = [...messages, { role: 'user', content: question.slice(0, 2000) }];
    setMessages(history);
    setInput('');
    send(history);
  };

  const onSubmit = (e) => {
    e.preventDefault();
    ask(input);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      ask(input);
    }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">AI Tutor</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Powered by Claude. Answers cite Articles and may contain mistakes; verify important facts. Not legal advice.
          </p>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" onClick={() => { controller.current?.abort(); setMessages([]); setError(null); setLoading(false); }}>
            New chat
          </Button>
        )}
      </div>

      <div className="space-y-3 rounded-2xl bg-slate-100/60 p-3 sm:p-4 dark:bg-slate-900/40" aria-live="polite">
        <Bubble role="assistant">{GREETING.content}</Bubble>
        {messages.map((m, i) => (
          <Bubble key={i} role={m.role}>{m.content}</Bubble>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900" role="status">
              <span className="sr-only">Tutor is thinking</span>
              {[0, 1, 2].map((d) => (
                <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d * 150}ms` }} />
              ))}
            </div>
          </div>
        )}
        {error && (
          <ErrorBox
            error={error}
            title="The tutor couldn't answer"
            onRetry={messages.at(-1)?.role === 'user' ? () => send(messages) : undefined}
          />
        )}
        {messages.length === 0 && !loading && (
          <div className="grid gap-2 pt-2 sm:grid-cols-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => ask(s)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-left text-sm hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="sticky bottom-20 mt-4 flex gap-2 sm:bottom-4">
        <label htmlFor="tutor-input" className="sr-only">Ask a question about the Constitution</label>
        <textarea
          id="tutor-input"
          rows={1}
          value={input}
          maxLength={2000}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Ask about any Article, right, or case…"
          className="min-h-[44px] flex-1 resize-none rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-sm focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900"
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}
