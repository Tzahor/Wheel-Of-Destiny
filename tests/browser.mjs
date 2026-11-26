import { chromium, firefox, webkit } from "playwright-core";
import { verifyCacheUpgrade } from "./cache-upgrade.mjs";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
const port = Number(process.env.QA_PORT || 4381),
  url = "http://127.0.0.1:" + port,
  server = spawn(process.execPath, ["scripts/server.mjs"], {
    env: {
      ...process.env,
      PORT: String(port),
      SAVE_DIR: mkdtempSync(join(tmpdir(), "destiny-qa-")),
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
let browser;
const errors = [];
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("QA server failed");
    }),
  ]);
  browser = await chromium.launch(
    process.env.BROWSER_PATH
      ? { executablePath: process.env.BROWSER_PATH }
      : { channel: "msedge" },
  );
  mkdirSync("qa", { recursive: true });
  const desktop = await browser.newContext({
      viewport: { width: 1440, height: 960 },
      reducedMotion: "reduce",
    }),
    p = await desktop.newPage();
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await p.goto(url);
  const click = (a, page = p) =>
    page
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
  const state = (page = p) =>
    page.evaluate(() =>
      JSON.parse(
        localStorage.getItem(
          "fatebound-v1-" + (localStorage.getItem("fate-slot") || 1),
        ),
      ),
    );
  await p.locator("#dial").waitFor();
  await p.screenshot({ path: "qa/desktop.png", fullPage: true });
  assert.ok((await p.locator("#dial").boundingBox()).width > 500);
  await click("open:Wheel library");
  for (const label of ["Power selection", "Weapon type"]) {
    await p.locator("#wheel-list").selectOption({ label });
    assert.equal(await p.locator("dialog .row").count(), 100);
  }
  await click("close");
  assert.equal((await state()).spins, 0);
  const cdp = await desktop.newCDPSession(p);
  const manifest = await cdp.send("Page.getAppManifest");
  assert.deepEqual(manifest.errors, []);
  assert.equal(JSON.parse(manifest.data).display, "standalone");
  await click("open:Probabilities");
  assert.match(await p.locator("dialog").innerText(), /Dragon/);
  await click("close");
  await click("spin");
  await p.getByRole("heading", { name: "Wheel result" }).waitFor();
  assert.equal((await state()).spins, 1);
  const landed = await p.evaluate(() => {
    const svg = document.querySelector("#dial");
    const point = new DOMPoint(200, 70).matrixTransform(svg.getScreenCTM());
    const rotor = document.querySelector("#rotor");
    const local = point.matrixTransform(rotor.getScreenCTM().inverse());
    return Array.from(rotor.querySelectorAll("path.wedge"))
      .find((path) => path.isPointInFill(local))
      ?.parentElement.querySelector("title").textContent;
  });
  assert.ok(landed?.startsWith((await state()).last + " ·"));
  await p.reload();
  assert.equal((await state()).spins, 1);
  await click("open:Save slots");
  await click("cloud:create");
  await p.waitForFunction(
    () => document.querySelector("#code")?.value.length === 48,
  );
  const code = await p.locator("#code").inputValue();
  await click("close");
  const mobile = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
      reducedMotion: "reduce",
    }),
    m = await mobile.newPage();
  m.on("pageerror", (e) => errors.push(e.message));
  await m.goto(url);
  await m.screenshot({ path: "qa/mobile.png", fullPage: true });
  assert.ok(
    await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("menu", m);
  await click("open:Save slots", m);
  await m.locator("#code").fill(code);
  m.once("dialog", (d) => d.accept());
  await click("cloud:load", m);
  await m.waitForFunction(
    () => JSON.parse(localStorage.getItem("fatebound-v1-1")).spins === 1,
  );
  assert.equal((await state(m)).last, (await state()).last);
  await click("slot:2", m);
  await m.locator("#name").fill("Lark");
  await click("create", m);
  while ((await state(m)).phase === "creation") {
    await click("spin", m);
    await click("close", m);
  }
  assert.equal((await state(m)).phase, "road");
  assert.equal((await state(m)).traits.length, 13);
  const creationSpins = (await state(m)).spins;
  await click("menu", m);
  await click("open:Ranking ladder", m);
  await click("rank", m);
  assert.match(await m.locator("dialog").innerText(), /Lark/);
  await click("close", m);
  await m.evaluate(() => navigator.serviceWorker.ready);
  await m.reload();
  await m.waitForFunction(() => !!navigator.serviceWorker.controller);
  await mobile.setOffline(true);
  await m.reload();
  await m.locator("#dial").waitFor();
  await click("spin", m);
  await click("close", m);
  assert.equal((await state(m)).spins, creationSpins + 1);
  const first = await fetch(url + "/api/saves/1", {
    headers: { Authorization: "Bearer " + code },
  }).then((r) => r.json());
  const conflict = await fetch(url + "/api/saves/1", {
    method: "PUT",
    headers: { Authorization: "Bearer " + code },
    body: JSON.stringify({ state: first.state, revision: 0 }),
  });
  assert.equal(conflict.status, 409);
  for (const [engineName, engine, width] of [
    ["Firefox", firefox, 1024],
    ["WebKit", webkit, 768],
  ]) {
    const other = await engine.launch({ timeout: 15000 });
    try {
      const page = await other.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(url);
      await page.locator("#dial").waitFor();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await click("spin", page);
      await page.getByRole("heading", { name: "Wheel result" }).waitFor();
      await click("close", page);
      assert.equal((await state(page)).spins, 1);
      await page.reload();
      assert.equal((await state(page)).spins, 1);
      console.log(
        engineName + " passed wheel, save reload and viewport checks.",
      );
    } finally {
      await other.close();
    }
  }
  const campaign = await browser.newPage({ reducedMotion: "reduce" });
  await campaign.goto(url);
  campaign.on("pageerror", (e) => errors.push(e.message));
  async function turn() {
    await click("spin", campaign);
    await click("close", campaign);
  }
  await campaign.evaluate(() => (Math.random = () => 0));
  await turn();
  await turn();
  await campaign.evaluate(() => (Math.random = () => 0.6));
  await turn();
  await campaign.evaluate(() => (Math.random = () => 0));
  await turn();
  await campaign
    .getByRole("heading", { name: "Ember lance strength Wheel" })
    .waitFor();
  await turn();
  await campaign
    .getByRole("heading", { name: "Ember lance control Wheel" })
    .waitFor();
  while ((await state(campaign)).phase === "creation") await turn();
  await click("open:Travel stance", campaign);
  await click("route:Bold", campaign);
  for (let chapter = 0; chapter < 5; chapter++) {
    await campaign.evaluate(() => (Math.random = () => 0));
    for (let step = 0; step < 4; step++) {
      await turn();
      await click("choice:aid", campaign);
    }
    await turn();
    await campaign.evaluate(() => (Math.random = () => 0.99));
    while ((await state(campaign)).phase === "fight")
      await click("fight:strike", campaign);
    while ((await state(campaign)).phase === "thread") await turn();
  }
  assert.equal((await state(campaign)).bossesDefeated, 5);
  await campaign.evaluate(() => (Math.random = () => 0.99));
  await turn();
  assert.equal((await state(campaign)).foe, "Sovereign of Ash");
  while ((await state(campaign)).phase === "fight")
    await click("fight:strike", campaign);
  assert.equal((await state(campaign)).phase, "ending");
  await campaign.getByRole("heading", { name: "The beacon burns" }).waitFor();
  await click("prestige", campaign);
  assert.equal((await state(campaign)).prestige, 1);
  const interrupted = await browser.newPage();
  await interrupted.goto(url);
  await interrupted.evaluate(() => {
    const spin = document.querySelector('[data-act="spin"]');
    spin.click();
    spin.click();
  });
  await interrupted.reload();
  assert.equal((await state(interrupted)).spins, 1);
  await click("open:Save slots", interrupted);
  const downloadEvent = interrupted.waitForEvent("download");
  await click("export", interrupted);
  const download = await downloadEvent;
  const file = await download.path();
  interrupted.once("dialog", (d) => d.accept());
  await interrupted.locator("#import").setInputFiles(file);
  await interrupted.waitForFunction(
    () => !document.querySelector("dialog").open,
  );
  assert.equal((await state(interrupted)).spins, 1);
  console.log(
    "Complete campaign and prestige passed through browser controls.",
  );
  assert.deepEqual(errors, []);
  await verifyCacheUpgrade(browser, url);
  console.log(
    "PASS upgrade with legacy tabs open, direct Race Wheel entry and original slot preservation.",
  );
  console.log(
    "PASS desktop and mobile layouts, saved spin, route selection, branching creation and ranking ladder, offline reload and play, authenticated cross-context restore, stale-write rejection, browser errors.",
  );
} finally {
  await browser?.close();
  server.kill();
}
