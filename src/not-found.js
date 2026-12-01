const EXCUSES = [
  'You took a mage’s portal to Ancient Dalaran Crater. Classic.',
  'A Murloc ate this page. Mrglrglrgl!',
  'Not even the Bronze Dragonflight knows what timeline this URL belongs to.',
  'Goblin engineering assured us this link had a 99.4% survival rate.',
  'You are not prepared… mostly because this page does not exist.',
  'This zone was phased out during the Cataclysm.',
  'Leeroy pulled the whole database before we could finish loading.',
  'You have entered the Fatigue Zone. Turn back before you drown!',
  'Mankrik’s wife isn’t here either.',
  'N’Zoth whispers: the URL you seek was never real.',
  'The zeppelin to this page was delayed indefinitely over Stranglethorn.',
  'Chronicle retconned this coordinate while you were clicking.',
];

const pathEl = document.getElementById('nf-path');
const coordEl = document.getElementById('nf-coord');
if (pathEl && coordEl && window.location.pathname) {
  pathEl.textContent = window.location.pathname;
  coordEl.hidden = false;
}

const logMeta = document.getElementById('nf-log-meta');
const logQuote = document.getElementById('nf-log-quote');
const rollBtn = document.getElementById('nf-roll-btn');
const artTrigger = document.getElementById('nf-art-trigger');
const achievementEl = document.getElementById('nf-achievement');

let lastIndex = -1;
let rollCount = 0;

function pickExcuse(sourceLabel) {
  if (!logQuote || !logMeta) return;
  let index = Math.floor(Math.random() * EXCUSES.length);
  if (index === lastIndex) index = (index + 1) % EXCUSES.length;
  lastIndex = index;
  rollCount += 1;
  const roll = rollCount === 5 ? 100 : Math.floor(Math.random() * 100) + 1;
  logMeta.textContent = `${sourceLabel} rolls ${roll} (1–100)`;
  logQuote.textContent = EXCUSES[index];

  if (achievementEl && (roll === 100 || rollCount >= 5)) {
    achievementEl.hidden = false;
  }
}

if (rollBtn) {
  rollBtn.addEventListener('click', () => pickExcuse('Cartographer'));
}

if (artTrigger) {
  artTrigger.addEventListener('click', () => {
    pickExcuse('Murloc');
    artTrigger.dataset.poked = 'false';
    void artTrigger.offsetWidth;
    artTrigger.dataset.poked = 'true';
  });
}

const hearthBtn = document.getElementById('nf-hearth-btn');
const castBox = document.getElementById('nf-cast');
const castBar = document.getElementById('nf-cast-bar');
const castTime = document.getElementById('nf-cast-time');
let casting = false;

if (hearthBtn && castBox && castBar && castTime) {
  const destination = hearthBtn.dataset.homeHref || '/';
  hearthBtn.addEventListener('click', () => {
    if (casting) {
      window.location.assign(destination);
      return;
    }
    casting = true;
    hearthBtn.textContent = 'Click again to teleport now';
    castBox.hidden = false;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = reducedMotion ? 350 : 2200;
    const start = performance.now();

    function step(now) {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / durationMs);
      castBar.value = Math.round(ratio * 100);
      const remaining = Math.max(0, (durationMs - elapsed) / 1000);
      castTime.textContent = `${remaining.toFixed(1)}s`;
      if (ratio < 1) {
        requestAnimationFrame(step);
      } else {
        window.location.assign(destination);
      }
    }

    requestAnimationFrame(step);
  });
}
