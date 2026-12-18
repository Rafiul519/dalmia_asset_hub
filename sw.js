/* Plant Asset Hub - service worker
 *
 * Makes the app installable and lets it open without a network.
 * Strategy: NETWORK FIRST for this site's own files, so after you deploy a
 * change you always get the new version when online; the saved copy is only
 * used when the network fails or is very slow.
 * The API (another domain) is never touched or cached here.
 */
const CACHE = "plant-asset-hub-v1";
const NETWORK_TIMEOUT_MS = 6000;

const PRECACHE = [
  "./",
  "./index.html",
  "./style.css",
  "./app.js",
  "./splash.js",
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

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), ms);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); }
    );
  });
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await withTimeout(fetch(request), NETWORK_TIMEOUT_MS);
    if (response && response.ok && response.type === "basic") {
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const saved = await cache.match(request, { ignoreSearch: true });
    if (saved) { return saved; }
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

  event.respondWith(networkFirst(request));
});
