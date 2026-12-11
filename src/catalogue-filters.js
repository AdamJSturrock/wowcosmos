// Keep shared links and reloads in sync without adding a history entry per keystroke.
export function syncCatalogueFilters(values, { hash } = {}) {
  const url = new URL(location.href);
  if (hash !== undefined) url.hash = hash;
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.href === location.href) return;
  try {
    history.replaceState(history.state, '', url);
  } catch (error) {
    // Browsers can rate-limit history writes during rapid input. Keep filtering usable.
    if (error.name !== 'SecurityError') throw error;
  }
}

export function catalogueSearchText(value) {
  return String(value || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}
