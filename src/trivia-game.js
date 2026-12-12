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
  return { seals: [], answered: [], pending: {}, attempts: 0, hints: 0 };
}

export function restoreTriviaProgress(saved, questions) {
  const categories = new Set(triviaCategories.map(({ id }) => id));
  const difficulty = triviaDifficulties.some(({ id }) => id === saved?.difficulty) ? saved.difficulty : 'easy';
  const runs = Object.fromEntries(triviaDifficulties.map(({ id }) => {
    const oldRun = saved?.runs?.[id];
    const run = newRun();
    if (Array.isArray(oldRun?.seals)) {
      run.seals = [...new Set(oldRun.seals.filter(category => categories.has(category)))];
    }
    if (Array.isArray(oldRun?.answered)) {
      const ids = new Set(questions.filter(question => question.difficulty === id).map(question => question.id));
      run.answered = [...new Set(oldRun.answered.filter(questionId => ids.has(questionId)))];
    }
    if (Number.isSafeInteger(oldRun?.attempts)) run.attempts = Math.max(run.seals.length, oldRun.attempts);
    else run.attempts = run.seals.length;
    if (Number.isSafeInteger(oldRun?.hints)) run.hints = Math.min(run.attempts, Math.max(0, oldRun.hints));
    for (const category of categories) {
      const savedQuestion = oldRun?.pending?.[category];
      const pending = typeof savedQuestion === 'string' ? savedQuestion : savedQuestion?.id;
      if (pending && !run.seals.includes(category) &&
          questions.some(question => question.id === pending && question.category === category && question.difficulty === id)) {
        run.pending[category] = { id: pending, hinted: savedQuestion?.hinted === true };
      }
    }
    return [id, run];
  }));
  return { difficulty, runs };
}

export function resetTriviaRun(progress) {
  progress.runs[progress.difficulty] = newRun();
}

export function drawTriviaQuestion(questions, run, difficulty, category, random = Math.random) {
  const deck = questions.filter(question => question.category === category && question.difficulty === difficulty);
  const pending = deck.find(question => question.id === run.pending[category]?.id);
  if (pending) return pending;
  const seen = new Set(run.answered);
  let choices = deck.filter(question => !seen.has(question.id));
  if (!choices.length && deck.length > 1) {
    const ids = new Set(deck.map(question => question.id));
    const last = run.answered.findLast(id => ids.has(id));
    choices = deck.filter(question => question.id !== last);
  }

  const question = choices[Math.floor(random() * choices.length)] || deck[0];
  if (question) run.pending[category] = { id: question.id, hinted: false };
  return question;
}

export function drawNextTriviaQuestion(questions, run, difficulty, { previousCategory, random = Math.random } = {}) {
  const available = triviaCategories.map(({ id }) => id).filter(category =>
    !run.seals.includes(category) && questions.some(question => question.category === category && question.difficulty === difficulty));
  const pending = available.find(category => run.pending[category]);
  const choices = available.length > 1 ? available.filter(category => category !== previousCategory) : available;
  const category = pending ?? choices[Math.floor(random() * choices.length)];
  if (category) return drawTriviaQuestion(questions, run, difficulty, category, random);
}

export function shuffledOptionOrder(length, random = Math.random) {
  const order = Array.from({ length }, (_, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}

export function recordTriviaAnswer(questions, run, question, option) {
  const deckIds = questions.filter(entry => entry.category === question.category && entry.difficulty === question.difficulty)
    .map(entry => entry.id);
  if (deckIds.every(id => run.answered.includes(id))) {
    run.answered = run.answered.filter(id => !deckIds.includes(id));
  }
  run.answered.push(question.id);
  if (run.pending[question.category]?.hinted) run.hints += 1;
  delete run.pending[question.category];
  run.attempts += 1;

  const correct = option === question.answer;
  if (correct && !run.seals.includes(question.category)) run.seals.push(question.category);
  return correct;
}

export const triviaDailyDifficulty = 'medium';

// This pool stays fixed so adding a free-play question cannot change an earlier draw.
const dailyQuestionIds = new Set([
  'lore-retrieved-dragon-soul', 'lore-first-well-ruin', 'lore-worldsoul-azerite',
  'places-dark-portal-azeroth', 'places-city-of-threads', 'places-shattrath-zone',
  'ulduar-prisoner', 'nielas-aran-raid', 'throne-of-thunder-emperor',
  'death-knight-pull', 'druid-battle-resurrection', 'hunter-redirect-threat',
  'characters-chromie-dragon-name', 'characters-anduin-original-age', 'characters-arthas-sister',
  'cosmos-ethereals-homeworld', 'cosmos-void-elf-refuge', 'cosmos-argus-expedition-ship',
]);

export function triviaDayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function resolveTriviaDailyDate(value, today = triviaDayKey()) {
  if (value === 'today') return today;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return '';
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && triviaDayKey(date) === value ? value : '';
}

function dailyRandom(key) {
  let state = 2166136261;
  for (const letter of key) state = Math.imul(state ^ letter.charCodeAt(0), 16777619);
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function buildDailyTriviaDeck(questions, day) {
  const random = dailyRandom(`daily-v1:${day}`);
  return shuffledOptionOrder(triviaCategories.length, random).flatMap(index => {
    const category = triviaCategories[index].id;
    const pool = questions.filter(question => question.category === category &&
      question.difficulty === triviaDailyDifficulty && dailyQuestionIds.has(question.id))
      .sort((left, right) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
    return pool.length ? [pool[Math.floor(random() * pool.length)]] : [];
  });
}

export function dailyTriviaOptionOrder(question, day) {
  return shuffledOptionOrder(question.options.length, dailyRandom(`daily-v1:${day}:${question.id}`));
}

export function drawDailyTriviaQuestion(deck, run) {
  const question = deck[run.attempts];
  if (question) run.pending[question.category] ??= { id: question.id, hinted: false };
  return question;
}

export function recordDailyTriviaAnswer(deck, run, question, option) {
  if (!question || deck[run.attempts] !== question || !Number.isInteger(option) || option < 0 || option >= question.options.length) return null;
  run.answers.push({ id: question.id, option, hinted: run.pending[question.category]?.hinted === true });
  return recordTriviaAnswer(deck, run, question, option);
}

export function restoreDailyTriviaRun(saved, deck) {
  const run = { ...newRun(), answers: [] };
  for (const answer of Array.isArray(saved?.answers) ? saved.answers : []) {
    const question = deck[run.attempts];
    if (!question || answer?.id !== question.id || !Number.isInteger(answer.option) ||
        answer.option < 0 || answer.option >= question.options.length) break;
    drawDailyTriviaQuestion(deck, run);
    run.pending[question.category].hinted = answer.hinted === true;
    recordDailyTriviaAnswer(deck, run, question, answer.option);
  }
  const next = deck[run.attempts];
  const pending = next && saved?.pending?.[next.category];
  if (next && pending?.id === next.id) {
    run.pending[next.category] = { id: next.id, hinted: pending.hinted === true };
  }
  return run;
}

export function dailyTriviaShareText(day, deck, run, challengeURL) {
  const symbols = deck.map(({ category }) => run.seals.includes(category) ? '🟩' : '🟥').join('');
  return [
    `WoWCosmos Trivia · Daily Draw · ${day}`,
    `${run.seals.length}/${deck.length} seals ${symbols}`,
    challengeURL,
  ].join('\n');
}
