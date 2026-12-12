import assert from 'node:assert/strict';
import test from 'node:test';
import { renderTriviaPage } from '../scripts/trivia-page.js';
import { faqPath, triviaPath } from '../src/library-paths.js';
import { canonicalModelEntries } from '../src/model-slugs.js';
import { canonicalSocialEntries, socialPath } from '../src/social-catalog.js';
import {
  buildDailyTriviaDeck,
  dailyTriviaOptionOrder,
  dailyTriviaShareText,
  drawDailyTriviaQuestion,
  drawNextTriviaQuestion,
  recordDailyTriviaAnswer,
  drawTriviaQuestion,
  recordTriviaAnswer,
  resetTriviaRun,
  resolveTriviaDailyDate,
  restoreDailyTriviaRun,
  restoreTriviaProgress,
  shuffledOptionOrder,
  triviaDayKey,
  triviaCategories,
  triviaDifficulties,
} from '../src/trivia-game.js';
import { bossQuestions } from '../src/trivia-questions-bosses.js';
import { loreQuestions } from '../src/trivia-questions-lore.js';
import { placeQuestions } from '../src/trivia-questions-places.js';

const questions = [...loreQuestions, ...placeQuestions, ...bossQuestions];
const origin = 'https://atlas.example';
const first = () => 0;

test('each difficulty has three questions per category with unique choices and internal destinations', () => {
  const paths = new Set([
    faqPath,
    ...canonicalSocialEntries().map(socialPath),
    ...canonicalModelEntries.map(entry => `/models/${entry.slug}/`),
  ]);
  assert.equal(questions.length, 54);
  assert.equal(new Set(questions.map(question => question.id)).size, questions.length);
  for (const { id: category } of triviaCategories) {
    for (const { id: difficulty } of triviaDifficulties) {
      assert.equal(questions.filter(entry => entry.category === category && entry.difficulty === difficulty).length, 3);
    }
  }
  for (const { id, question, options, answer, clue, explanation, explore, ...rest } of questions) {
    assert.ok(question && clue && explanation, id);
    assert.equal(options.length, 4, id);
    assert.equal(new Set(options).size, 4, id);
    assert.ok(Number.isInteger(answer) && options[answer], id);
    const linked = new URL(explore.path, origin);
    assert.equal(linked.origin, origin, id);
    assert.ok(paths.has(linked.pathname), explore.path);
    assert.deepEqual(Object.keys(rest).sort(), ['category', 'difficulty'], id);
  }
});

test('questions cycle without repeats or an immediate repeat when a deck is exhausted', () => {
  const run = restoreTriviaProgress(null, questions).runs.easy;
  const draws = [];
  for (let draw = 0; draw < 4; draw += 1) {
    const question = drawTriviaQuestion(questions, run, 'easy', 'places', first);
    draws.push(question.id);
    assert.equal(recordTriviaAnswer(questions, run, question, (question.answer + 1) % 4), false);
  }
  assert.equal(new Set(draws.slice(0, 3)).size, 3);
  assert.notEqual(draws[2], draws[3]);
  assert.deepEqual(run.answered, [draws[3]]);
  assert.deepEqual(run.seals, []);
  assert.equal(run.attempts, 4);
});

test('difficulty progress survives reload and replay resets only the selected difficulty', () => {
  const progress = restoreTriviaProgress(null, questions);
  const easy = drawTriviaQuestion(questions, progress.runs.easy, 'easy', 'lore', first);
  const hard = drawTriviaQuestion(questions, progress.runs.hard, 'hard', 'bosses', first);
  assert.deepEqual(shuffledOptionOrder(easy.options.length, first), [1, 2, 3, 0]);
  progress.runs.hard.pending[hard.category].hinted = true;
  assert.equal(recordTriviaAnswer(questions, progress.runs.easy, easy, easy.answer), true);
  assert.equal(recordTriviaAnswer(questions, progress.runs.hard, hard, hard.answer), true);
  progress.difficulty = 'hard';
  const restored = restoreTriviaProgress(JSON.parse(JSON.stringify(progress)), questions);
  assert.deepEqual(restored, progress);
  resetTriviaRun(restored);
  assert.deepEqual(restored.runs.easy.seals, ['lore']);
  assert.deepEqual(restored.runs.hard, { seals: [], answered: [], pending: {}, attempts: 0, hints: 0 });
});

test('switching categories or reloading preserves any unanswered question', () => {
  const progress = restoreTriviaProgress(null, questions);
  const initial = drawTriviaQuestion(questions, progress.runs.easy, 'easy', 'lore', first);
  progress.runs.easy.pending.lore.hinted = true;
  drawTriviaQuestion(questions, progress.runs.easy, 'easy', 'bosses', first);
  const restored = restoreTriviaProgress(JSON.parse(JSON.stringify(progress)), questions);
  const reopened = drawTriviaQuestion(questions, restored.runs.easy, 'easy', 'lore', () => .9);
  assert.equal(reopened.id, initial.id);
  assert.equal(restored.runs.easy.attempts, 0);
  recordTriviaAnswer(questions, restored.runs.easy, reopened, reopened.answer);
  assert.equal(restored.runs.easy.hints, 1);
});

test('the shared deck resumes unanswered cards and draws from remaining categories', () => {
  const progress = restoreTriviaProgress(null, questions);
  const run = progress.runs.easy;
  const initial = drawNextTriviaQuestion(questions, run, 'easy', { random: first });
  assert.equal(initial.category, 'lore');
  assert.equal(drawNextTriviaQuestion(questions, run, 'easy', { random: () => .9 }), initial);

  recordTriviaAnswer(questions, run, initial, (initial.answer + 1) % 4);
  const next = drawNextTriviaQuestion(questions, run, 'easy', {
    previousCategory: initial.category,
    random: first,
  });
  assert.equal(next.category, 'places');
  recordTriviaAnswer(questions, run, next, next.answer);

  for (let draw = 0; draw < 5; draw += 1) {
    const current = drawNextTriviaQuestion(questions, run, 'easy', { random: first });
    assert.ok(!run.seals.includes(current.category));
    recordTriviaAnswer(questions, run, current, current.answer);
  }
  assert.equal(run.seals.length, 6);
  assert.equal(drawNextTriviaQuestion(questions, run, 'easy', { random: first }), undefined);
});

test('the static landing explains the game and names all three difficulty controls', () => {
  const page = renderTriviaPage(origin);
  assert.ok(page.includes(`rel="canonical" href="${origin}${triviaPath}"`));
  assert.ok(page.includes(`property="og:image" content="${origin}/social/trivia.png"`));
  assert.ok(page.includes('class="site-masthead"'));
  assert.ok(page.includes('WoWCosmos <span>Trivia</span>'));
  assert.match(page, /data-trivia-daily[^>]*>Daily Draw/);
  assert.match(page, /data-trivia-share\s+hidden>Copy result/);
  for (const { id, title, label } of triviaDifficulties) {
    assert.ok(page.includes(`name="trivia-difficulty" value="${id}"`));
    assert.ok(page.includes(`<strong>${title}</strong>`));
    assert.ok(page.includes(`<span>${label}</span>`));
  }
  assert.equal([...page.matchAll(/<button[^>]*data-trivia-draw[\s>]/g)].length, 1);
  assert.equal([...page.matchAll(/<template data-trivia-face=/g)].length, 6);
  assert.doesNotMatch(page, /<button[^>]*data-category=|data-trivia-source/);
});


test('the Daily Draw is keyed to UTC and preserves a fixed six-category question set', () => {
  const day = triviaDayKey(new Date('2026-12-13T00:30:00+01:00'));
  assert.equal(day, '2026-12-12');
  assert.equal(resolveTriviaDailyDate('today', day), day);
  assert.equal(resolveTriviaDailyDate('2026-12-10', day), '2026-12-10');
  assert.equal(resolveTriviaDailyDate('2026-12-13', day), '');
  assert.equal(resolveTriviaDailyDate('2026-11-31', day), '');
  assert.equal(resolveTriviaDailyDate('12/10/2026', day), '');

  const deck = buildDailyTriviaDeck(questions, day);
  assert.deepEqual(new Set(deck.map(question => question.category)), new Set(triviaCategories.map(({ id }) => id)));
  assert.ok(deck.every(question => question.difficulty === 'medium'));
  assert.deepEqual(buildDailyTriviaDeck([...questions].reverse(), day), deck);
  assert.deepEqual(buildDailyTriviaDeck([{ ...questions[0], id: 'undated-new-card', difficulty: 'medium' }, ...questions], day), deck);
  assert.notDeepEqual(buildDailyTriviaDeck(questions, '2026-12-13'), deck);
  for (const question of deck) {
    const order = dailyTriviaOptionOrder(question, day);
    assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
    assert.deepEqual(dailyTriviaOptionOrder(question, day), order);
  }
});

test('Daily Draw resumes a hinted card, counts misses, and shares a spoiler-safe result', () => {
  const day = '2026-12-12';
  const deck = buildDailyTriviaDeck(questions, day);
  const initial = restoreDailyTriviaRun(null, deck);
  const first = drawDailyTriviaQuestion(deck, initial);
  assert.equal(recordDailyTriviaAnswer(deck, initial, first, 8), null);
  assert.equal(recordDailyTriviaAnswer(deck, initial, first, first.answer), true);
  assert.equal(recordDailyTriviaAnswer(deck, initial, first, first.answer), null);
  const second = drawDailyTriviaQuestion(deck, initial);
  initial.pending[second.category].hinted = true;

  const restored = restoreDailyTriviaRun(JSON.parse(JSON.stringify(initial)), deck);
  assert.deepEqual(restored, initial);
  assert.equal(drawDailyTriviaQuestion(deck, restored), second);
  while (restored.attempts < deck.length) {
    const question = drawDailyTriviaQuestion(deck, restored);
    assert.equal(recordDailyTriviaAnswer(deck, restored, question, (question.answer + 1) % 4), false);
  }
  assert.equal(restored.attempts, 6);
  assert.equal(restored.hints, 1);
  assert.equal(restored.seals.length, 1);
  assert.equal(drawDailyTriviaQuestion(deck, restored), undefined);

  const url = `${origin}${triviaPath}?daily=${day}#trivia-game`;
  const shared = dailyTriviaShareText(day, deck, restored, url);
  assert.match(shared, /1\/6 seals 🟩🟥🟥🟥🟥🟥/);
  assert.ok(shared.endsWith(url));
  for (const question of deck) {
    assert.ok(!shared.includes(question.question));
    assert.ok(!shared.includes(question.options[question.answer]));
  }
});
