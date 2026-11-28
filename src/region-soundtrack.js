const videoId = '7duPLBnaeGk';
const quietTime = 2500;
const fadeSeconds = 1.5;
const playbackVolume = 35;
const playing = 1;
const ended = 0;

let youtubeApi;

function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (!youtubeApi) {
    youtubeApi = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT);
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.addEventListener('error', reject, { once: true });
      document.head.append(script);
    }).catch(error => {
      youtubeApi = undefined;
      throw error;
    });
  }
  return youtubeApi;
}

export function createRegionSoundtrack(root) {
  const button = root.querySelector('button');
  const panel = root.querySelector('.soundtrack-panel');
  const status = root.querySelector('[role=status]');
  const slot = root.querySelector('.soundtrack-video');
  let inRegion = false;
  let expanded = true;
  let player;
  let ready = false;
  let autoplay = false;
  let playbackActive = false;
  let startTimer;
  let volumeTimer;
  let leaveTimer;
  let lastVolume;

  const canPlay = () => inRegion && expanded && !document.hidden;
  function render() {
    root.hidden = !inRegion;
    panel.hidden = !expanded;
    button.textContent = expanded ? 'Hide soundtrack' : 'Show soundtrack';
    button.setAttribute('aria-expanded', String(expanded));
  }

  function setVolume(volume) {
    const next = Math.round(volume);
    if (next !== lastVolume) {
      player.setVolume(next);
      lastVolume = next;
    }
  }

  function playWhenReady() {
    if (!ready || !canPlay() || !autoplay) return;
    autoplay = false;
    setVolume(0);
    player.playVideo();
  }

  function queueStart(restart = false) {
    clearTimeout(startTimer);
    autoplay = false;
    startTimer = setTimeout(() => {
      if (!canPlay()) return;
      if (restart && ready) player.seekTo(0, true);
      autoplay = true;
      playWhenReady();
    }, quietTime);
  }

  function watchVolume() {
    if (!canPlay() || !playbackActive) return;
    const time = player.getCurrentTime();
    const duration = player.getDuration();
    const fadeIn = Math.min(1, time / fadeSeconds);
    const fadeOut = duration > 0 ? Math.min(1, Math.max(0, duration - time) / fadeSeconds) : 1;
    setVolume(playbackVolume * Math.min(fadeIn, fadeOut));
  }

  function onStateChange({ data }) {
    playbackActive = data === playing;
    clearInterval(volumeTimer);
    if (data === playing) {
      if (!canPlay()) {
        player.pauseVideo();
        return;
      }
      clearTimeout(startTimer);
      status.textContent = '';
      lastVolume = undefined;
      watchVolume();
      volumeTimer = setInterval(watchVolume, 120);
    }
    if (data === ended && canPlay()) queueStart(true);
  }

  function makePlayer() {
    if (slot.firstChild) return;
    const iframe = document.createElement('iframe');
    iframe.title = 'Eastern Kingdoms soundtrack on YouTube';
    const source = new URL(`https://www.youtube.com/embed/${videoId}`);
    source.search = new URLSearchParams({ enablejsapi: '1', origin: location.origin, playsinline: '1', rel: '0' });
    iframe.src = source.href;
    iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    slot.append(iframe);

    loadYouTubeApi().then(api => {
      if (!iframe.isConnected) return;
      player = new api.Player(iframe, { events: {
        onReady(event) {
          if (!iframe.isConnected) return;
          player = event.target;
          ready = true;
          setVolume(playbackVolume);
          playWhenReady();
        },
        onStateChange,
        onAutoplayBlocked() {
          setVolume(playbackVolume);
          status.textContent = 'Press Play in the video to start.';
        },
        onError() {
          status.textContent = 'The video is unavailable in the atlas. Open it on YouTube.';
        },
      } });
    }).catch(() => {
      status.textContent = 'Use the video controls or open it on YouTube.';
    });
  }

  function pause({ fade = false } = {}) {
    clearTimeout(startTimer);
    clearInterval(volumeTimer);
    clearInterval(leaveTimer);
    autoplay = false;
    if (!ready || !playbackActive || !fade) {
      if (ready) player.pauseVideo();
      else {
        player?.destroy();
        player = undefined;
        slot.replaceChildren();
      }
      render();
      return;
    }
    const volume = player.getVolume();
    const started = performance.now();
    leaveTimer = setInterval(() => {
      const elapsed = performance.now() - started;
      setVolume(volume * Math.max(0, 1 - elapsed / 550));
      if (elapsed >= 550) {
        clearInterval(leaveTimer);
        player.pauseVideo();
        render();
      }
    }, 55);
  }

  function open() {
    clearInterval(leaveTimer);
    render();
    if (!canPlay()) return;
    makePlayer();
    if (playbackActive) {
      lastVolume = undefined;
      watchVolume();
      clearInterval(volumeTimer);
      volumeTimer = setInterval(watchVolume, 120);
    } else queueStart();
  }

  button.addEventListener('click', () => {
    expanded = !expanded;
    if (expanded) open();
    else pause({ fade: true });
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (inRegion && expanded) open();
  });
  window.addEventListener('pagehide', () => pause());

  return hasSoundtrack => {
    if (hasSoundtrack === inRegion) return;
    inRegion = hasSoundtrack;
    if (inRegion) open();
    else pause({ fade: true });
  };
}

