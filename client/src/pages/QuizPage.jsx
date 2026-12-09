import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LevelGuard from '../components/LevelGuard.jsx';
import QuizRunner from '../components/QuizRunner.jsx';
import { BadgePill, Button, Card, ErrorBox, Spinner } from '../components/ui.jsx';
import { useProgress } from '../context/ProgressContext.jsx';
import { LEVELS, QUESTIONS_PER_QUIZ, levelIndex } from '../data/levels.js';
import { api } from '../lib/api.js';
import { pickQuestions } from '../lib/quiz.js';
import { PASS_PERCENT, badgeFor } from '../lib/scoring.js';

function Results({ level, mode, result, onRetry }) {
  const nextLevel = LEVELS[levelIndex(level.id) + 1];
  const unlockedNext = mode === 'quiz' && result.firstPass && nextLevel;
  return (
    <Card className="text-center">
      <div className="text-5xl" aria-hidden="true">{result.passed ? '🎉' : '📚'}</div>
      <h2 className="mt-2 text-2xl font-bold">
        {result.correct} / {result.total} correct · {result.percent}%
      </h2>
      <p className="mt-2 text-slate-600 dark:text-slate-300">
        {mode === 'bonus'
          ? 'Bonus round complete!'
          : result.passed
            ? 'You passed this level.'
            : `You need ${PASS_PERCENT}% to pass. Review the lesson cards and try again.`}
      </p>
      <p className="mt-3 text-lg font-semibold text-amber-700 dark:text-amber-300">+{result.xpGained} XP</p>
      {mode === 'quiz' && result.passed && (
        <div className="mt-2 flex justify-center"><BadgePill tier={badgeFor(result.percent)} /></div>
      )}
      {unlockedNext && (
        <p className="mt-3 font-semibold text-indigo-700 dark:text-indigo-300">🔓 Unlocked: {nextLevel.title}</p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button variant="secondary" onClick={onRetry}>{mode === 'bonus' ? 'New bonus round' : 'Retry quiz'}</Button>
        <Link to={`/level/${level.id}`} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold dark:border-slate-700">
          Lesson cards
        </Link>
        {mode === 'quiz' && result.passed && (
          <Link to={`/level/${level.id}/bonus`} className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400">
            ✨ AI bonus round
          </Link>
        )}
        {nextLevel && result.passed && mode === 'quiz' && (
          <Link to={`/level/${nextLevel.id}`} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
            Next level →
          </Link>
        )}
      </div>
    </Card>
  );
}

function useBonusQuestions(levelId, enabled) {
  const [state, setState] = useState({ status: enabled ? 'loading' : 'idle', questions: null, error: null });
  const controller = useRef(null);

  const fetchQuestions = useCallback(() => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    api
      .bonusQuiz(levelId, ctrl.signal)
      .then((data) => setState({ status: 'ready', questions: data.questions, error: null }))
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setState({ status: 'error', questions: null, error: err });
      });
  }, [levelId]);

  useEffect(() => {
    if (!enabled) return undefined;
    fetchQuestions();
    return () => controller.current?.abort();
  }, [enabled, fetchQuestions]);

  const reload = useCallback(() => {
    setState({ status: 'loading', questions: null, error: null });
    fetchQuestions();
  }, [fetchQuestions]);

  return { ...state, reload };
}

function QuizSession({ level, mode }) {
  const { progress, record } = useProgress();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  // Local questions are drawn once per attempt.
  const [localQuestions, setLocalQuestions] = useState(() => pickQuestions(level.questions, QUESTIONS_PER_QUIZ));
  const bonusAllowed = mode === 'bonus' && progress.levels[level.id]?.passed;
  const bonus = useBonusQuestions(level.id, bonusAllowed);

  const retry = () => {
    setResult(null);
    if (mode === 'quiz') setLocalQuestions(pickQuestions(level.questions, QUESTIONS_PER_QUIZ));
    else bonus.reload();
    setAttempt((a) => a + 1);
  };

  const finish = (correct, total) => {
    const r = record({ levelId: level.id, correct, total, kind: mode });
    setResult({ ...r, correct, total });
  };

  if (mode === 'bonus' && !progress.levels[level.id]?.passed) {
    return (
      <Card>
        <p>Pass the {level.title} quiz first to unlock the AI bonus round.</p>
        <Link to={`/level/${level.id}/quiz`} className="mt-2 inline-block font-semibold text-indigo-600 underline dark:text-indigo-400">Take the quiz</Link>
      </Card>
    );
  }

  if (result) return <Results level={level} mode={mode} result={result} onRetry={retry} />;

  if (mode === 'bonus') {
    if (bonus.status === 'loading' || bonus.status === 'idle') {
      return (
        <Card>
          <Spinner label="Claude is writing 5 fresh questions for you… this can take a few seconds." />
        </Card>
      );
    }
    if (bonus.status === 'error') {
      return <ErrorBox error={bonus.error} onRetry={bonus.reload} title="Couldn't load the bonus round" />;
    }
    return <QuizRunner key={`bonus-${attempt}`} questions={bonus.questions} onFinish={finish} />;
  }

  return <QuizRunner key={`quiz-${attempt}`} questions={localQuestions} onFinish={finish} />;
}

export default function QuizPage({ mode }) {
  const { levelId } = useParams();
  return (
    <LevelGuard levelId={levelId}>
      {(level, index) => (
        <div className="mx-auto max-w-2xl">
          <Link to={`/level/${level.id}`} className="text-sm text-indigo-600 hover:underline dark:text-indigo-400">← {level.title}</Link>
          <h1 className="mt-2 mb-4 text-2xl font-bold">
            {mode === 'bonus' ? '✨ AI bonus round: ' : `Level ${index + 1} quiz: `}
            {level.title}
          </h1>
          {mode === 'bonus' && (
            <p className="-mt-2 mb-4 text-sm text-slate-600 dark:text-slate-400">
              These questions are generated by AI and may occasionally contain mistakes. Check the explanation against the lesson cards.
            </p>
          )}
          {/* key: a fresh session per level */}
          <QuizSession key={`${level.id}-${mode}`} level={level} mode={mode} />
        </div>
      )}
    </LevelGuard>
  );
}
