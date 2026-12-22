/* MAGNIFIED AI service worker. Its only job is to show offline.html when a page can't be loaded.
   Pages always come from the network, so a new deploy shows up straight away, and chats, files, images and
   sign-in requests are never touched or stored here. Change VERSION whenever offline.html changes. */
const VERSION = "v1";
const CACHE = "magnified-offline-" + VERSION;
const OFFLINE = "/offline.html";

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const r = await fetch(OFFLINE, { cache: "reload" });
    if (!r.ok) throw new Error("offline page: " + r.status);
    // Stored as a fresh response: browsers refuse to open a page from one that was redirected (such as /offline.html -> /offline).
    const page = new Response(await r.blob(), { headers: { "Content-Type": "text/html; charset=utf-8" } });
    await (await caches.open(CACHE)).put(OFFLINE, page);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("magnified-offline-") && k !== CACHE) await caches.delete(k);
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable(); // no added wait when online
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate" || e.request.method !== "GET") return;
  const { pathname } = new URL(e.request.url);
  if (pathname.startsWith("/.netlify/") || pathname.startsWith("/api/")) return; // sign-in and account addresses
  e.respondWith((async () => {
    try {
      return (await e.preloadResponse) || (await fetch(e.request));
    } catch (err) {
      return (await caches.match(OFFLINE, { cacheName: CACHE })) || Response.error();
    }
  })());
});
