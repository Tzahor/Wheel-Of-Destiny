const CACHE="destiny-72ece59d25592292", FILES=["./index.html","./manifest.webmanifest","./assets/atlas.jpg","./assets/champions.jpg","./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./assets/index-CGzsLMjB.js","./assets/march.jpg"];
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
    const url = new URL(client.url);
    return url.pathname === '/' || url.pathname === '/index.html';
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
});