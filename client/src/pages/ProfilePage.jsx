import { useState } from 'react';
import AccuracyChart from '../components/AccuracyChart.jsx';
import { BadgePill, Button, Card, ProgressBar } from '../components/ui.jsx';
import { useProgress } from '../context/ProgressContext.jsx';
import { LEVELS } from '../data/levels.js';
import { dateKey, displayedStreak } from '../lib/progress.js';
import { badgeFor, rankFor, scorePercent } from '../lib/scoring.js';

const RANK_STEPS = [0, 100, 350, 800, 1500];

function Stat({ label, value, sub }) {
  return (
    <Card className="p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold tabular-nums">{value}</div>
      {sub && <div className="text-xs text-slate-500 dark:text-slate-400">{sub}</div>}
    </Card>
  );
}

export default function ProfilePage() {
  const { progress, reset } = useProgress();
  const [confirming, setConfirming] = useState(false);

  const streak = displayedStreak(progress.streak, dateKey());
  const accuracy = scorePercent(progress.totals.correct, progress.totals.answered);
  const nextStep = RANK_STEPS.find((s) => s > progress.xp);
  const prevStep = [...RANK_STEPS].reverse().find((s) => s <= progress.xp) ?? 0;
  const quizzes = progress.history.length;

  const chartData = LEVELS.map((l, i) => ({
    id: l.id,
    label: `Level ${i + 1}: ${l.title}`,
    short: `L${i + 1}`,
    value: progress.levels[l.id]?.attempts ? progress.levels[l.id].bestScore : null,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Your profile</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Rank: <strong>{rankFor(progress.xp)}</strong>
        </p>
        {nextStep != null && (
          <div className="mt-3 max-w-md">
            <ProgressBar
              value={progress.xp - prevStep}
              max={nextStep - prevStep}
              label={`${nextStep - progress.xp} XP to ${rankFor(nextStep)}`}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="XP" value={`⭐ ${progress.xp}`} />
        <Stat label="Streak" value={`🔥 ${streak}`} sub={`Best: ${progress.streak.best} day${progress.streak.best === 1 ? '' : 's'}`} />
        <Stat label="Accuracy" value={`${accuracy}%`} sub={`${progress.totals.correct}/${progress.totals.answered} answers`} />
        <Stat label="Quizzes" value={quizzes} sub="completed" />
      </div>

      <Card>
        <h2 className="font-semibold">Best score by level</h2>
        <div className="mt-3">
          <AccuracyChart data={chartData} />
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold">Badges</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Bronze at 60%, Silver at 75%, Gold at 90% on a level quiz.</p>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {LEVELS.map((l) => {
            const tier = badgeFor(progress.levels[l.id]?.bestScore ?? 0);
            return (
              <li
                key={l.id}
                className={`flex flex-col items-center rounded-xl border p-3 text-center ${
                  tier ? 'border-slate-200 dark:border-slate-700' : 'border-dashed border-slate-300 opacity-60 dark:border-slate-700'
                }`}
              >
                <span className={`text-3xl ${tier ? '' : 'grayscale'}`} aria-hidden="true">{l.icon}</span>
                <span className="mt-1 text-sm font-medium">{l.title}</span>
                <span className="mt-1">{tier ? <BadgePill tier={tier} /> : <span className="text-xs text-slate-500">Not earned</span>}</span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h2 className="font-semibold">Reset progress</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">Progress is saved only in this browser. Resetting clears XP, badges and streaks.</p>
        {confirming ? (
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => { reset(); setConfirming(false); }}>
              Yes, reset everything
            </Button>
          </div>
        ) : (
          <Button variant="secondary" className="mt-3" onClick={() => setConfirming(true)}>Reset progress…</Button>
        )}
      </Card>
    </div>
  );
}
