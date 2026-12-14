import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";

export async function verifyCacheUpgrade(browser, productionUrl) {
  let legacy = true;
  let release = 1;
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
      if (release === 2 && req.url === "/sw.js")
        res.end((await upstream.text()).replace('CACHE="destiny-', 'CACHE="destiny-second-'));
      else res.end(Buffer.from(await upstream.arrayBuffer()));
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
    const independent = await browser.newContext({ reducedMotion: "reduce" });
    try {
      const other = await independent.newPage();
      await other.goto(origin);
      await other.getByRole("heading", {name:"Race Wheel"}).waitFor();
      const spin = page => page.locator('[data-act="spin"]').click();
      await Promise.all([spin(link), spin(old), spin(other)]);
      await other.getByRole("heading",{name:"Wheel result"}).waitFor();
      const state = page => page.evaluate(()=>JSON.parse(localStorage.getItem("fatebound-v1-1")));
      await Promise.any([old, link].map(page => page.getByRole("heading",{name:"Wheel result"}).waitFor()));
      await Promise.any([old, link].map(page => page.locator("#notice").filter({hasText:"Another tab updated"}).waitFor()));
      assert.equal((await state(old)).spins, 1);
      assert.equal((await state(other)).spins, 1);
      assert.notEqual((await state(other)).characterId, (await state(old)).characterId);
    } finally { await independent.close(); }
    const saved=await link.evaluate(()=>localStorage.getItem("fatebound-v1-1"));
    await link.goto(origin + "/?view=race");
    await link.getByRole("heading",{name:"New character"}).waitFor();
    await link.locator('[data-act="create"]').click();
    await link.getByRole("heading",{name:"Race Wheel"}).waitFor();
    assert.equal(await link.evaluate(()=>localStorage.getItem("fatebound-v1-1")),saved);
    assert.equal(await link.evaluate(()=>localStorage.getItem("fate-slot")),"2");
    release = 2;
    const reloaded = Promise.all([old, link].map(page => page.waitForNavigation()));
    await old.evaluate(() => window.dispatchEvent(new Event("online")));
    await Promise.all([old, link].map(page => page.getByRole("heading",{name:"Maintenance in progress"}).waitFor()));
    await reloaded;
    await old.getByRole("heading",{name:"Fate Wheel"}).waitFor();
    await link.getByRole("heading",{name:"Race Wheel"}).waitFor();
    assert.equal(await old.evaluate(()=>sessionStorage.getItem("fate-slot")), "1");
    assert.equal(await link.evaluate(()=>sessionStorage.getItem("fate-slot")), "2");
    assert.equal(await old.evaluate(()=>localStorage.getItem("fatebound-v1-1")), saved);
    await Promise.all([old, link].map(page => page.locator('[data-act="spin"]').click()));
    await Promise.all([old, link].map(page => page.getByRole("heading",{name:"Wheel result"}).waitFor()));
    const spins = await old.evaluate(() => [1,2].map(id => JSON.parse(localStorage.getItem("fatebound-v1-"+id)).spins));
    assert.deepEqual(spins, [2,1]);
    await context.setOffline(true);
    await link.reload();
    await link.getByRole("heading",{name:"Fate Wheel"}).waitFor();
  } finally {
    await context.close();
    server.close();
  }
}
