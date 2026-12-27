// One offline cache for the whole app: the home page and every game.
// Bump CACHE when any file listed here changes. tests/test_app.cjs checks that no file is missing from the list.
const CACHE = 'kids-home-v7';
const GAMES = {
  handwriting: ['app.css', 'app.js', 'core.js', 'glyphs.js', 'puzzles.js', 'puzzles-ui.js'],
  math: ['app.css', 'app.js', 'core.js', 'hwcore.js', 'glyphs.js'],
  mazes: ['app.css', 'app.js', 'core.js'],
  sounds: ['app.css', 'app.js', 'core.js'],
  match: ['app.css', 'app.js', 'core.js', 'credits.html'],
  patterns: ['app.css', 'app.js', 'core.js'],
  music: ['app.css', 'app.js', 'core.js'],
  zoo: ['app.js', 'animals.js', 'voices.js']
};
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'shared/kit.css', 'shared/kit.js', 'shared/voices.js']
  .concat(...Object.keys(GAMES).map(g => ['', 'index.html', 'icon.svg'].concat(GAMES[g]).map(f => `games/${g}/${f}`)));
// cache: 'reload' skips the browser's own copy, so a new version never mixes old and new files
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('kids-home-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
