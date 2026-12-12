for (const chooser of document.querySelectorAll('[data-guide-class-chooser]')) {
  const controls = chooser.querySelector('[data-guide-class-controls]');
  const filter = chooser.querySelector('[data-guide-class-filter]');
  const status = chooser.querySelector('[data-guide-class-status]');
  const cards = [...chooser.querySelectorAll('[data-guide-class-roles]')];

  function showClasses() {
    let visible = 0;
    for (const card of cards) {
      card.hidden = Boolean(filter.value) && !card.dataset.guideClassRoles.split(' ').includes(filter.value);
      if (!card.hidden) visible += 1;
    }
    status.textContent = `${visible} of ${cards.length} classes`;
  }

  showClasses();
  controls.hidden = false;
  filter.addEventListener('change', showClasses);
}
