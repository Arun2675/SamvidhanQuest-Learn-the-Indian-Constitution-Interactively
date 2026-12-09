import { useState } from 'react';
import { Button, Card, ProgressBar } from './ui.jsx';

/**
 * Plays through `questions` one at a time and calls onFinish(correct, total) once.
 * Each question: { question, options[4], answerIndex, explanation }.
 */
export default function QuizRunner({ questions, onFinish }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [correct, setCorrect] = useState(0);

  const q = questions[index];
  const answered = selected !== null;
  const isLast = index === questions.length - 1;

  const choose = (i) => {
    if (answered) return;
    setSelected(i);
    if (i === q.answerIndex) setCorrect((c) => c + 1);
  };

  const next = () => {
    if (isLast) {
      onFinish(correct, questions.length);
      return;
    }
    setIndex((n) => n + 1);
    setSelected(null);
  };

  const optionClass = (i) => {
    const base = 'w-full rounded-xl border px-4 py-3 text-left text-sm transition sm:text-base';
    if (!answered) {
      return `${base} border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-indigo-500 dark:hover:bg-indigo-950`;
    }
    if (i === q.answerIndex) {
      return `${base} border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100`;
    }
    if (i === selected) {
      return `${base} border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950 dark:text-rose-100`;
    }
    return `${base} border-slate-200 bg-white opacity-60 dark:border-slate-800 dark:bg-slate-900`;
  };

  return (
    <Card>
      <ProgressBar value={index + (answered ? 1 : 0)} max={questions.length} label={`Question ${index + 1} of ${questions.length} · Score ${correct}`} />
      <h2 className="mt-5 text-lg font-semibold leading-snug">{q.question}</h2>
      <ul className="mt-4 space-y-2">
        {q.options.map((opt, i) => (
          <li key={i}>
            <button type="button" className={optionClass(i)} onClick={() => choose(i)} disabled={answered} aria-pressed={selected === i}>
              <span className="mr-2 font-semibold">{String.fromCharCode(65 + i)}.</span>
              {opt}
              {answered && i === q.answerIndex && <span className="sr-only"> (correct answer)</span>}
            </button>
          </li>
        ))}
      </ul>
      {answered && (
        <div className="mt-4" aria-live="polite">
          <p className={`font-semibold ${selected === q.answerIndex ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
            {selected === q.answerIndex ? '✓ Correct!' : `✗ Not quite. The answer is ${String.fromCharCode(65 + q.answerIndex)}.`}
          </p>
          <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{q.explanation}</p>
          <div className="mt-4 flex justify-end">
            <Button onClick={next} autoFocus>
              {isLast ? 'See results' : 'Next question →'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
