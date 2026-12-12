import {
  drawTriviaQuestion,
  recordTriviaAnswer,
  resetTriviaRun,
  restoreTriviaProgress,
  shuffledOptionOrder,
  triviaCategories,
  triviaDifficulties,
} from './trivia-game.js';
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

if (root) {
  const find = name => root.querySelector(`[data-trivia-${name}]`);
  const progress = loadProgress();
  const categoryButtons = [...find('categories').querySelectorAll('button[data-category]')];
  const difficulties = find('difficulties');
  const stage = root.querySelector('#trivia-stage');
  const options = find('options');
  const hint = find('hint');
  const hintLabel = find('hint-label');
  const clue = find('clue');
  const reveal = find('reveal');
  const continueButton = find('continue');
  const retryButton = find('retry');
  const nextTierButton = find('next-tier');
  const replayButton = find('replay');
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

  function updateBoard() {
    const { seals } = activeRun();
    const complete = seals.length === triviaCategories.length;
    const board = find('categories');
    board.dataset.complete = String(complete);
    root.querySelector('#trivia-board-title').textContent = complete ? 'Seals collected' : 'Choose a category';
    const text = `${seals.length} of ${triviaCategories.length} seals`;
    const status = find('progress');
    if (status.textContent !== text) status.textContent = text;
    for (const button of categoryButtons) {
      const category = button.dataset.category;
      const earned = seals.includes(category);
      button.dataset.earned = String(earned);
      button.disabled = earned || revealed;
      button.setAttribute('aria-pressed', String(activeQuestion?.category === category));
      button.querySelector('[data-trivia-earned]').hidden = !earned;
    }
  }

  function showBoard() {
    activeQuestion = null;
    revealed = false;
    delete stage.dataset.category;
    updateBoard();

    const run = activeRun();
    const difficulty = activeDifficulty();
    const complete = run.seals.length === triviaCategories.length;
    find('question').hidden = true;
    find('ready').hidden = complete;
    find('complete').hidden = !complete;
    find('difficulty-name').textContent = difficulty.title;
    find('difficulty-description').textContent = difficulty.description;
    if (complete) {
      const next = nextDifficulty();
      nextTierButton.hidden = !next;
      if (next) nextTierButton.textContent = `Play as ${next.title}`;
      replayButton.classList.toggle('trivia-secondary', Boolean(next));
      replayButton.classList.toggle('trivia-primary', !next);
      find('completed-tier').textContent = difficulty.title;
      find('result-seals').textContent = `${run.seals.length}/${triviaCategories.length}`;
      find('result-accuracy').textContent = `${Math.round(run.seals.length / run.attempts * 100)}%`;
      find('result-hints').textContent = String(run.hints);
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

  function showQuestion(category) {
    if (activeQuestion?.category === category) {
      focusQuestion();
      return;
    }
    const question = drawTriviaQuestion(questions, activeRun(), progress.difficulty, category);
    if (!question) return;
    activeQuestion = question;
    saveProgress(progress);
    stage.dataset.category = category;
    const categoryName = triviaCategories.find(({ id }) => id === category).label;
    find('question-meta').textContent = `${categoryName} · ${activeDifficulty().title}`;
    const heading = find('question-title');
    heading.textContent = question.question;
    options.replaceChildren(...shuffledOptionOrder(question.options.length)
      .map((index, position) => makeOption(question, index, position)));
    hint.hidden = false;
    hint.setAttribute('aria-expanded', 'false');
    hintLabel.textContent = 'Show hint';
    clue.textContent = question.clue;
    clue.hidden = true;
    reveal.hidden = true;
    find('ready').hidden = true;
    find('complete').hidden = true;
    find('question').hidden = false;
    updateBoard();
    focusQuestion();
  }

  function focusQuestion() {
    const compact = window.matchMedia('(max-width: 850px)').matches;
    find('question-title').focus({ preventScroll: compact });
    if (compact) stage.scrollIntoView({ block: 'start' });
  }

  function focusCategory(category) {
    (categoryButtons.find(button => !button.disabled && button.dataset.category === category)
      || categoryButtons.find(button => !button.disabled))?.focus();
  }

  function revealAnswer(chosen) {
    const question = activeQuestion;
    const correct = recordTriviaAnswer(questions, activeRun(), question, chosen);
    revealed = true;
    saveProgress(progress);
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
    reveal.dataset.result = correct ? 'correct' : 'wrong';
    const title = find('result-title');
    title.textContent = correct ? 'Seal earned' : `The answer was ${question.options[question.answer]}`;
    if (correct) title.setAttribute('aria-label', `Seal earned. ${question.options[question.answer]} is correct.`);
    else title.removeAttribute('aria-label');
    find('explanation').textContent = question.explanation;
    const explore = find('explore');
    explore.textContent = question.explore.label;
    explore.href = question.explore.path;
    const complete = activeRun().seals.length === triviaCategories.length;
    continueButton.textContent = complete ? 'See your results' : 'Back to categories';
    continueButton.classList.toggle('trivia-primary', correct);
    continueButton.classList.toggle('trivia-secondary', !correct);
    retryButton.hidden = correct;
    hint.hidden = true;
    clue.hidden = true;
    reveal.hidden = false;
    updateBoard();
    title.focus({ preventScroll: true });
    reveal.scrollIntoView({ block: 'nearest' });
  }

  find('categories').addEventListener('click', event => {
    const button = event.target.closest('button[data-category]');
    if (button && !button.disabled) showQuestion(button.dataset.category);
  });
  difficulties.addEventListener('change', event => {
    if (!event.target.matches('input[name="trivia-difficulty"]')) return;
    progress.difficulty = event.target.value;
    saveProgress(progress);
    showBoard();
  });
  hint.addEventListener('click', () => {
    if (activeQuestion) {
      activeRun().pending[activeQuestion.category].hinted = true;
      saveProgress(progress);
    }
    clue.hidden = !clue.hidden;
    hint.setAttribute('aria-expanded', String(!clue.hidden));
    hintLabel.textContent = clue.hidden ? 'Show hint' : 'Hide hint';
  });
  options.addEventListener('click', event => {
    const option = event.target.closest('button[data-answer]');
    if (option && activeQuestion && !revealed) revealAnswer(Number(option.dataset.answer));
  });
  retryButton.addEventListener('click', () => {
    const category = activeQuestion.category;
    activeQuestion = null;
    revealed = false;
    showQuestion(category);
  });
  continueButton.addEventListener('click', () => {
    const category = activeQuestion?.category;
    showBoard();
    if (find('complete').hidden) focusCategory(category);
    else find('complete-title').focus();
  });
  nextTierButton.addEventListener('click', () => {
    const next = nextDifficulty();
    if (!next) return;
    progress.difficulty = next.id;
    difficulties.querySelector(`input[value="${next.id}"]`).checked = true;
    saveProgress(progress);
    showBoard();
    if (find('complete').hidden) focusCategory();
    else find('complete-title').focus();
  });
  replayButton.addEventListener('click', () => {
    resetTriviaRun(progress);
    saveProgress(progress);
    showBoard();
    focusCategory();
  });

  difficulties.querySelector(`input[value="${progress.difficulty}"]`).checked = true;
  showBoard();
  find('game').hidden = false;
  find('jump').hidden = false;
}
