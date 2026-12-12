import {
  drawTriviaQuestion,
  recordTriviaAnswer,
  resetTriviaRun,
  restoreTriviaProgress,
  shuffledOptionOrder,
  triviaCategories,
  triviaDifficulties,
} from './trivia-game.js';
import { createCardSound, enableCardTilt, finishCardDeal, playCardDeal, playSealBurst } from './trivia-effects.js';
import { bossQuestions } from './trivia-questions-bosses.js';
import { loreQuestions } from './trivia-questions-lore.js';
import { placeQuestions } from './trivia-questions-places.js';

const questions = [...loreQuestions, ...placeQuestions, ...bossQuestions];
const storageKey = 'wowcosmos-trivia-v1';
const root = document.querySelector('[data-trivia]');

function loadProgress() {
  try {
    return restoreTriviaProgress(JSON.parse(window.localStorage.getItem(storageKey)), questions);
  } catch {
    return restoreTriviaProgress(null, questions);
  }
}

function saveProgress(progress) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(progress));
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
  button.append(letter, label);
  return button;
}

if (root) {
  const find = name => root.querySelector(`[data-trivia-${name}]`);
  const progress = loadProgress();
  const arena = find('arena');
  const board = find('board');
  const decks = find('categories');
  const cards = [...decks.querySelectorAll('button[data-category]')];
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
  const continueButton = find('continue');
  const retryButton = find('retry');
  const nextCardButton = find('next-card');
  const nextTierButton = find('next-tier');
  const replayButton = find('replay');
  const playSound = createCardSound(find('sound'));
  let activeQuestion = null;
  let revealed = false;

  function activeRun() {
    return progress.runs[progress.difficulty];
  }

  function activeDifficulty() {
    return triviaDifficulties.find(({ id }) => id === progress.difficulty);
  }

  function nextDifficulty() {
    return triviaDifficulties[triviaDifficulties.indexOf(activeDifficulty()) + 1];
  }

  function updateCollection(newSeal) {
    const run = activeRun();
    const text = `${run.seals.length} of ${triviaCategories.length} seals`;
    const status = find('progress');
    if (status.textContent !== text) status.textContent = text;
    for (const [index, { id, label }] of triviaCategories.entries()) {
      const earned = run.seals.includes(id);
      const pending = run.pending[id];
      const card = cards[index];
      const token = sealTokens[index];
      card.dataset.earned = String(earned);
      card.disabled = earned;
      const action = earned ? 'Seal earned' : pending ? 'Resume card' : 'Draw card';
      const cardStatus = card.querySelector('[data-trivia-card-status]');
      cardStatus.hidden = !earned && !pending;
      cardStatus.textContent = action;
      card.setAttribute('aria-label', `${label}: ${action}`);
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
    const complete = run.seals.length === triviaCategories.length;
    stage.hidden = true;
    difficulties.hidden = false;
    backButton.hidden = true;
    find('active-tier').hidden = true;
    board.hidden = complete;
    completePanel.hidden = !complete;
    if (complete) {
      const next = nextDifficulty();
      nextTierButton.hidden = !next;
      if (next) nextTierButton.textContent = `Play as ${next.title}`;
      replayButton.className = next ? 'trivia-secondary' : 'trivia-primary';
      find('completed-tier').textContent = activeDifficulty().title;
      find('result-seals').textContent = `${run.seals.length}/${triviaCategories.length}`;
      find('result-accuracy').textContent = `${Math.round(run.seals.length / run.attempts * 100)}%`;
      find('result-hints').textContent = String(run.hints);
    }
  }

  function showQuestion(card) {
    const category = card.dataset.category;
    const art = card.querySelector('.trivia-card-face');
    const origin = (stage.hidden ? art : questionCard).getBoundingClientRect();
    const run = activeRun();
    const question = drawTriviaQuestion(questions, run, progress.difficulty, category);
    if (!question) return;
    activeQuestion = question;
    revealed = false;
    saveProgress(progress);

    const categoryName = triviaCategories.find(({ id }) => id === category).label;
    const heading = find('question-title');
    const face = art.cloneNode(true);
    face.querySelector('.trivia-card-status').remove();
    questionCard.dataset.category = category;
    questionCard.replaceChildren(face);
    stage.dataset.category = category;
    stage.removeAttribute('data-result');
    find('question-meta').textContent = categoryName;
    heading.textContent = question.question;
    options.replaceChildren(...shuffledOptionOrder(question.options.length)
      .map((index, position) => makeOption(question, index, position)));
    const hinted = run.pending[category].hinted;
    hint.hidden = false;
    hint.setAttribute('aria-expanded', String(hinted));
    hintLabel.textContent = hinted ? 'Hide hint' : 'Show hint';
    clue.textContent = question.clue;
    clue.hidden = !hinted;
    reveal.hidden = true;
    backButton.hidden = false;
    difficulties.hidden = true;
    const tier = find('active-tier');
    tier.textContent = activeDifficulty().title;
    tier.hidden = false;
    board.hidden = true;
    completePanel.hidden = true;
    stage.hidden = false;
    playCardDeal(arena, face, questionCard, origin);
    playSound('draw');
    heading.focus({ preventScroll: true });
    bringTableIntoView();
  }

  function bringTableIntoView() {
    const { top } = arena.getBoundingClientRect();
    const header = document.querySelector('.site-masthead');
    if (top < (header?.getBoundingClientRect().bottom ?? 0) || top > window.innerHeight * .25) {
      find('game').scrollIntoView({ block: 'start' });
    }
  }

  function returnToDecks(category) {
    showBoard();
    bringTableIntoView();
    if (!completePanel.hidden) {
      find('complete-title').focus({ preventScroll: true });
      return;
    }
    (cards.find(card => !card.disabled && card.dataset.category === category)
      || cards.find(card => !card.disabled)
      || find('board-title')).focus();
  }

  function revealAnswer(chosen) {
    const question = activeQuestion;
    const run = activeRun();
    const correct = recordTriviaAnswer(questions, run, question, chosen);
    revealed = true;
    saveProgress(progress);
    const complete = run.seals.length === triviaCategories.length;
    for (const button of options.querySelectorAll('button')) {
      const index = Number(button.dataset.answer);
      if (index === question.answer || index === chosen) {
        const actual = index === question.answer;
        button.dataset.result = actual ? 'correct' : 'wrong';
        const note = document.createElement('span');
        note.className = 'trivia-option-result';
        note.textContent = actual ? 'Correct answer' : 'Your answer';
        button.querySelector('.trivia-option-label').append(note);
      }
      button.disabled = true;
    }
    stage.dataset.result = correct ? 'correct' : 'wrong';
    const title = find('result-title');
    title.textContent = correct ? `${find('question-meta').textContent} seal earned` : `Correct answer: ${question.options[question.answer]}`;
    if (correct) title.setAttribute('aria-label', `${title.textContent}. ${question.options[question.answer]} is correct.`);
    else title.setAttribute('aria-label', `Incorrect. ${title.textContent}.`);
    find('explanation').textContent = question.explanation;
    const explore = find('explore');
    explore.textContent = question.explore.label;
    explore.href = question.explore.path;
    continueButton.textContent = complete ? 'See your results' : 'Choose a deck';
    continueButton.className = complete ? 'trivia-primary' : 'trivia-secondary';
    nextCardButton.hidden = !correct || complete;
    backButton.hidden = complete;
    retryButton.hidden = correct;
    hint.hidden = true;
    clue.hidden = true;
    reveal.hidden = false;
    updateCollection(correct ? question.category : undefined);
    finishCardDeal(arena);
    if (correct) playSealBurst(questionCard.querySelector('.trivia-card-gem'), complete);
    playSound(complete ? 'victory' : correct ? 'correct' : 'wrong');
    title.focus({ preventScroll: true });
    reveal.scrollIntoView({ block: 'nearest' });
  }

  enableCardTilt(decks);
  decks.addEventListener('click', event => {
    const card = event.target.closest('button[data-category]');
    if (card && !card.disabled) showQuestion(card);
  });
  difficulties.addEventListener('change', event => {
    if (!event.target.matches('input[name="trivia-difficulty"]')) return;
    progress.difficulty = event.target.value;
    saveProgress(progress);
    showBoard();
  });
  hint.addEventListener('click', () => {
    activeRun().pending[activeQuestion.category].hinted = true;
    saveProgress(progress);
    clue.hidden = !clue.hidden;
    hint.setAttribute('aria-expanded', String(!clue.hidden));
    hintLabel.textContent = clue.hidden ? 'Show hint' : 'Hide hint';
  });
  options.addEventListener('click', event => {
    const option = event.target.closest('button[data-answer]');
    if (option && activeQuestion && !revealed) revealAnswer(Number(option.dataset.answer));
  });
  retryButton.addEventListener('click', () => showQuestion(cards.find(card => card.dataset.category === activeQuestion.category)));
  backButton.addEventListener('click', () => returnToDecks(activeQuestion.category));
  continueButton.addEventListener('click', () => returnToDecks(activeQuestion.category));
  nextCardButton.addEventListener('click', () => {
    const index = cards.findIndex(card => card.dataset.category === activeQuestion.category);
    const next = [...cards.slice(index + 1), ...cards.slice(0, index)].find(card => !card.disabled);
    if (next) showQuestion(next);
  });
  nextTierButton.addEventListener('click', () => {
    const next = nextDifficulty();
    if (!next) return;
    progress.difficulty = next.id;
    difficulties.querySelector(`input[value="${next.id}"]`).checked = true;
    saveProgress(progress);
    returnToDecks();
  });
  replayButton.addEventListener('click', () => {
    resetTriviaRun(progress);
    saveProgress(progress);
    returnToDecks();
  });

  difficulties.querySelector(`input[value="${progress.difficulty}"]`).checked = true;
  showBoard();
  find('game').hidden = false;
  if (window.location.hash === '#trivia-game') {
    requestAnimationFrame(() => find('game').scrollIntoView({ block: 'start' }));
  }
}
