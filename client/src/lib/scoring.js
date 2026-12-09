export const PASS_PERCENT = 60;
export const XP_PER_CORRECT = 10;
export const XP_PER_BONUS_CORRECT = 15;
export const XP_FIRST_PASS_BONUS = 50;

/** Percentage score rounded to a whole number. 0 when nothing was answered. */
export function scorePercent(correct, total) {
  if (!Number.isFinite(correct) || !Number.isFinite(total) || total <= 0) return 0;
  const clamped = Math.min(Math.max(correct, 0), total);
  return Math.round((clamped / total) * 100);
}

export function isPassing(percent, threshold = PASS_PERCENT) {
  return percent >= threshold;
}

/**
 * XP earned for one quiz attempt.
 * @param {{correct:number, kind?:'quiz'|'bonus', firstPass?:boolean}} attempt
 */
export function xpForAttempt({ correct, kind = 'quiz', firstPass = false }) {
  const perCorrect = kind === 'bonus' ? XP_PER_BONUS_CORRECT : XP_PER_CORRECT;
  return Math.max(0, correct) * perCorrect + (firstPass ? XP_FIRST_PASS_BONUS : 0);
}

/** Badge tier for a level's best score, or null if the level is not passed. */
export function badgeFor(bestPercent) {
  if (bestPercent >= 90) return 'gold';
  if (bestPercent >= 75) return 'silver';
  if (bestPercent >= PASS_PERCENT) return 'bronze';
  return null;
}

/** Rank title from total XP. */
export function rankFor(xp) {
  if (xp >= 1500) return 'Constitutional Expert';
  if (xp >= 800) return 'Senior Advocate';
  if (xp >= 350) return 'Advocate';
  if (xp >= 100) return 'Law Student';
  return 'Citizen';
}
