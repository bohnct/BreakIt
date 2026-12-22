// Offline cache. Add new files to FILES; bump VERSION to drop old caches.
const VERSION = 'v63';
const CACHE = `breakit-${VERSION}`;
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/app.js',
  'js/autosave.js',
  'js/colours.js',
  'js/games.js',
  'js/playtimer.js',
  'js/settings.js',
  'js/stats.js',
  'js/storage.js',
  'js/theme.js',
  'js/ui.js',
  'js/race.js',
  'js/mqtt.js',
  'games/blocks/index.js',
  'games/blocks/board.js',
  'games/blocks/engine.js',
  'games/blocks/stats.js',
  'games/blocks/worker.js',
  'games/mahjong/index.js',
  'games/mahjong/board.js',
  'games/mahjong/engine.js',
  'games/mahjong/stats.js',
  'games/loop/index.js',
  'games/loop/board.js',
  'games/loop/engine.js',
  'games/loop/stats.js',
  'games/loop/worker.js',
  'games/links/index.js',
  'games/links/board.js',
  'games/links/engine.js',
  'games/links/stats.js',
  'games/links/worker.js',
  'games/mines/index.js',
  'games/mines/board.js',
  'games/mines/engine.js',
  'games/mines/stats.js',
  'games/solitaire/index.js',
  'games/solitaire/board.js',
  'games/solitaire/engine.js',
  'games/solitaire/stats.js',
  'games/solitaire/worker.js',
  'js/previews.js',
  'games/hola/index.js',
  'games/hola/board.js',
  'games/hola/engine.js',
  'games/hola/stats.js',
  'games/pans/index.js',
  'games/pans/board.js',
  'games/pans/generator.js',
  'games/pans/solver.js',
  'games/pans/stats.js',
  'games/pans/worker.js',
  'games/balance/index.js',
  'games/balance/board.js',
  'games/balance/engine.js',
  'games/balance/stats.js',
  'games/chain/index.js',
  'games/chain/board.js',
  'games/chain/engine.js',
  'games/chain/words.js',
  'games/chain/stats.js',
  'games/fleet/index.js',
  'games/fleet/board.js',
  'games/fleet/engine.js',
  'games/fleet/stats.js',
  'games/pipes/index.js',
  'games/pipes/board.js',
  'games/pipes/engine.js',
  'games/pipes/stats.js',
  'games/pipes/worker.js',
  'icons/favicon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
];

// Install fresh copies straight from the server, never from the browser's HTTP cache, so one
// version's files are never mixed with another's.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => (k.startsWith('games-') || k.startsWith('breakin-') || k.startsWith('breakit-')) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()));
});

// Network first so updates show up straight away; cached copy when offline. 'no-cache' makes the
// browser check with the server every time instead of reusing a copy GitHub Pages said was good
// for 10 minutes. Without it a phone could get new scripts with an old stylesheet.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const fresh = e.request.mode === 'navigate'
    ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })
    : fetch(e.request, { cache: 'no-cache' });
  e.respondWith(
    fresh.then(res => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
