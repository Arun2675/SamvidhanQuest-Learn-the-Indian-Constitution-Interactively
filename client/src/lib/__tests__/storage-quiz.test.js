import { describe, it, expect } from 'vitest';
import { PROGRESS_KEY, loadProgress, saveProgress, loadTheme } from '../storage.js';
import { defaultProgress } from '../progress.js';
import { pickQuestions, shuffle, shuffleOptions } from '../quiz.js';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}
const throwingStorage = {
  getItem() { throw new Error('denied'); },
  setItem() { throw new Error('quota'); },
  removeItem() { throw new Error('denied'); },
};

describe('storage', () => {
  it('round-trips progress', () => {
    const s = memoryStorage();
    const p = { ...defaultProgress(), xp: 99 };
    expect(saveProgress(p, s)).toBe(true);
    expect(loadProgress(s).xp).toBe(99);
  });
  it('falls back to defaults on corrupt JSON', () => {
    const s = memoryStorage();
    s.setItem(PROGRESS_KEY, '{not json');
    expect(loadProgress(s)).toEqual(defaultProgress());
  });
  it('never throws when storage is unavailable', () => {
    expect(loadProgress(throwingStorage)).toEqual(defaultProgress());
    expect(saveProgress(defaultProgress(), throwingStorage)).toBe(false);
    expect(loadTheme(throwingStorage)).toBeNull();
  });
});

// Deterministic RNG for repeatable shuffles.
function seeded(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

describe('quiz helpers', () => {
  it('shuffle keeps every item and does not mutate the input', () => {
    const input = [1, 2, 3, 4, 5, 6];
    const out = shuffle(input, seeded(7));
    expect([...out].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('shuffleOptions keeps the correct answer correct', () => {
    const q = { question: 'Q', options: ['A', 'B', 'C', 'D'], answerIndex: 2 };
    for (let seed = 1; seed < 30; seed += 1) {
      const s = shuffleOptions(q, seeded(seed));
      expect(s.options[s.answerIndex]).toBe('C');
    }
  });
  it('pickQuestions returns unique questions up to the bank size', () => {
    const bank = Array.from({ length: 15 }, (_, i) => ({ id: `q${i}`, options: ['a', 'b', 'c', 'd'], answerIndex: 0 }));
    const picked = pickQuestions(bank, 10, seeded(3));
    expect(picked).toHaveLength(10);
    expect(new Set(picked.map((q) => q.id)).size).toBe(10);
    expect(pickQuestions(bank.slice(0, 4), 10)).toHaveLength(4);
  });
});
