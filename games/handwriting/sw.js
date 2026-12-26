// Retired: the whole app now has one offline cache (../../sw.js). This file only clears the old one on devices
// that still have it, then removes itself. Keep it here: those devices ask for it by name.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('write-it-')).map(k => caches.delete(k)))).then(() => self.registration.unregister()));
});
