import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";

export async function verifyCacheUpgrade(browser, productionUrl) {
  let legacy = true;
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    if (legacy && req.url === "/sw.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end(`self.oninstall=e=>e.waitUntil(caches.open('destiny-legacy').then(c=>c.add('/index.html')));
        self.onactivate=e=>e.waitUntil(clients.claim());
        self.onfetch=e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('/index.html'))};`);
    } else if (legacy) {
      res.setHeader("Content-Type", "text/html");
      res.end("<h1>Legacy adventure</h1><script>navigator.serviceWorker.register('/sw.js')</script>");
    } else if (req.url === "/index.html") {
      res.writeHead(301,{Location:"/"});
      res.end();
    } else {
      const upstream = await fetch(productionUrl + req.url);
      res.writeHead(upstream.status, {"Content-Type":upstream.headers.get("content-type")});
      res.end(Buffer.from(await upstream.arrayBuffer()));
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const origin = "http://127.0.0.1:" + server.address().port;
  const context = await browser.newContext();
  try {
    const old = await context.newPage();
    await old.goto(origin);
    await old.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const link = await context.newPage();
    await link.goto(origin + "/?view=race");
    await link.getByRole("heading",{name:"Legacy adventure"}).waitFor();
    legacy = false;
    await old.evaluate(async()=>{const r=await navigator.serviceWorker.ready;void r.update()});
    await link.getByRole("heading",{name:"Race Wheel"}).waitFor({timeout:12000});
    assert.equal(await link.locator("path.wedge").count(),24);
    await old.getByRole("heading",{name:"Race Wheel"}).waitFor();
    await link.locator('[data-act="spin"]').click();
    await link.getByRole("heading",{name:"Wheel result"}).waitFor();
    const saved=await link.evaluate(()=>localStorage.getItem("fatebound-v1-1"));
    await link.goto(origin + "/?view=race");
    await link.getByRole("heading",{name:"New character"}).waitFor();
    await link.locator('[data-act="create"]').click();
    await link.getByRole("heading",{name:"Race Wheel"}).waitFor();
    assert.equal(await link.evaluate(()=>localStorage.getItem("fatebound-v1-1")),saved);
    assert.equal(await link.evaluate(()=>localStorage.getItem("fate-slot")),"2");
    await context.setOffline(true);
    await link.reload();
    await link.getByRole("heading",{name:"Race Wheel"}).waitFor();
  } finally {
    await context.close();
    server.close();
  }
}
