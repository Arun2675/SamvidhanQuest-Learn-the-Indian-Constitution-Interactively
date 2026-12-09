import { Link } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext.jsx';
import { LEVELS, LEVEL_IDS } from '../data/levels.js';
import { isLevelUnlocked, unlockedCount } from '../lib/progress.js';
import { PASS_PERCENT, badgeFor } from '../lib/scoring.js';
import { BadgePill, ProgressBar } from '../components/ui.jsx';

export default function MapPage() {
  const { progress } = useProgress();
  const passed = LEVELS.filter((l) => progress.levels[l.id]?.passed).length;

  return (
    <div>
      <section className="mb-8">
        <h1 className="text-2xl font-bold sm:text-3xl">Your learning map</h1>
        <p className="mt-2 max-w-2xl text-slate-600 dark:text-slate-300">
          Read the lesson cards, then take the quiz. Score {PASS_PERCENT}% or more to unlock the next level.
        </p>
        <div className="mt-4 max-w-md">
          <ProgressBar value={passed} max={LEVELS.length} label={`${passed} of ${LEVELS.length} levels passed`} />
        </div>
      </section>

      <ol className="relative grid gap-4 sm:grid-cols-2">
        {LEVELS.map((level, i) => {
          const unlocked = isLevelUnlocked(LEVEL_IDS, progress, i);
          const stats = progress.levels[level.id];
          const best = stats?.bestScore ?? 0;
          const isNext = unlocked && !stats?.passed && i === unlockedCount(LEVEL_IDS, progress) - 1;

          const body = (
            <div className="flex items-start gap-4">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl ${
                  unlocked ? 'bg-indigo-50 dark:bg-indigo-950' : 'bg-slate-100 grayscale dark:bg-slate-800'
                }`}
                aria-hidden="true"
              >
                {unlocked ? level.icon : '🔒'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Level {i + 1}
                </div>
                <h2 className="font-semibold">{level.title}</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">{level.subtitle}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  {!unlocked && <span className="text-slate-500 dark:text-slate-400">Pass Level {i} to unlock</span>}
                  {unlocked && stats?.attempts > 0 && (
                    <span className="text-slate-600 dark:text-slate-300">Best: {best}%</span>
                  )}
                  <BadgePill tier={badgeFor(best)} />
                  {isNext && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-semibold text-white">
                      {stats?.attempts ? 'Try again' : 'Start here'}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );

          const base = 'block rounded-2xl border p-4 transition';
          return (
            <li key={level.id}>
              {unlocked ? (
                <Link
                  to={`/level/${level.id}`}
                  className={`${base} border-slate-200 bg-white shadow-sm hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700`}
                >
                  {body}
                </Link>
              ) : (
                <div
                  className={`${base} border-dashed border-slate-300 bg-slate-50 opacity-75 dark:border-slate-700 dark:bg-slate-900/40`}
                  aria-disabled="true"
                >
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
