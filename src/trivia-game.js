export const triviaCategories = [
  { id: 'lore', label: 'Lore', icon: 'scroll' },
  { id: 'places', label: 'Places & maps', icon: 'telescope' },
  { id: 'bosses', label: 'Bosses', icon: 'skull' },
  { id: 'abilities', label: 'Abilities', icon: 'flame' },
  { id: 'characters', label: 'Characters', icon: 'shield' },
  { id: 'cosmos', label: 'Cosmos', icon: 'orb' },
];

export const triviaDifficulties = [
  { id: 'easy', title: 'Tavern Regular', label: 'Easy', description: 'Famous faces and familiar places.' },
  { id: 'medium', title: 'Lorekeeper', label: 'Medium', description: 'Campaigns, encounters, and old rivalries.' },
  { id: 'hard', title: 'Loremaster', label: 'Hard', description: 'Deep lore and details from across the eras.' },
];

function newRun() {
  return { seals: [], answered: [], attempts: 0, hints: 0 };
}

export function restoreTriviaProgress(saved, questions) {
  const validCategory = category => triviaCategories.some(({ id }) => id === category);
  const difficulty = triviaDifficulties.some(({ id }) => id === saved?.difficulty) ? saved.difficulty : 'easy';
  const runs = Object.fromEntries(triviaDifficulties.map(({ id }) => {
    const oldRun = saved?.runs?.[id];
    const run = newRun();
    if (Array.isArray(oldRun?.seals)) {
      run.seals = [...new Set(oldRun.seals.filter(validCategory))];
    }
    if (Array.isArray(oldRun?.answered)) {
      const ids = new Set(questions.filter(question => question.difficulty === id).map(question => question.id));
      run.answered = [...new Set(oldRun.answered.filter(questionId => ids.has(questionId)))];
    }
    if (Number.isSafeInteger(oldRun?.attempts)) run.attempts = Math.max(run.seals.length, oldRun.attempts);
    else run.attempts = run.seals.length;
    if (Number.isSafeInteger(oldRun?.hints)) run.hints = Math.min(run.attempts, Math.max(0, oldRun.hints));
    return [id, run];
  }));
  return { difficulty, runs };
}

export function resetTriviaRun(progress) {
  progress.runs[progress.difficulty] = newRun();
}

export function drawTriviaQuestion(questions, run, difficulty, category, random = Math.random) {
  const deck = questions.filter(question => question.category === category && question.difficulty === difficulty);
  const seen = new Set(run.answered);
  const unused = deck.filter(question => !seen.has(question.id));
  if (unused.length) return unused[Math.floor(random() * unused.length)];
  if (deck.length < 2) return deck[0];

  const ids = new Set(deck.map(question => question.id));
  const last = run.answered.findLast(id => ids.has(id));
  const next = deck.filter(question => question.id !== last);
  return next[Math.floor(random() * next.length)];
}

export function shuffledOptionOrder(length, random = Math.random) {
  const order = Array.from({ length }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}

export function recordTriviaAnswer(questions, run, question, option, usedHint) {
  const deckIds = questions.filter(entry => entry.category === question.category && entry.difficulty === question.difficulty)
    .map(entry => entry.id);
  if (deckIds.every(id => run.answered.includes(id))) {
    run.answered = run.answered.filter(id => !deckIds.includes(id));
  }
  run.answered.push(question.id);
  run.attempts += 1;
  if (usedHint) run.hints += 1;

  const correct = option === question.answer;
  if (correct && !run.seals.includes(question.category)) run.seals.push(question.category);
  return correct;
}
