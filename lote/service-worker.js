---
layout: null
---
// Limited to /lote/. The page embeds the inventory, categories and snapshots.
const cacheName = 'ideia-lote-v153';
const page = '/lote/index.html';
const core = [
  '/assets/css/lote-catalog.css?v=5', '/assets/js/lote-catalog.js?v=5',
  '/assets/css/lote-boot-loader.css?v=2', '/assets/js/lote-boot-loader.js?v=2',
  '/assets/css/lote-game.css?v=47', '/assets/js/lote-bio-edu.js?v=3', '/assets/js/lote-motion.js?v=5', '/assets/js/weaving-patterns.js?v=1', '/assets/js/lote-game.js?v=64',
  '/js/yoga-poses.js?v=1', '/js/breathe-configs.js?v=1',
  '/talks.html', '/assets/css/talks.css', '/assets/js/talks.js',
  page, '/lote/mesh-worker.js', '/assets/js/lote-wildlife.js?v=6',
  '/assets/js/lote-nature.js?v=9', '/assets/js/lote-stone.js?v=10',
  '/assets/js/lote-garage-proposals.js?v=7', '/assets/js/lote-garage-ui.js?v=5',
  '/assets/js/lote-3d-diorama.js?v=174', '/assets/js/lote-manager.js?v=53',
  {% if site.data.lote_soundscape.stems %}'/assets/js/lote-soundscape.js?v=3',{% endif %}
  '/css/main.css', '/css/callouts.css', '/css/nimbus-pygments.css', '/css/interactive-learning.css',
  '/js/modern-effects.js', '/js/profile.js', '/js/interactive-learning.js', '/js/github-code-blocks.js',
  '/images/lote-aereo.jpg?v=4',
  '/images/lote/maya-avatar.png',
  '/images/lote/sunset-drone-paraiso.jpg',
  '/images/lote/snapshots/2026-09-pre-drone.jpg',
  '/images/lote/snapshots/2026-12-ortho.webp?v=2'
];
// Reuse the shared layout's styles for offline reloads. No third-party scripts.
const styles = [
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.2/font/bootstrap-icons.min.css',
  'https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.2/font/fonts/bootstrap-icons.woff2'
];
const photos = [
  {% for row in site.data.lote %}{% if row.tipo_registro == "biodiversidade" %}
  {{ row.thumb_url | jsonify }}, {{ row.foto_url | jsonify }},{% endif %}{% endfor %}
  {% if site.data.lote_soundscape and site.data.lote_soundscape.stems %}{% for stem in site.data.lote_soundscape.stems %}{{ stem.audioUrl | jsonify }},{% endfor %}{% endif %}
].filter(path => path && (path.startsWith('/images/lote/') || path.startsWith('/assets/audio/lote/')));

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(core)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('ideia-lote-') && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
    const cache = await caches.open(cacheName);
    await Promise.allSettled(styles.map(url => cache.add(url)));
    // A missing photo must never prevent offline use of the simulation.
    for (let i = 0; i < photos.length; i += 6) {
      await Promise.allSettled(photos.slice(i, i + 6).map(path => cache.add(path)));
    }
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET') return;
  const local = url.origin === self.location.origin;
  // Navigations outside /lote/ cannot be intercepted by this worker.
  if (local && url.pathname === '/lote/talks.html') {
    event.respondWith(caches.open(cacheName).then(cache => cache.match('/talks.html')));
    return;
  }
  const navigation = local && (url.pathname === '/lote/' || url.pathname === page);
  const meshWorker = local && url.pathname === '/lote/mesh-worker.js';
  const asset = local && (meshWorker || core.includes(url.pathname + url.search) || photos.includes(url.pathname));
  const style = styles.includes(url.origin + url.pathname);
  if (!navigation && !asset && !style) return;

  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const key = navigation ? page : (meshWorker ? '/lote/mesh-worker.js' : (style ? url.origin + url.pathname : request));
    const saved = await cache.match(key);
    if (saved && !navigation && !meshWorker) return saved;
    try {
      const response = await fetch(request);
      if (response.ok || (style && response.type === 'opaque')) {
        await cache.put(key, response.clone()).catch(() => {});
      }
      return response;
    } catch (error) {
      if (saved) return saved;
      throw error;
    }
  })());
});
