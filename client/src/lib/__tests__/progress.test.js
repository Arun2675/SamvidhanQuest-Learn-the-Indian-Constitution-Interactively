import { describe, it, expect } from 'vitest';
import {
  dateKey,
  defaultProgress,
  displayedStreak,
  isLevelUnlocked,
  normaliseProgress,
  recordAttempt,
  unlockedCount,
  updateStreak,
} from '../progress.js';

const IDS = ['a', 'b', 'c'];
const withBest = (scores) => ({
  ...defaultProgress(),
  levels: Object.fromEntries(Object.entries(scores).map(([id, s]) => [id, { bestScore: s, attempts: 1, passed: s >= 60 }])),
});

describe('isLevelUnlocked', () => {
  it('always unlocks the first level', () => {
    expect(isLevelUnlocked(IDS, defaultProgress(), 0)).toBe(true);
  });
  it('locks a level until the previous one scores 60%+', () => {
    expect(isLevelUnlocked(IDS, defaultProgress(), 1)).toBe(false);
    expect(isLevelUnlocked(IDS, withBest({ a: 50 }), 1)).toBe(false);
    expect(isLevelUnlocked(IDS, withBest({ a: 60 }), 1)).toBe(true);
  });
  it('only looks at the immediately previous level', () => {
    expect(isLevelUnlocked(IDS, withBest({ a: 90 }), 2)).toBe(false);
    expect(isLevelUnlocked(IDS, withBest({ a: 90, b: 70 }), 2)).toBe(true);
  });
  it('rejects out-of-range indexes', () => {
    expect(isLevelUnlocked(IDS, withBest({ a: 90, b: 90, c: 90 }), 3)).toBe(false);
  });
  it('counts unlocked levels', () => {
    expect(unlockedCount(IDS, withBest({ a: 80 }))).toBe(2);
  });
});

describe('recordAttempt', () => {
  const date = new Date(2026, 0, 10);

  it('records score, XP, first-pass bonus and unlocks the next level', () => {
    const { progress, percent, xpGained, firstPass, passed } = recordAttempt(defaultProgress(), {
      levelId: 'a', correct: 7, total: 10, date,
    });
    expect(percent).toBe(70);
    expect(passed).toBe(true);
    expect(firstPass).toBe(true);
    expect(xpGained).toBe(120);
    expect(progress.xp).toBe(120);
    expect(progress.levels.a).toMatchObject({ bestScore: 70, attempts: 1, passed: true });
    expect(isLevelUnlocked(IDS, progress, 1)).toBe(true);
    expect(progress.totals).toEqual({ correct: 7, answered: 10 });
  });

  it('keeps the best score and gives the first-pass bonus only once', () => {
    let p = recordAttempt(defaultProgress(), { levelId: 'a', correct: 8, total: 10, date }).progress;
    const second = recordAttempt(p, { levelId: 'a', correct: 6, total: 10, date });
    p = second.progress;
    expect(second.firstPass).toBe(false);
    expect(second.xpGained).toBe(60);
    expect(p.levels.a.bestScore).toBe(80);
    expect(p.levels.a.attempts).toBe(2);
  });

  it('a failing attempt does not unlock the next level', () => {
    const { progress, firstPass } = recordAttempt(defaultProgress(), { levelId: 'a', correct: 5, total: 10, date });
    expect(firstPass).toBe(false);
    expect(progress.levels.a.passed).toBe(false);
    expect(isLevelUnlocked(IDS, progress, 1)).toBe(false);
  });

  it('bonus rounds earn XP but do not change the unlock score', () => {
    const { progress, xpGained } = recordAttempt(defaultProgress(), {
      levelId: 'a', correct: 5, total: 5, kind: 'bonus', date,
    });
    expect(xpGained).toBe(75);
    expect(progress.levels.a.bonusBest).toBe(100);
    expect(progress.levels.a.bestScore).toBe(0);
    expect(isLevelUnlocked(IDS, progress, 1)).toBe(false);
  });

  it('does not mutate the input', () => {
    const start = defaultProgress();
    recordAttempt(start, { levelId: 'a', correct: 9, total: 10, date });
    expect(start).toEqual(defaultProgress());
  });
});

describe('streaks', () => {
  it('starts at 1, grows on consecutive days and resets after a gap', () => {
    let s = updateStreak(undefined, '2026-01-01');
    expect(s).toEqual({ current: 1, best: 1, lastActive: '2026-01-01' });
    s = updateStreak(s, '2026-01-01');
    expect(s.current).toBe(1);
    s = updateStreak(s, '2026-01-02');
    s = updateStreak(s, '2026-01-03');
    expect(s.current).toBe(3);
    s = updateStreak(s, '2026-01-06');
    expect(s).toEqual({ current: 1, best: 3, lastActive: '2026-01-06' });
  });
  it('works across month boundaries', () => {
    expect(updateStreak({ current: 4, best: 4, lastActive: '2026-01-31' }, '2026-02-01').current).toBe(5);
  });
  it('shows 0 once a day has been missed', () => {
    const s = { current: 5, best: 5, lastActive: '2026-03-01' };
    expect(displayedStreak(s, '2026-03-02')).toBe(5);
    expect(displayedStreak(s, '2026-03-03')).toBe(0);
    expect(displayedStreak(null, '2026-03-03')).toBe(0);
  });
  it('formats local dates', () => {
    expect(dateKey(new Date(2026, 8, 5))).toBe('2026-09-05');
  });
});

describe('normaliseProgress', () => {
  it('fills missing fields from defaults', () => {
    const p = normaliseProgress({ xp: 40 });
    expect(p.xp).toBe(40);
    expect(p.streak.current).toBe(0);
    expect(p.history).toEqual([]);
  });
  it('returns defaults for garbage', () => {
    expect(normaliseProgress('nope')).toEqual(defaultProgress());
  });
});
