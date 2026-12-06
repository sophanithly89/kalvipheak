/* Service worker — កាលវិភាគ
 * ទំព័រ (index.html): យកពី network មុន បើគ្មានអ៊ីនធឺណិតប្រើច្បាប់ក្នុង cache
 * ឯកសារផ្សេង (រូបតំណាង, manifest, ពុម្ពអក្សរ): cache មុន ហើយធ្វើបច្ចុប្បន្នភាពនៅខាងក្រោយ
 * API (Apps Script) មិន cache ទេ (POST ហើយទិន្នន័យ cache ដោយ app ក្នុង localStorage រួចហើយ)
 * ពេលកែឯកសារ app ត្រូវដំឡើង VERSION
 */
const VERSION = 'v36';
const CACHE = 'schedule-' + VERSION;
const SHELL = ['./', './index.html', './manifest.json',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('schedule-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const font = /^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return res; })
      .catch(() => caches.match('./index.html')));
    return;
  }

  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
