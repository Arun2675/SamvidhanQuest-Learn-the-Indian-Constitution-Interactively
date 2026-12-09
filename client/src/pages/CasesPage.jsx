import { useCallback, useEffect, useRef, useState } from 'react';
import { Card, ErrorBox, Spinner } from '../components/ui.jsx';
import { api } from '../lib/api.js';

const SECTIONS = [
  { key: 'facts', title: 'Facts', icon: '📄' },
  { key: 'issue', title: 'Issue', icon: '❓' },
  { key: 'judgment', title: 'Judgment', icon: '⚖️' },
  { key: 'whyItMatters', title: 'Why it matters', icon: '💡' },
];

export default function CasesPage() {
  const [cases, setCases] = useState(null);
  const [listError, setListError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [explanations, setExplanations] = useState({}); // cache by case id
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const controller = useRef(null);

  const loadCases = useCallback(() => {
    const ctrl = new AbortController();
    api
      .cases(ctrl.signal)
      .then((d) => {
        setCases(d.cases);
        setListError(null);
      })
      .catch((e) => e.name !== 'AbortError' && setListError(e));
    return ctrl;
  }, []);

  useEffect(() => {
    const ctrl = loadCases();
    return () => {
      ctrl.abort();
      controller.current?.abort();
    };
  }, [loadCases]);

  const explain = async (c) => {
    setSelected(c);
    setError(null);
    if (explanations[c.id]) return;
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    setLoading(true);
    try {
      const data = await api.explainCase(c.id, ctrl.signal);
      setExplanations((prev) => ({ ...prev, [c.id]: data.explanation }));
    } catch (err) {
      if (err.name !== 'AbortError') setError(err);
    } finally {
      if (controller.current === ctrl) setLoading(false);
    }
  };

  const explanation = selected && explanations[selected.id];

  return (
    <div>
      <h1 className="text-2xl font-bold">Case Explainer</h1>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
        Pick a landmark Supreme Court case. Claude breaks it down into Facts, Issue, Judgment and Why it matters.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
        <div>
          {!cases && !listError && <Spinner label="Loading cases…" />}
          <ErrorBox error={listError} onRetry={loadCases} title="Couldn't load the case list" />
          {cases && (
            <>
              <label htmlFor="case-select" className="mb-2 block text-sm font-medium lg:hidden">Choose a case</label>
              <select
                id="case-select"
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 lg:hidden dark:border-slate-700 dark:bg-slate-900"
                value={selected?.id ?? ''}
                onChange={(e) => {
                  const c = cases.find((x) => x.id === e.target.value);
                  if (c) explain(c);
                }}
              >
                <option value="" disabled>Select a case…</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} ({c.year})</option>
                ))}
              </select>
              <ul className="hidden max-h-[70vh] space-y-1 overflow-y-auto lg:block">
                {cases.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => explain(c)}
                      aria-current={selected?.id === c.id ? 'true' : undefined}
                      className={`w-full rounded-xl px-3 py-2 text-left text-sm transition ${
                        selected?.id === c.id
                          ? 'bg-indigo-600 text-white'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span className="font-medium">{c.name}</span>
                      <span className={`block text-xs ${selected?.id === c.id ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'}`}>{c.year}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div>
          {!selected && (
            <Card className="text-center text-slate-600 dark:text-slate-300">
              <div className="text-4xl" aria-hidden="true">⚖️</div>
              <p className="mt-2">Select a case to see a simple breakdown.</p>
            </Card>
          )}
          {selected && (
            <div>
              <h2 className="text-xl font-bold">{selected.name}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Decided {selected.year}</p>
              <div className="mt-4">
                {loading && !explanation && (
                  <Card><Spinner label="Claude is reading the case…" /></Card>
                )}
                {error && <ErrorBox error={error} onRetry={() => explain(selected)} title="Couldn't explain this case" />}
                {explanation && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {SECTIONS.map((s) => (
                      <Card key={s.key}>
                        <h3 className="flex items-center gap-2 font-semibold">
                          <span aria-hidden="true">{s.icon}</span>
                          {s.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{explanation[s.key]}</p>
                      </Card>
                    ))}
                    {explanation.articles?.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
                        <span className="text-sm font-medium">Related provisions:</span>
                        {explanation.articles.map((a) => (
                          <span key={a} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium dark:bg-slate-800">{a}</span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-slate-500 sm:col-span-2 dark:text-slate-400">
                      AI-generated summary for learning. Read the full judgment for exam or legal use.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
