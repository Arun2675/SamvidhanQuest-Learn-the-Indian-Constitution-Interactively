import { PASS_PERCENT, isPassing, scorePercent, xpForAttempt } from './scoring.js';

const HISTORY_LIMIT = 100;

export function defaultProgress() {
  return {
    version: 1,
    xp: 0,
    levels: {},
    totals: { correct: 0, answered: 0 },
    streak: { current: 0, best: 0, lastActive: null },
    history: [],
  };
}

/** Local calendar date as YYYY-MM-DD (not UTC, so streaks follow the student's day). */
export function dateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function daysBetween(fromKey, toKey) {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86_400_000);
}

/** Update the daily streak for activity on `today` (YYYY-MM-DD). */
export function updateStreak(streak, today) {
  const prev = streak ?? { current: 0, best: 0, lastActive: null };
  if (prev.lastActive === today) return prev;
  const gap = prev.lastActive ? daysBetween(prev.lastActive, today) : Infinity;
  const current = gap === 1 ? prev.current + 1 : 1;
  return { current, best: Math.max(prev.best, current), lastActive: today };
}

/** The streak to show: it drops to 0 once a full day has been missed. */
export function displayedStreak(streak, today) {
  if (!streak?.lastActive) return 0;
  return daysBetween(streak.lastActive, today) <= 1 ? streak.current : 0;
}

/**
 * A level is unlocked if it is the first one, or the previous level's best
 * main-quiz score is at least the pass mark.
 */
export function isLevelUnlocked(levelIds, progress, index, threshold = PASS_PERCENT) {
  if (index <= 0) return true;
  if (index >= levelIds.length) return false;
  const prev = progress?.levels?.[levelIds[index - 1]];
  return Boolean(prev) && isPassing(prev.bestScore ?? 0, threshold);
}

export function unlockedCount(levelIds, progress) {
  return levelIds.filter((_, i) => isLevelUnlocked(levelIds, progress, i)).length;
}

/**
 * Record a finished quiz. Pure: returns a new progress object plus what changed.
 * @param {object} progress
 * @param {{levelId:string, correct:number, total:number, kind?:'quiz'|'bonus', date?:Date}} attempt
 */
export function recordAttempt(progress, { levelId, correct, total, kind = 'quiz', date = new Date() }) {
  const base = progress ?? defaultProgress();
  const percent = scorePercent(correct, total);
  const prevLevel = base.levels[levelId] ?? { bestScore: 0, attempts: 0, passed: false, bonusBest: null };

  const firstPass = kind === 'quiz' && !prevLevel.passed && isPassing(percent);
  const xpGained = xpForAttempt({ correct, kind, firstPass });

  const level =
    kind === 'bonus'
      ? { ...prevLevel, bonusBest: Math.max(prevLevel.bonusBest ?? 0, percent) }
      : {
          ...prevLevel,
          attempts: prevLevel.attempts + 1,
          bestScore: Math.max(prevLevel.bestScore, percent),
          passed: prevLevel.passed || isPassing(percent),
        };

  const today = dateKey(date);
  const next = {
    ...base,
    xp: base.xp + xpGained,
    levels: { ...base.levels, [levelId]: level },
    totals: {
      correct: base.totals.correct + correct,
      answered: base.totals.answered + total,
    },
    streak: updateStreak(base.streak, today),
    history: [...base.history, { levelId, kind, correct, total, percent, date: today }].slice(-HISTORY_LIMIT),
  };
  return { progress: next, percent, xpGained, firstPass, passed: isPassing(percent) };
}

/** Merge stored data over defaults so older or partial saves still load. */
export function normaliseProgress(raw) {
  const base = defaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    xp: Number.isFinite(raw.xp) ? raw.xp : 0,
    levels: raw.levels && typeof raw.levels === 'object' ? raw.levels : {},
    totals: { ...base.totals, ...(raw.totals ?? {}) },
    streak: { ...base.streak, ...(raw.streak ?? {}) },
    history: Array.isArray(raw.history) ? raw.history : [],
  };
}
