const roles = { tank: 'Tank', healer: 'Healer', damage: 'Damage' };
const normalize = text => text.toLocaleLowerCase('en').trim();

function enhanceDirectory(directory) {
  const form = directory.querySelector('form');
  const status = directory.querySelector('[data-class-results]');
  const query = form.elements.namedItem('query');
  const role = form.elements.namedItem('role');
  const edition = form.elements.namedItem('edition');
  const cards = [...directory.querySelectorAll('[data-class-card]')].map(card => ({
    card,
    keywords: normalize(card.dataset.classKeywords),
    info: JSON.parse(card.dataset.classInfo),
    link: card.querySelector('[data-class-path]'),
    roleLabel: card.querySelector('[data-card-roles]'),
  }));
  const params = new URLSearchParams(window.location.search);
  const startEdition = params.get('edition');
  if ([...edition.options].some(option => option.value === startEdition)) edition.value = startEdition;

  function filter() {
    const tokens = normalize(query.value).split(/\s+/);
    const version = edition.value;
    let count = 0;
    for (const { card, info, keywords, link, roleLabel } of cards) {
      const selected = version ? info[version] : info.retail;
      const specs = version ? selected?.specs ?? [] : Object.values(info).flatMap(context => context.specs);
      const haystack = keywords + ' ' + normalize(specs.join(' '));
      const visible = Boolean(selected) && (!role.value || selected.roles.includes(role.value))
        && tokens.every(token => haystack.includes(token));
      card.hidden = !visible;
      roleLabel.textContent = selected?.roles.map(id => roles[id]).join(' · ') ?? '';
      link.href = link.dataset.classPath + (version ? '#play-' + version : '');
      count += Number(visible);
    }
    status.textContent = count ? count + (count === 1 ? ' class' : ' classes') : 'No classes match. Try a different role, game version or search.';
  }

  form.addEventListener('input', filter);
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('reset', () => requestAnimationFrame(filter));
  form.hidden = false;
  status.hidden = false;
  filter();
}

function enhancePlay(play) {
  const picker = play.querySelector('[data-edition-picker]');
  const select = picker.querySelector('select');
  const status = play.querySelector('[data-edition-status]');
  const panels = [...play.querySelectorAll('[data-class-edition]')];

  function currentAnchor() {
    const id = location.hash.slice(1);
    const target = document.getElementById(id);
    const panel = target?.closest('[data-class-edition]');
    return panel && play.contains(panel) ? { target, edition: panel.dataset.classEdition } : null;
  }

  let activeEdition = 'retail';

  function display(edition) {
    activeEdition = edition;
    select.value = edition;
    for (const panel of panels) panel.hidden = panel.dataset.classEdition !== edition;
  }

  function syncHash() {
    const anchor = currentAnchor();
    const edition = anchor?.edition ?? history.state?.classEdition ?? activeEdition;
    if (history.state?.classEdition !== edition) history.replaceState({ ...history.state, classEdition: edition }, '');
    const revealed = anchor?.target.closest('[hidden]');
    display(edition);
    if (revealed) requestAnimationFrame(() => anchor.target.scrollIntoView({ block: 'start' }));
  }

  select.addEventListener('change', () => {
    const edition = select.value;
    display(edition);
    history.pushState({ ...history.state, classEdition: edition }, '', '#play-' + edition);
    status.textContent = 'Showing ' + select.selectedOptions[0].textContent + '.';
  });
  window.addEventListener('hashchange', syncHash);
  window.addEventListener('popstate', syncHash);
  play.querySelector('[data-edition-links]').hidden = true;
  picker.hidden = false;
  syncHash();
}

const directory = document.querySelector('[data-class-directory]');
if (directory) enhanceDirectory(directory);

const play = document.querySelector('[data-class-play]');
if (play) enhancePlay(play);
