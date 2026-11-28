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
        <button class="artwork-close" aria-label="Close map artwork" autofocus>×</button>
      </form>
    </header>
    <div class="artwork-viewport" tabindex="0" aria-label="Map image. Use plus or minus to zoom." hidden>
      <div class="artwork-stage"><img draggable="false" alt=""></div>
    </div>
    <div class="artwork-empty">
      <svg width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor">
        <circle cx="24" cy="24" r="19"></circle>
        <path d="m24 8 3 13 13 3-13 3-3 13-3-13-13-3 13-3z"></path>
      </svg>
      <p>No local map artwork</p>
      <small>Add an image you have permission to use. It stays in this browser.</small>
    </div>
    <div class="artwork-toolbar">
      <div class="artwork-file-actions">
        <a class="artwork-source" target="_blank" rel="noopener">Published map ↗</a>
        <button type="button" class="artwork-add">Add image</button>
        <input type="file" accept="${acceptedTypes.join(',')}" aria-label="Choose map artwork" hidden>
        <button type="button" data-remove hidden>Remove image</button>
      </div>
      <div class="artwork-zoom-actions" aria-label="Artwork zoom" hidden>
        <button type="button" data-zoom="out" aria-label="Zoom out of artwork">−</button>
        <button type="button" data-zoom="reset" aria-label="Fit artwork to view">Fit</button>
        <button type="button" data-zoom="in" aria-label="Zoom in on artwork">+</button>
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
    add.textContent = 'Add image';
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
    const location = getLocation();
    const requestEpoch = ++epoch;
    button.setAttribute('aria-label', `Map artwork for ${location.name}`);

    if (dialog.open && displayedId !== location.id) {
      displayedId = location.id;
      clearImage();
      report();
      title.textContent = `${location.name} artwork`;
      image.alt = `Map artwork for ${location.name}`;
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
        add.textContent = 'Replace image';
      }
    } catch {
      if (requestEpoch === epoch && dialog.open) report('Local artwork storage is unavailable.');
    }
  }

  async function save(file) {
    const { id } = getLocation();
    if (!acceptedTypes.includes(file.type)) {
      report('Choose a PNG, JPEG, WebP or AVIF image.');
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
        report('This image could not be opened.');
        return;
      }
      await artworkRequest('readwrite', store => store.put(file, id));
      report();
      await refresh();
    } catch {
      report('This image could not be saved in this browser.');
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
      report('This image could not be removed.');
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
