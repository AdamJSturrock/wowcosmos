import {
  buildDailyTriviaDeck,
  dailyTriviaOptionOrder,
  dailyTriviaShareText,
  drawDailyTriviaQuestion,
  drawNextTriviaQuestion,
  recordDailyTriviaAnswer,
  recordTriviaAnswer,
  resetTriviaRun,
  resolveTriviaDailyDate,
  restoreDailyTriviaRun,
  restoreTriviaProgress,
  shuffledOptionOrder,
  triviaCategories,
  triviaDailyDifficulty,
  triviaDifficulties,
} from './trivia-game.js';
import { createCardSound, enableCardTilt, finishCardDeal, playCardDeal, playSealBurst } from './trivia-effects.js';
import { bossQuestions } from './trivia-questions-bosses.js';
import { loreQuestions } from './trivia-questions-lore.js';
import { placeQuestions } from './trivia-questions-places.js';

const questions = [...loreQuestions, ...placeQuestions, ...bossQuestions];
const storageKey = 'wowcosmos-trivia-v1';
const dailyStoragePrefix = 'wowcosmos-trivia-daily-v1:';
const dailyDateFormat = new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const root = document.querySelector('[data-trivia]');

function readProgress(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

function saveProgress(key, progress) {
  try {
    window.localStorage.setItem(key, JSON.stringify(progress));
  } catch {
    // A browser that blocks storage can still play a complete run.
  }
}

function makeOption(question, index, position) {
  const button = document.createElement('button');
  button.className = 'trivia-option';
  button.type = 'button';
  button.dataset.answer = String(index);
  const letter = document.createElement('span');
  letter.className = 'trivia-option-letter';
  letter.setAttribute('aria-hidden', 'true');
  letter.textContent = 'ABCD'[position];
  const label = document.createElement('span');
  label.className = 'trivia-option-label';
  label.textContent = question.options[index];
  const mark = document.createElement('span');
  mark.className = 'trivia-option-mark';
  mark.setAttribute('aria-hidden', 'true');
  button.append(letter, label, mark);
  return button;
}

if (root) {
  const find = name => root.querySelector(`[data-trivia-${name}]`);
  const progress = restoreTriviaProgress(readProgress(storageKey), questions);
  const arena = find('arena');
  const board = find('board');
  const drawButton = find('draw');
  const deckBack = find('card-back');
  const categoryFaces = new Map([...root.querySelectorAll('template[data-trivia-face]')]
    .map(template => [template.dataset.triviaFace, template.content.firstElementChild]));
  const sealTokens = [...root.querySelectorAll('[data-trivia-seal]')];
  const difficulties = find('difficulties');
  const stage = find('question');
  const questionCard = find('question-card');
  const completePanel = find('complete');
  const options = find('options');
  const hint = find('hint');
  const hintLabel = find('hint-label');
  const clue = find('clue');
  const reveal = find('reveal');
  const backButton = find('back');
  const resultTitle = find('result-title');
  const answerStatus = find('answer-status');
  const nextCardButton = find('next-card');
  const nextTierButton = find('next-tier');
  const replayButton = find('replay');
  const modeSwitch = find('mode-switch');
  const freeButton = find('free');
  const dailyButton = find('daily');
  const shareButton = find('share');
  const shareField = find('share-field');
  const shareStatus = find('share-status');
  const dailyReview = find('daily-review');
  const playSound = createCardSound(find('sound'));
  const dailyRuns = new Map();
  let daily = null;
  let activeQuestion = null;
  let revealed = false;

  function activeRun() {
    return daily?.run ?? progress.runs[progress.difficulty];
  }

  function saveActiveRun() {
    if (daily) saveProgress(dailyStoragePrefix + daily.day, daily.run);
    else saveProgress(storageKey, progress);
  }

  function activeDifficulty() {
    return triviaDifficulties.find(({ id }) => id === (daily ? triviaDailyDifficulty : progress.difficulty));
  }

  function runComplete(run) {
    return daily ? run.attempts === daily.deck.length : run.seals.length === triviaCategories.length;
  }

  function dateLabel(day) {
    return dailyDateFormat.format(new Date(`${day}T00:00:00Z`));
  }

  function chooseMode(day, updateURL = true) {
    if (day) {
      if (!dailyRuns.has(day)) {
        const deck = buildDailyTriviaDeck(questions, day);
        if (deck.length !== triviaCategories.length) return;
        dailyRuns.set(day, { day, deck, run: restoreDailyTriviaRun(readProgress(dailyStoragePrefix + day), deck) });
      }
      daily = dailyRuns.get(day);
    } else {
      daily = null;
    }
    freeButton.setAttribute('aria-pressed', String(!daily));
    dailyButton.setAttribute('aria-pressed', String(Boolean(daily)));
    if (updateURL) {
      const url = new URL(window.location.href);
      if (daily) url.searchParams.set('daily', daily.day);
      else url.searchParams.delete('daily');
      window.history.replaceState(window.history.state, '', url);
    }
    showBoard();
  }

  function nextDifficulty() {
    return triviaDifficulties[triviaDifficulties.indexOf(activeDifficulty()) + 1];
  }

  function updateCollection(newSeal) {
    const run = activeRun();
    const seals = `${run.seals.length} of ${triviaCategories.length} seals`;
    const text = daily ? `${run.attempts} of ${daily.deck.length} cards · ${seals}` : seals;
    const status = find('progress');
    if (status.textContent !== text) status.textContent = text;
    for (const [index, { id, label }] of triviaCategories.entries()) {
      const earned = run.seals.includes(id);
      const token = sealTokens[index];
      token.dataset.earned = String(earned);
      token.dataset.new = String(id === newSeal);
      token.querySelector('[data-trivia-seal-label]').textContent = `${label}: ${earned ? 'earned' : 'unearned'}`;
    }
  }

  function showBoard() {
    activeQuestion = null;
    revealed = false;
    finishCardDeal(arena);
    delete stage.dataset.category;
    updateCollection();

    const run = activeRun();
    const complete = runComplete(run);
    stage.hidden = true;
    modeSwitch.hidden = false;
    difficulties.hidden = Boolean(daily);
    backButton.hidden = true;
    const tier = find('active-tier');
    tier.textContent = daily ? `Daily Draw · ${dateLabel(daily.day)}` : '';
    tier.hidden = !daily;
    board.hidden = complete;
    find('rules').textContent = daily
      ? 'Six cards, one per category. Everyone gets the same deck. Changes at 00:00 UTC.'
      : 'Earn one seal in each of the six categories.';
    find('draw-label').textContent = Object.keys(run.pending).length ? 'Resume card' : 'Draw a card';
    completePanel.hidden = !complete;
    shareStatus.textContent = '';
    shareField.hidden = true;
    if (complete) showResults(run);
  }

  function showResults(run) {
    const next = daily ? null : nextDifficulty();
    nextTierButton.hidden = !next;
    if (next) nextTierButton.textContent = `Play as ${next.title}`;
    replayButton.hidden = Boolean(daily);
    replayButton.className = next ? 'trivia-secondary' : 'trivia-primary';
    shareButton.hidden = !daily;
    find('victory-emblem').hidden = Boolean(daily && run.seals.length !== daily.deck.length);
    find('complete-title').textContent = daily ? 'Daily Draw complete' : 'Constellation complete';
    find('completed-tier').textContent = daily ? dateLabel(daily.day) : activeDifficulty().title;
    find('result-seals').textContent = `${run.seals.length}/${triviaCategories.length}`;
    find('result-accuracy').textContent = `${Math.round(run.seals.length / run.attempts * 100)}%`;
    find('result-hints').textContent = String(run.hints);

    const missed = daily?.deck.filter(question => !run.seals.includes(question.category)) ?? [];
    dailyReview.hidden = !missed.length;
    find('missed-list').replaceChildren(...missed.map(question => {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = question.explore.path;
      link.textContent = question.explore.label;
      item.append(link);
      return item;
    }));
  }

  function showQuestion(previousCategory) {
    const previouslyFocused = document.activeElement;
    const source = stage.hidden ? deckBack : questionCard;
    const sourceBox = source.getBoundingClientRect();
    const table = arena.getBoundingClientRect();
    const origin = {
      left: sourceBox.left - table.left - arena.clientLeft,
      top: sourceBox.top - table.top - arena.clientTop,
      width: sourceBox.width,
      height: sourceBox.height,
    };
    const run = activeRun();
    const question = daily ? drawDailyTriviaQuestion(daily.deck, run)
      : drawNextTriviaQuestion(questions, run, progress.difficulty, { previousCategory });
    if (!question) return;
    const { category } = question;
    activeQuestion = question;
    revealed = false;
    saveActiveRun();

    const categoryName = triviaCategories.find(({ id }) => id === category).label;
    const heading = find('question-title');
    const face = categoryFaces.get(category).cloneNode(true);
    questionCard.dataset.category = category;
    questionCard.replaceChildren(face);
    stage.dataset.category = category;
    stage.removeAttribute('data-result');
    find('question-meta').textContent = daily ? `${categoryName} · ${run.attempts + 1}/${daily.deck.length}` : categoryName;
    heading.textContent = question.question;
    const order = daily ? dailyTriviaOptionOrder(question, daily.day) : shuffledOptionOrder(question.options.length);
    options.replaceChildren(...order.map((index, position) => makeOption(question, index, position)));
    const hinted = run.pending[category].hinted;
    hint.hidden = false;
    hint.setAttribute('aria-expanded', String(hinted));
    hintLabel.textContent = hinted ? 'Hide hint' : 'Show hint';
    clue.textContent = question.clue;
    clue.hidden = !hinted;
    reveal.hidden = true;
    resultTitle.hidden = true;
    nextCardButton.hidden = true;
    answerStatus.textContent = '';
    backButton.disabled = false;
    backButton.hidden = false;
    difficulties.hidden = true;
    modeSwitch.hidden = true;
    const tier = find('active-tier');
    tier.textContent = daily ? 'Daily Draw' : activeDifficulty().title;
    tier.hidden = false;
    board.hidden = true;
    completePanel.hidden = true;
    stage.hidden = false;
    keepGameControlsInView(heading, hint);
    playCardDeal(arena, deckBack, face, questionCard, origin, () => {
      // The player can move focus to a toolbar control while the card is flipping.
      if (document.activeElement === previouslyFocused || document.activeElement === document.body) {
        heading.focus({ preventScroll: true });
      }
    });
    playSound('draw');
  }

  function keepGameControlsInView(first, last = first) {
    const { top } = first.getBoundingClientRect();
    const { bottom } = last.getBoundingClientRect();
    const headerBottom = document.querySelector('.site-masthead')?.getBoundingClientRect().bottom ?? 0;
    if (top < headerBottom || bottom > window.innerHeight) {
      find('game').scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function returnToDeck() {
    showBoard();
    const control = completePanel.hidden ? drawButton : find('complete-title');
    keepGameControlsInView(control);
    control.focus({ preventScroll: true });
  }

  function revealAnswer(choice) {
    const question = activeQuestion;
    const chosen = Number(choice.dataset.answer);
    const run = activeRun();
    const correct = daily ? recordDailyTriviaAnswer(daily.deck, run, question, chosen)
      : recordTriviaAnswer(questions, run, question, chosen);
    if (correct === null) return;
    revealed = true;
    saveActiveRun();
    const complete = runComplete(run);
    const allSeals = run.seals.length === triviaCategories.length;
    for (const button of options.querySelectorAll('button')) {
      const index = Number(button.dataset.answer);
      if (index === question.answer || index === chosen) {
        const actual = index === question.answer;
        button.dataset.result = actual ? 'correct' : 'wrong';
        button.querySelector('.trivia-option-mark').textContent = actual ? '✓' : '×';
        button.setAttribute('aria-label', `${question.options[index]}. ${actual ? 'Correct answer' : 'Your answer'}.`);
      }
      button.setAttribute('aria-disabled', 'true');
      button.tabIndex = button === choice ? 0 : -1;
    }
    stage.dataset.result = correct ? 'correct' : 'wrong';
    resultTitle.textContent = correct ? 'Seal earned' : 'Incorrect';
    resultTitle.hidden = false;
    find('explanation').textContent = question.explanation;
    const explore = find('explore');
    explore.textContent = question.explore.label;
    explore.href = question.explore.path;
    nextCardButton.textContent = complete ? 'See your results' : 'Draw next card';
    nextCardButton.hidden = false;
    backButton.disabled = complete;
    hint.hidden = true;
    clue.hidden = true;
    reveal.hidden = false;
    updateCollection(correct ? question.category : undefined);
    finishCardDeal(arena);
    if (correct) playSealBurst(questionCard.querySelector('.trivia-card-gem'), allSeals);
    playSound(allSeals ? 'victory' : correct ? 'correct' : 'wrong');
    choice.focus({ preventScroll: true });
    const correctAnswer = question.options[question.answer];
    answerStatus.textContent = correct
      ? `${find('question-meta').textContent} seal earned. ${correctAnswer} is correct.`
      : `Incorrect. The correct answer is ${correctAnswer}.`;
  }

  freeButton.addEventListener('click', () => chooseMode(''));
  dailyButton.addEventListener('click', () => chooseMode(resolveTriviaDailyDate('today')));
  shareButton.addEventListener('click', async () => {
    if (!daily) return;
    const { day, deck, run } = daily;
    const url = new URL(window.location.pathname, window.location.origin);
    url.searchParams.set('daily', day);
    url.hash = 'trivia-game';
    const text = dailyTriviaShareText(day, deck, run, url.href);
    try {
      await navigator.clipboard.writeText(text);
      if (daily?.day === day) {
        shareField.hidden = true;
        shareStatus.textContent = 'Result copied.';
      }
    } catch {
      if (daily?.day !== day) return;
      const field = find('share-text');
      field.value = text;
      shareField.hidden = false;
      field.select();
      shareStatus.textContent = 'Copy the selected result text to share.';
    }
  });

  enableCardTilt(drawButton);
  drawButton.addEventListener('click', () => showQuestion());
  difficulties.addEventListener('change', event => {
    if (!event.target.matches('input[name="trivia-difficulty"]')) return;
    progress.difficulty = event.target.value;
    saveActiveRun();
    showBoard();
  });
  hint.addEventListener('click', () => {
    activeRun().pending[activeQuestion.category].hinted = true;
    saveActiveRun();
    clue.hidden = !clue.hidden;
    hint.setAttribute('aria-expanded', String(!clue.hidden));
    hintLabel.textContent = clue.hidden ? 'Show hint' : 'Hide hint';
  });
  options.addEventListener('click', event => {
    const option = event.target.closest('button[data-answer]');
    if (option && activeQuestion && !revealed) revealAnswer(option);
  });
  backButton.addEventListener('click', returnToDeck);
  nextCardButton.addEventListener('click', () => {
    if (runComplete(activeRun())) returnToDeck();
    else showQuestion(activeQuestion.category);
  });
  nextTierButton.addEventListener('click', () => {
    const next = nextDifficulty();
    if (!next) return;
    progress.difficulty = next.id;
    difficulties.querySelector(`input[value="${next.id}"]`).checked = true;
    saveActiveRun();
    returnToDeck();
  });
  replayButton.addEventListener('click', () => {
    if (daily) return;
    resetTriviaRun(progress);
    saveActiveRun();
    returnToDeck();
  });

  difficulties.querySelector(`input[value="${progress.difficulty}"]`).checked = true;
  const requestedDay = resolveTriviaDailyDate(new URLSearchParams(window.location.search).get('daily'));
  chooseMode(requestedDay, Boolean(requestedDay));
  find('game').hidden = false;
  if (window.location.hash === '#trivia-game') {
    requestAnimationFrame(() => find('game').scrollIntoView({ block: 'start' }));
  }
}
