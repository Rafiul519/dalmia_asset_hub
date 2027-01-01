/* Plant Asset Hub - service worker
 *
 * Makes the app installable and lets it open without a network.
 * Strategy: STALE-WHILE-REVALIDATE for this site's own files. The app opens
 * instantly from the saved copy, and a fresh copy is downloaded in the
 * background. After you deploy a change, the new version shows up the NEXT
 * time you open the app (open twice, or close and reopen once).
 * The API (another domain) is never touched or cached here.
 */
const CACHE = "plant-asset-hub-v5";

const PRECACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./tip-card.js",
  "./pwa.js",
  "./manifest.webmanifest",
  "./icon-192.png",
  "./icon-512.png",
  "./logo.png",
  "./add-request.html",
  "./add-request.css",
  "./add-request.js",
  "./asset-details.html",
  "./asset-details.css",
  "./asset-details_1.js",
  "./share-image.js",
  "./edit-request.html",
  "./edit-request.css",
  "./edit-request.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // one missing file must not stop the install
      .then((cache) => Promise.all(PRECACHE.map((url) => cache.add(url).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function staleWhileRevalidate(event) {
  const request = event.request;
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, { ignoreSearch: true });

  const refresh = fetch(request).then((response) => {
    if (response && response.ok && response.type === "basic") {
      cache.put(request, response.clone());
    }
    return response;
  });

  if (saved) {
    event.waitUntil(refresh.catch(() => {}));   // update quietly in background
    return saved;
  }

  // nothing saved yet (first visit): go to the network
  try {
    return await refresh;
  } catch (error) {
    if (request.mode === "navigate") {
      const home = await cache.match("./index.html");
      if (home) { return home; }
    }
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") { return; }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) { return; }   // API etc: leave to the browser

  event.respondWith(staleWhileRevalidate(event));
});
