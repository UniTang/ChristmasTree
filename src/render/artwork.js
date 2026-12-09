const cache = new Map();
const inWeChat = typeof navigator !== 'undefined' && /MicroMessenger/i.test(navigator.userAgent);
const supportsWebP = typeof CSS !== 'undefined' &&
  CSS.supports('background-image', 'image-set(url("image.webp") type("image/webp"))');
const bundledArtwork = typeof document === 'undefined' ? {} :
  JSON.parse(document.getElementById('startup-artwork')?.textContent || '{}');

function sourcesFor(source) {
  const startupImage = /^\.\/assets\/(?:cutout-thumbnails|handdrawn\/[a-z]{2}-\d{3}-tree)\.png$/.test(source);
  const hasWebP = startupImage || /^\.\/assets\/(?:cutouts|handdrawn)\/.+\.png$/.test(source);
  const candidates = [bundledArtwork[source]];
  if (inWeChat && startupImage) candidates.push(source.replace(/\.png$/, '.mobile.png'));
  if (!inWeChat && supportsWebP && hasWebP) candidates.push(source.replace(/\.png$/, '.webp'));
  return [...candidates, source].filter(Boolean);
}

function getArtwork(source) {
  if (cache.has(source)) return cache.get(source);
  const image = new Image();
  const callbacks = new Set();
  const candidates = sourcesFor(source);
  let finishLoading;
  const entry = {
    image, callbacks, failed: false,
    ready: new Promise(resolve => { finishLoading = resolve; })
  };
  cache.set(source, entry);

  let attempt = 0;
  let timer;
  function settle(loaded) {
    clearTimeout(timer);
    image.onload = image.onerror = null;
    entry.failed = !loaded;
    finishLoading(loaded);
    if (loaded) callbacks.forEach(callback => callback(image));
    callbacks.clear();
  }
  function tryNext() {
    clearTimeout(timer);
    if (attempt >= candidates.length) {
      settle(false);
      return;
    }
    const url = candidates[attempt++];
    timer = setTimeout(tryNext, attempt < candidates.length ? 4000 : 8000);
    image.src = url;
  }
  image.onload = () => settle(true);
  image.onerror = tryNext;
  tryNext();
  return entry;
}

export function loadArtwork(source, onLoad) {
  const entry = getArtwork(source);
  if (onLoad && !entry.failed && !entry.image.naturalWidth) entry.callbacks.add(onLoad);
  return entry.image;
}

export function waitForArtwork(source) {
  if (cache.get(source)?.failed) cache.delete(source);
  return getArtwork(source).ready;
}
