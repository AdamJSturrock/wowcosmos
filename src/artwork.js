import { getLocale, tr } from './i18n.js';

const artworkUi = {
  fr: {
    'Close map artwork': 'Fermer l’illustration de la carte',
    'Map image. Use plus or minus to zoom.': 'Image de la carte. Utilisez + ou − pour zoomer.',
    'No local map artwork': 'Aucune illustration locale',
    'Add an image you have permission to use. It stays in this browser.': 'Ajoutez une image que vous êtes autorisé à utiliser. Elle reste dans ce navigateur.',
    'Add image': 'Ajouter une image',
    'Replace image': 'Remplacer l’image',
    'Choose map artwork': 'Choisir une illustration de carte',
    'Remove image': 'Supprimer l’image',
    'Artwork zoom': 'Zoom de l’illustration',
    'Zoom out of artwork': 'Dézoomer l’illustration',
    Fit: 'Ajuster',
    'Fit artwork to view': 'Ajuster l’illustration à la vue',
    'Zoom in on artwork': 'Zoomer sur l’illustration',
    'Local artwork storage is unavailable.': 'Le stockage local d’illustrations est indisponible.',
    'Choose a PNG, JPEG, WebP or AVIF image.': 'Choisissez une image PNG, JPEG, WebP ou AVIF.',
    'This image could not be opened.': 'Cette image n’a pas pu être ouverte.',
    'This image could not be saved in this browser.': 'Cette image n’a pas pu être enregistrée dans ce navigateur.',
    'This image could not be removed.': 'Cette image n’a pas pu être supprimée.',
    forPlace: name => `Illustration de carte pour ${name}`,
    titleFor: name => `Illustration · ${name}`,
  },
  es: {
    'Close map artwork': 'Cerrar mapa personalizado',
    'Map image. Use plus or minus to zoom.': 'Imagen del mapa. Usa + o − para hacer zoom.',
    'No local map artwork': 'Sin mapa personalizado local',
    'Add an image you have permission to use. It stays in this browser.': 'Añade una imagen que tengas permiso de usar. Permanece en este navegador.',
    'Add image': 'Añadir imagen',
    'Replace image': 'Reemplazar imagen',
    'Choose map artwork': 'Elegir imagen del mapa',
    'Remove image': 'Eliminar imagen',
    'Artwork zoom': 'Zoom de la imagen',
    'Zoom out of artwork': 'Alejar imagen',
    Fit: 'Ajustar',
    'Fit artwork to view': 'Ajustar imagen a la vista',
    'Zoom in on artwork': 'Acercar imagen',
    'Local artwork storage is unavailable.': 'El almacenamiento local no está disponible.',
    'Choose a PNG, JPEG, WebP or AVIF image.': 'Elige una imagen PNG, JPEG, WebP o AVIF.',
    'This image could not be opened.': 'No se pudo abrir esta imagen.',
    'This image could not be saved in this browser.': 'No se pudo guardar esta imagen en este navegador.',
    'This image could not be removed.': 'No se pudo eliminar esta imagen.',
    forPlace: name => `Mapa personalizado de ${name}`,
    titleFor: name => `Mapa · ${name}`,
  },
  de: {
    'Close map artwork': 'Kartenbild schließen',
    'Map image. Use plus or minus to zoom.': 'Kartenbild. Mit + oder − zoomen.',
    'No local map artwork': 'Kein lokales Kartenbild',
    'Add an image you have permission to use. It stays in this browser.': 'Füge ein Bild hinzu, das du verwenden darfst. Es bleibt in diesem Browser.',
    'Add image': 'Bild hinzufügen',
    'Replace image': 'Bild ersetzen',
    'Choose map artwork': 'Kartenbild wählen',
    'Remove image': 'Bild entfernen',
    'Artwork zoom': 'Bildzoom',
    'Zoom out of artwork': 'Bild verkleinern',
    Fit: 'Anpassen',
    'Fit artwork to view': 'Bild an Ansicht anpassen',
    'Zoom in on artwork': 'Bild vergrößern',
    'Local artwork storage is unavailable.': 'Lokaler Bildspeicher ist nicht verfügbar.',
    'Choose a PNG, JPEG, WebP or AVIF image.': 'Wähle ein PNG-, JPEG-, WebP- oder AVIF-Bild.',
    'This image could not be opened.': 'Dieses Bild konnte nicht geöffnet werden.',
    'This image could not be saved in this browser.': 'Dieses Bild konnte in diesem Browser nicht gespeichert werden.',
    'This image could not be removed.': 'Dieses Bild konnte nicht entfernt werden.',
    forPlace: name => `Kartenbild für ${name}`,
    titleFor: name => `Karte · ${name}`,
  },
  it: {
    'Close map artwork': 'Chiudi mappa personalizzata',
    'Map image. Use plus or minus to zoom.': 'Immagine della mappa. Usa + o − per ingrandire.',
    'No local map artwork': 'Nessuna mappa locale',
    'Add an image you have permission to use. It stays in this browser.': 'Aggiungi un’immagine che hai il permesso di usare. Resta in questo browser.',
    'Add image': 'Aggiungi immagine',
    'Replace image': 'Sostituisci immagine',
    'Choose map artwork': 'Scegli immagine della mappa',
    'Remove image': 'Rimuovi immagine',
    'Artwork zoom': 'Zoom immagine',
    'Zoom out of artwork': 'Riduci immagine',
    Fit: 'Adatta',
    'Fit artwork to view': 'Adatta alla vista',
    'Zoom in on artwork': 'Ingrandisci immagine',
    'Local artwork storage is unavailable.': 'L’archiviazione locale non è disponibile.',
    'Choose a PNG, JPEG, WebP or AVIF image.': 'Scegli un’immagine PNG, JPEG, WebP o AVIF.',
    'This image could not be opened.': 'Impossibile aprire questa immagine.',
    'This image could not be saved in this browser.': 'Impossibile salvare questa immagine in questo browser.',
    'This image could not be removed.': 'Impossibile rimuovere questa immagine.',
    forPlace: name => `Mappa personalizzata di ${name}`,
    titleFor: name => `Mappa · ${name}`,
  },
};

function label(text, locale = getLocale()) {
  if (!text || !locale || locale === 'en') return text;
  const translated = tr(text, locale);
  if (translated !== text) return translated;
  return artworkUi[locale]?.[text] || text;
}

const acceptedTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/avif'];
let databasePromise;

function openDatabase() {
  databasePromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('azeroth-atlas-artwork', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('maps');
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => {
        database.close();
        databasePromise = undefined;
      };
      resolve(database);
    };
  }).catch(error => {
    databasePromise = undefined;
    throw error;
  });
  return databasePromise;
}

async function artworkRequest(mode, operation) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('maps', mode);
    const request = operation(transaction.objectStore('maps'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
    transaction.onerror = () => reject(transaction.error);
  });
}

export function initArtwork({ button, getLocation }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'artwork-dialog';
  dialog.setAttribute('aria-labelledby', 'artwork-title');
  dialog.innerHTML = `
    <header class="artwork-header">
      <h2 id="artwork-title"></h2>
      <form method="dialog">
        <button class="artwork-close" aria-label="${label('Close map artwork')}" autofocus>×</button>
      </form>
    </header>
    <div class="artwork-viewport" tabindex="0" aria-label="${label('Map image. Use plus or minus to zoom.')}" hidden>
      <div class="artwork-stage"><img draggable="false" alt=""></div>
    </div>
    <div class="artwork-empty">
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor">
        <circle cx="24" cy="24" r="19"></circle>
        <path d="m24 8 3 13 13 3-13 3-3 13-3-13-13-3 13-3z"></path>
      </svg>
      <p>${label('No local map artwork')}</p>
      <small>${label('Add an image you have permission to use. It stays in this browser.')}</small>
    </div>
    <div class="artwork-toolbar">
      <div class="artwork-file-actions">
        <a class="artwork-source" target="_blank" rel="noopener">${label('Published map')} ↗</a>
        <button type="button" class="artwork-add">${label('Add image')}</button>
        <input type="file" accept="${acceptedTypes.join(',')}" aria-label="${label('Choose map artwork')}" hidden>
        <button type="button" data-remove hidden>${label('Remove image')}</button>
      </div>
      <div class="artwork-zoom-actions" aria-label="${label('Artwork zoom')}" hidden>
        <button type="button" data-zoom="out" aria-label="${label('Zoom out of artwork')}">−</button>
        <button type="button" data-zoom="reset" aria-label="${label('Fit artwork to view')}">${label('Fit')}</button>
        <button type="button" data-zoom="in" aria-label="${label('Zoom in on artwork')}">+</button>
      </div>
    </div>
    <p class="artwork-status" aria-live="polite" hidden></p>
  `;
  document.body.append(dialog);

  const title = dialog.querySelector('#artwork-title');
  const viewport = dialog.querySelector('.artwork-viewport');
  const image = viewport.querySelector('img');
  const empty = dialog.querySelector('.artwork-empty');
  const source = dialog.querySelector('.artwork-source');
  const input = dialog.querySelector('input');
  const add = dialog.querySelector('.artwork-add');
  const remove = dialog.querySelector('[data-remove]');
  const zoomControls = dialog.querySelector('.artwork-zoom-actions');
  const status = dialog.querySelector('.artwork-status');
  let displayedId;
  let objectUrl;
  let zoom = 1;
  let epoch = 0;

  function report(message = '') {
    status.textContent = message;
    status.hidden = !message;
  }

  function clearImage() {
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl = undefined;
    image.removeAttribute('src');
    image.removeAttribute('style');
    zoom = 1;
    viewport.hidden = true;
    zoomControls.hidden = true;
    empty.hidden = false;
    remove.hidden = true;
    add.textContent = label('Add image');
  }

  function fitImage() {
    if (!image.naturalWidth || viewport.hidden) return;
    const scale = Math.min(viewport.clientWidth / image.naturalWidth, viewport.clientHeight / image.naturalHeight);
    image.style.width = `${image.naturalWidth * scale * zoom}px`;
    image.style.height = `${image.naturalHeight * scale * zoom}px`;
  }

  function changeZoom(action) {
    const x = (viewport.scrollLeft + viewport.clientWidth / 2) / viewport.scrollWidth;
    const y = (viewport.scrollTop + viewport.clientHeight / 2) / viewport.scrollHeight;
    if (action === 'reset') zoom = 1;
    else zoom = Math.max(1, Math.min(8, zoom * (action === 'in' ? 1.4 : 1 / 1.4)));
    fitImage();
    viewport.scrollTo(x * viewport.scrollWidth - viewport.clientWidth / 2, y * viewport.scrollHeight - viewport.clientHeight / 2);
  }

  async function refresh() {
    const locale = getLocale();
    const ui = artworkUi[locale];
    const location = getLocation();
    const placeName = label(location.name, locale);
    const requestEpoch = ++epoch;
    button.setAttribute('aria-label', ui?.forPlace ? ui.forPlace(placeName) : `Map artwork for ${placeName}`);

    if (dialog.open && displayedId !== location.id) {
      displayedId = location.id;
      clearImage();
      report();
      title.textContent = ui?.titleFor ? ui.titleFor(placeName) : `${placeName} artwork`;
      image.alt = ui?.forPlace ? ui.forPlace(placeName) : `Map artwork for ${placeName}`;
      source.hidden = !location.url;
      if (location.url) source.href = location.url;
    }

    try {
      const file = await artworkRequest('readonly', store => store.get(location.id));
      if (requestEpoch !== epoch) return;
      button.toggleAttribute('data-has-artwork', Boolean(file));
      if (!dialog.open) return;
      clearImage();
      if (file) {
        objectUrl = URL.createObjectURL(file);
        image.src = objectUrl;
        viewport.hidden = false;
        zoomControls.hidden = false;
        empty.hidden = true;
        remove.hidden = false;
        add.textContent = label('Replace image', locale);
      }
    } catch {
      if (requestEpoch === epoch && dialog.open) report(label('Local artwork storage is unavailable.', locale));
    }
  }

  async function save(file) {
    const { id } = getLocation();
    if (!acceptedTypes.includes(file.type)) {
      report(label('Choose a PNG, JPEG, WebP or AVIF image.'));
      return;
    }
    add.disabled = true;
    remove.disabled = true;

    const previewUrl = URL.createObjectURL(file);
    try {
      const preview = new Image();
      preview.src = previewUrl;
      try {
        await preview.decode();
      } catch {
        report(label('This image could not be opened.'));
        return;
      }
      await artworkRequest('readwrite', store => store.put(file, id));
      report();
      await refresh();
    } catch {
      report(label('This image could not be saved in this browser.'));
    } finally {
      URL.revokeObjectURL(previewUrl);
      add.disabled = false;
      remove.disabled = false;
    }
  }

  button.addEventListener('click', () => {
    dialog.showModal();
    refresh();
  });
  button.setAttribute('aria-haspopup', 'dialog');

  add.addEventListener('click', () => input.click());
  input.addEventListener('change', () => {
    const file = input.files[0];
    input.value = '';
    if (file) save(file);
  });
  remove.addEventListener('click', async () => {
    const { id } = getLocation();
    try {
      await artworkRequest('readwrite', store => store.delete(id));
      report();
      await refresh();
      add.focus();
    } catch {
      report(label('This image could not be removed.'));
    }
  });
  dialog.addEventListener('close', () => {
    displayedId = undefined;
    clearImage();
  });
  image.addEventListener('load', fitImage);
  new ResizeObserver(fitImage).observe(viewport);
  zoomControls.addEventListener('click', event => {
    const action = event.target.dataset.zoom;
    if (action) changeZoom(action);
  });
  viewport.addEventListener('keydown', event => {
    const action = { '+': 'in', '=': 'in', '-': 'out', '0': 'reset' }[event.key];
    if (!action) return;
    event.preventDefault();
    changeZoom(action);
  });

  return { refresh };
}
