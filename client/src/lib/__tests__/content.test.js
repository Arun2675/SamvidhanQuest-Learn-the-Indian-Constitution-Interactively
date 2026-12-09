import { describe, it, expect } from 'vitest';
import content from '../../data/content.json';

const wordCount = (s) => s.trim().split(/\s+/).length;

describe('content.json', () => {
  it('has the 8 levels in order', () => {
    expect(content.levels.map((l) => l.id)).toEqual([
      'preamble', 'parts', 'fr', 'dpsp', 'duties', 'union', 'state', 'amendments',
    ]);
  });

  for (const level of content.levels) {
    describe(level.title, () => {
      it('has lesson cards under 120 words', () => {
        expect(level.lessons.length).toBeGreaterThanOrEqual(3);
        for (const lesson of level.lessons) {
          expect(lesson.title).toBeTruthy();
          expect(wordCount(lesson.body), lesson.title).toBeLessThan(120);
        }
      });

      it('has at least 15 well-formed questions with unique ids', () => {
        expect(level.questions.length).toBeGreaterThanOrEqual(15);
        const ids = new Set();
        for (const q of level.questions) {
          expect(ids.has(q.id), q.id).toBe(false);
          ids.add(q.id);
          expect(q.options, q.id).toHaveLength(4);
          expect(new Set(q.options).size, q.id).toBe(4);
          expect(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < 4, q.id).toBe(true);
          expect(q.explanation, q.id).toBeTruthy();
        }
      });
    });
  }
});
