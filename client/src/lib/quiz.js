/** Fisher-Yates shuffle that returns a new array. `rng` is injectable for tests. */
export function shuffle(items, rng = Math.random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Shuffle a question's options while keeping track of the correct answer. */
export function shuffleOptions(question, rng = Math.random) {
  const order = shuffle(
    question.options.map((_, i) => i),
    rng,
  );
  return {
    ...question,
    options: order.map((i) => question.options[i]),
    answerIndex: order.indexOf(question.answerIndex),
  };
}

/** Pick `count` random questions from the bank, each with shuffled options. */
export function pickQuestions(bank, count = 10, rng = Math.random) {
  return shuffle(bank, rng)
    .slice(0, Math.min(count, bank.length))
    .map((q) => shuffleOptions(q, rng));
}
