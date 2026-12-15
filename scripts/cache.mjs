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
// Only these public game assets belong in a release. An unexpected file stops the build.
const publicAsset = /^\.\/(?:index\.html|manifest\.webmanifest|assets\/(?:index-[\w-]+\.(?:css|js)|icon\.svg|icon-(?:192|512)\.png|(?:atlas|march|champions)\.jpg))$/;
for (const file of files) {
  if (!publicAsset.test(file)) throw Error("Unexpected file in public build: " + file);
  if (/\.(?:css|js)$/.test(file) && readFileSync("dist/" + file, "utf8").includes("sourceMappingURL="))
    throw Error("Source maps must be excluded from the public build.");
}
const version = createHash("sha256");
version.update(readFileSync(new URL(import.meta.url)));
for (const file of files) version.update(readFileSync("dist/" + file));
const cache = "destiny-" + version.digest("hex").slice(0, 16);
writeFileSync(
  "dist/sw.js",
  `const CACHE=${JSON.stringify(cache)}, FILES=${JSON.stringify(files)};
self.addEventListener('install', event => event.waitUntil((async () => {
  const updating = (await caches.keys()).some(key => key.startsWith('destiny-') && key !== CACHE);
  const notify = async message => {
    for (const client of await clients.matchAll({type:'window', includeUncontrolled:true}))
      client.postMessage(message);
  };
  if (updating) await notify('destiny:updating');
  const cache = await caches.open(CACHE);
  try {
    await Promise.all([updating ? new Promise(resolve => setTimeout(resolve, 1500)) : undefined,
      cache.addAll(FILES.map(file => new Request(file, {cache: 'reload'})))]);
  } catch (error) {
    if (updating) await notify('destiny:update-failed');
    throw error;
  }
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const previous = (await caches.keys()).filter(key => key.startsWith('destiny-') && key !== CACHE);
  const windows = previous.length ? await clients.matchAll({type: 'window', includeUncontrolled: true}) : [];
  await clients.claim();
  // Navigation fetches wait for activation. Dispatch them without holding activation open.
  void Promise.allSettled(windows.filter(client => {
    // The game's own folder, so this also works when hosted in a subfolder such as /Wheel-Of-Destiny/.
    const url = new URL(client.url), home = new URL('./', location).pathname;
    return url.pathname === home || url.pathname === home + 'index.html';
  }).map(async client => {
    try {
      if (await client.navigate(client.url)) return;
    } catch { /* Ask the existing page to reload if worker navigation fails. */ }
    client.postMessage('destiny:ready');
  }));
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
