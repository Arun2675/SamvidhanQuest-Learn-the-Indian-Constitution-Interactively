import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LevelGuard from '../components/LevelGuard.jsx';
import { Button, Card, BadgePill } from '../components/ui.jsx';
import { useProgress } from '../context/ProgressContext.jsx';
import { QUESTIONS_PER_QUIZ } from '../data/levels.js';
import { PASS_PERCENT, badgeFor } from '../lib/scoring.js';

function Lessons({ level }) {
  const [i, setI] = useState(0);
  const lesson = level.lessons[i];
  const last = i === level.lessons.length - 1;

  return (
    <Card className="relative">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <span>Lesson card {i + 1} of {level.lessons.length}</span>
        <span className="flex gap-1" aria-hidden="true">
          {level.lessons.map((_, n) => (
            <span key={n} className={`h-1.5 w-5 rounded-full ${n <= i ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
          ))}
        </span>
      </div>
      <h2 className="mt-3 text-xl font-bold">{lesson.title}</h2>
      <p className="mt-3 leading-relaxed text-slate-700 dark:text-slate-200">{lesson.body}</p>
      {lesson.articles?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {lesson.articles.map((a) => (
            <span key={a} className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200">
              {a}
            </span>
          ))}
        </div>
      )}
      <div className="mt-6 flex items-center justify-between gap-2">
        <Button variant="secondary" onClick={() => setI((n) => n - 1)} disabled={i === 0}>
          ← Previous
        </Button>
        {!last ? (
          <Button onClick={() => setI((n) => n + 1)}>Next →</Button>
        ) : (
          <Link
            to={`/level/${level.id}/quiz`}
            className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Take the quiz →
          </Link>
        )}
      </div>
    </Card>
  );
}

export default function LevelPage() {
  const { levelId } = useParams();
  const { progress } = useProgress();

  return (
    <LevelGuard levelId={levelId}>
      {(level, index) => {
        const stats = progress.levels[level.id];
        return (
          <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
            <div>
              <Link to="/" className="text-sm text-indigo-600 hover:underline dark:text-indigo-400">← Map</Link>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-3xl" aria-hidden="true">{level.icon}</span>
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Level {index + 1}</div>
                  <h1 className="text-2xl font-bold">{level.title}</h1>
                </div>
              </div>
              <div className="mt-5">
                {/* key resets the card index when switching levels */}
                <Lessons key={level.id} level={level} />
              </div>
            </div>

            <aside className="space-y-4">
              <Card>
                <h2 className="font-semibold">Level quiz</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {QUESTIONS_PER_QUIZ} random questions from a bank of {level.questions.length}. Pass mark: {PASS_PERCENT}%.
                </p>
                {stats?.attempts > 0 && (
                  <p className="mt-2 flex items-center gap-2 text-sm">
                    Best: <strong>{stats.bestScore}%</strong> <BadgePill tier={badgeFor(stats.bestScore)} />
                  </p>
                )}
                <Link
                  to={`/level/${level.id}/quiz`}
                  className="mt-3 block rounded-xl bg-indigo-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  {stats?.attempts ? 'Retake quiz' : 'Start quiz'}
                </Link>
              </Card>
              <Card>
                <h2 className="font-semibold">✨ AI bonus round</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  5 fresh questions written by Claude. 15 XP per correct answer.
                </p>
                {stats?.bonusBest != null && (
                  <p className="mt-2 text-sm">Best bonus: <strong>{stats.bonusBest}%</strong></p>
                )}
                {stats?.passed ? (
                  <Link
                    to={`/level/${level.id}/bonus`}
                    className="mt-3 block rounded-xl bg-amber-500 px-4 py-2.5 text-center text-sm font-semibold text-slate-950 hover:bg-amber-400"
                  >
                    Play bonus round
                  </Link>
                ) : (
                  <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Pass this level's quiz to unlock it.</p>
                )}
              </Card>
            </aside>
          </div>
        );
      }}
    </LevelGuard>
  );
}
