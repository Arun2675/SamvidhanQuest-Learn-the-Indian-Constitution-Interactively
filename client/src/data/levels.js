import content from './content.json';

export const LEVELS = content.levels;
export const LEVEL_IDS = LEVELS.map((l) => l.id);
export const QUESTIONS_PER_QUIZ = 10;

export const levelIndex = (id) => LEVEL_IDS.indexOf(id);
export const getLevel = (id) => LEVELS.find((l) => l.id === id);
