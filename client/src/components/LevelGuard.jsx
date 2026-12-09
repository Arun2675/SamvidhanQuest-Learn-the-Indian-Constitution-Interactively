import { Link } from 'react-router-dom';
import { useProgress } from '../context/ProgressContext.jsx';
import { LEVEL_IDS, getLevel, levelIndex } from '../data/levels.js';
import { isLevelUnlocked } from '../lib/progress.js';
import { PASS_PERCENT } from '../lib/scoring.js';
import { Card } from './ui.jsx';

/** Renders children(level, index) only if the level exists and is unlocked. */
export default function LevelGuard({ levelId, children }) {
  const { progress } = useProgress();
  const level = getLevel(levelId);
  const index = levelIndex(levelId);

  if (!level) {
    return (
      <Card>
        <p>That level does not exist.</p>
        <Link to="/" className="mt-2 inline-block text-indigo-600 underline dark:text-indigo-400">Back to the map</Link>
      </Card>
    );
  }
  if (!isLevelUnlocked(LEVEL_IDS, progress, index)) {
    const prev = getLevel(LEVEL_IDS[index - 1]);
    return (
      <Card className="text-center">
        <div className="text-4xl" aria-hidden="true">🔒</div>
        <h1 className="mt-2 text-xl font-bold">{level.title} is locked</h1>
        <p className="mt-2 text-slate-600 dark:text-slate-300">
          Score at least {PASS_PERCENT}% on <strong>{prev.title}</strong> to unlock it.
        </p>
        <Link to={`/level/${prev.id}`} className="mt-4 inline-block font-semibold text-indigo-600 underline dark:text-indigo-400">
          Go to {prev.title}
        </Link>
      </Card>
    );
  }
  return children(level, index);
}
