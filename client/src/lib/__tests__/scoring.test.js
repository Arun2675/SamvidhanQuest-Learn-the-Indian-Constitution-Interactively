import { describe, it, expect } from 'vitest';
import { badgeFor, isPassing, rankFor, scorePercent, xpForAttempt } from '../scoring.js';

describe('scorePercent', () => {
  it('rounds to a whole percentage', () => {
    expect(scorePercent(7, 10)).toBe(70);
    expect(scorePercent(2, 3)).toBe(67);
    expect(scorePercent(10, 10)).toBe(100);
  });
  it('handles zero / invalid totals and clamps out-of-range values', () => {
    expect(scorePercent(0, 0)).toBe(0);
    expect(scorePercent(5, -1)).toBe(0);
    expect(scorePercent(Number.NaN, 10)).toBe(0);
    expect(scorePercent(12, 10)).toBe(100);
    expect(scorePercent(-3, 10)).toBe(0);
  });
});

describe('isPassing', () => {
  it('passes at exactly 60%', () => {
    expect(isPassing(60)).toBe(true);
    expect(isPassing(59)).toBe(false);
  });
  it('supports a custom threshold', () => {
    expect(isPassing(70, 80)).toBe(false);
  });
});

describe('xpForAttempt', () => {
  it('gives 10 XP per correct quiz answer', () => {
    expect(xpForAttempt({ correct: 7 })).toBe(70);
  });
  it('adds a first-pass bonus', () => {
    expect(xpForAttempt({ correct: 6, firstPass: true })).toBe(110);
  });
  it('gives 15 XP per correct bonus-round answer', () => {
    expect(xpForAttempt({ correct: 4, kind: 'bonus' })).toBe(60);
  });
  it('never goes negative', () => {
    expect(xpForAttempt({ correct: -2 })).toBe(0);
  });
});

describe('badgeFor', () => {
  it('maps best scores to badge tiers', () => {
    expect(badgeFor(100)).toBe('gold');
    expect(badgeFor(90)).toBe('gold');
    expect(badgeFor(80)).toBe('silver');
    expect(badgeFor(60)).toBe('bronze');
    expect(badgeFor(50)).toBeNull();
  });
});

describe('rankFor', () => {
  it('increases with XP', () => {
    expect(rankFor(0)).toBe('Citizen');
    expect(rankFor(100)).toBe('Law Student');
    expect(rankFor(2000)).toBe('Constitutional Expert');
  });
});
