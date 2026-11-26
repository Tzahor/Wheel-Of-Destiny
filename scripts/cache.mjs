import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== "sw.js")
  .map(
    (x) =>
      "./" +
      (x.parentPath + "/" + x.name)
        .replaceAll("\\", "/")
        .replace(/^.*?dist\//, ""),
  );
const version = createHash("sha256");
for (const file of files) version.update(readFileSync("dist/" + file));
const cache = "destiny-" + version.digest("hex").slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `const CACHE=${JSON.stringify(cache)}, FILES=${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(FILES.map(file => new Request(file, {cache: 'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const previous = (await caches.keys()).filter(key => key.startsWith('destiny-') && key !== CACHE);
  const windows = previous.length ? await clients.matchAll({type: 'window', includeUncontrolled: true}) : [];
  await clients.claim();
  // Navigation fetches wait for activation. Dispatch them without holding activation open.
  void Promise.allSettled(windows.filter(client => {
    const url = new URL(client.url);
    return url.pathname === '/' || url.pathname === '/index.html';
  }).map(client => client.navigate(client.url)));
  await Promise.all(previous.map(key => caches.delete(key)));
})()));
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      try {
        const response = await fetch(request, {cache:'no-cache'});
        if (response.ok || response.status < 500) return response;
      } catch { /* Use the installed shell offline. */ }
      const shell = await cache.match('./index.html');
      if (!shell) return Response.error();
      // Static hosts may canonicalize /index.html to /. Navigation with manual
      // redirects cannot consume a cached response carrying that redirect chain.
      return shell.redirected ? new Response(shell.body, {headers:shell.headers, status:shell.status}) : shell;
    }
    return (await cache.match(request)) || fetch(request);
  })());
});`,
);
