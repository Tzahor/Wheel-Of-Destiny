import { fresh, resolve } from "../src/engine.ts";
import { devHash } from "../src/devlock.ts";
import { chromium, firefox, webkit } from "playwright-core";
import { reviewSessions } from "./session-review.mjs";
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
async function assertPhoneLayout(page) {
  await page.locator("#dial").waitFor();
  const layout = await page.evaluate(() => ({
    theme: getComputedStyle(document.documentElement).getPropertyValue("--bg").trim(),
    sidebar: getComputedStyle(document.querySelector(".sidebar")).visibility,
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
    dial: document.querySelector("#dial").getBoundingClientRect().width,
  }));
  assert.equal(layout.theme,"#101412");
  assert.equal(layout.sidebar,"hidden");
  assert.ok(layout.width <= layout.viewport);
  assert.ok(layout.dial >= layout.viewport * 0.65 && layout.dial <= layout.viewport);
}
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
      : { channel: process.env.BROWSER_CHANNEL || "msedge" }, // CI sets BROWSER_CHANNEL=chromium
  );
  // Result popups are the default flow under test; the quick-results setting is on by default, so start every context with it off unless a test saves its own settings.
  const popupsOn = () => { if (!localStorage.getItem("fate-settings")) localStorage.setItem("fate-settings", JSON.stringify({ quick: false })); };
  const keepPopups = (b) => {
    const newContext = b.newContext.bind(b);
    b.newContext = async (options) => { const context = await newContext(options); await context.addInitScript(popupsOn); return context; };
    b.newPage = async (options) => (await b.newContext(options)).newPage();
    return b;
  };
  keepPopups(browser);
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
  const click = async (a, page = p) => {
    await page
      .locator('[data-act="' + a + '"]:visible')
      .first()
      .click();
    await page.locator('#app[aria-busy="true"]').waitFor({ state: "hidden" });
  };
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
  // Land on Treasure: a Battle roll would also turn the enemy wheel and open a fight instead.
  await p.evaluate(() => (Math.random = () => 0.45));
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
  await mobile.route("**/*.css",route => route.abort());
  await m.goto(url);
  await assertPhoneLayout(m);
  await m.screenshot({ path: "qa/mobile.png", fullPage: true });
  assert.ok(
    await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("menu", m);
  await click("open:Save slots", m);
  await m.locator("#code").fill(code);
  await click("cloud:load", m);
  await m.getByRole("heading", { name: "Are you sure?" }).waitFor();
  await click("confirm-yes", m);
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
  await click("publish", m);
  assert.match(await m.locator("dialog").innerText(), /Lark/);
  await m.locator("#global-standings").getByText(/Lark/).waitFor();
  const observer=await browser.newPage();
  await observer.goto(url);
  await click("open:Ranking ladder",observer);
  await observer.locator("#global-standings").getByText(/Lark/).waitFor();
  const standings=await (await observer.request.get(url+"/api/ladder")).json();
  assert.deepEqual(Object.keys(standings.entries[0]).sort(),["level","name","race","score","wins"]);
  await click("rank",m);
  await click("publish",m);
  await click("ladder-refresh",observer);
  await observer.locator("#global-standings").getByText(/Lark/).waitFor();
  assert.equal(await observer.locator("#global-standings details").count(),1);
  await observer.close();
  await click("close", m);
  await m.evaluate(() => navigator.serviceWorker.ready);
  await m.reload();
  await m.waitForFunction(() => !!navigator.serviceWorker.controller);
  await mobile.setOffline(true);
  await m.reload();
  await assertPhoneLayout(m);
  await click("menu",m);
  await click("open:Changelog",m);
  assert.match(await m.locator(".release-notes[open] summary").innerText(),/Version 27/);
  const oldest=m.locator(".release-notes").filter({hasText:"Version 14"});
  await oldest.locator("summary").click();
  assert.match(await oldest.locator("ul").innerText(),/confirmation/);
  await click("close",m);
  await m.locator("#dial").waitFor();
  await click("spin", m);
  await click("close", m);
  // A Battle result turns the enemy wheel straight away, so it counts two spins.
  const afterSpin = await state(m);
  assert.equal(afterSpin.spins - creationSpins, afterSpin.lastAdventure === "Battle" ? 2 : 1);
  const first = await fetch(url + "/api/saves/1", {
    headers: { Authorization: "Bearer " + code },
  }).then((r) => r.json());
  const conflict = await fetch(url + "/api/saves/1", {
    method: "PUT",
    headers: { Authorization: "Bearer " + code },
    body: JSON.stringify({ state: first.state, revision: 0 }),
  });
  assert.equal(conflict.status, 409);
  const saveEndpoint = url + "/api/saves/1";
  assert.equal((await fetch(saveEndpoint)).status, 401);
  const independentCode = (await import("node:crypto")).randomBytes(24).toString("hex");
  const privateHeaders = { Authorization: "Bearer " + independentCode };
  assert.equal((await fetch(saveEndpoint, {headers: privateHeaders})).status, 404);
  const secondCharacter = {...first.state, name: "Second traveller"};
  assert.equal((await fetch(saveEndpoint, {method:"PUT", headers: privateHeaders,
    body: JSON.stringify({revision:0, state:secondCharacter})})).status, 200);
  const original = await fetch(saveEndpoint, {headers:{Authorization:"Bearer " + code}}).then(r => r.json());
  assert.deepEqual(original, first);
  for (const [engineName, engine, width] of [
    ["Firefox", firefox, 1024],
    ["WebKit", webkit, 393],
  ]) {
    const other = keepPopups(await engine.launch({ timeout: 15000 }));
    try {
      const page = await other.newPage({
        viewport: { width, height: 900 },
        reducedMotion: "reduce",
      });
      page.on("pageerror", (e) => errors.push(e.message));
      if (engine === webkit) await page.route("**/*.css",route => route.abort());
      await page.goto(url);
      if (engine === webkit) await assertPhoneLayout(page);
      await page.locator("#dial").waitFor();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.evaluate(() => (Math.random = () => 0.45));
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
  const animated = await browser.newPage({ reducedMotion:"no-preference" });
  await animated.addInitScript(() => localStorage.setItem("fate-settings", JSON.stringify({duration:0.3, reduced:false, mute:true, quick:false})));
  await animated.goto(url);
  const roll = async probability => {
    await animated.evaluate(n => Math.random = () => n, probability);
    await click("spin",animated);
  };
  const advance = async probability => { await roll(probability); await click("close",animated); };
  await advance(0.15); // Dragon
  await advance(0); await advance(0);
  await roll(0.195); // Heavy wings
  assert.match(await animated.locator("#panel").innerText(),/Subtract 2 from your Speed roll/);
  await click("close",animated);
  await animated.evaluate(() => Math.random = () => 0);
  await animated.locator('[data-act="spin"]').click();
  await animated.locator(".modifier-reveal").filter({hasText:"Original roll"}).waitFor();
  await animated.locator(".modifier-reveal").filter({hasText:"Dragon +3 Strength"}).waitFor();
  await animated.getByRole("heading",{name:"Sturdy",exact:true}).waitFor();
  assert.equal(await animated.locator("#panel .rank-meter i.lit").count(),4);
  await click("close",animated);
  await advance(0); // Intelligence
  await roll(0); // Speed
  assert.match(await animated.locator("#panel .rank-breakdown").innerText(),/Rolled 1.*Dragon \+1.*Heavy wings -2.*0/);
  await click("close",animated);
  await animated.reload();
  await click("open:Character",animated);
  assert.match(await animated.locator("#panel").innerText(),/Your wings weigh you down/);
  await animated.close();
  const adventure = await browser.newPage({reducedMotion:"reduce"});
  const enter = async (changes, rng) => {
    await adventure.goto(url);
    await adventure.evaluate(save => localStorage.setItem("fatebound-v1-1",JSON.stringify(save)), {...fresh("Scout",false),...changes});
    await adventure.reload();
    await adventure.evaluate(n => Math.random = () => n,rng);
  };
  await enter({bag:["Vesper charm","Roadwarden ring"],affixes:["Keen","Warded"],equipped:"Vesper charm",
    reserveWeapons:[{name:"Star wand",mastery:4}]},0);
  await click("open:Inventory",adventure);
  await click("sell:Vesper charm",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Epic.*14 gold/);
  await adventure.getByRole("button",{name:"Keep relic",exact:true}).click();
  assert.equal((await state(adventure)).gold,25);
  await click("sell:Vesper charm",adventure);await click("confirm-sale:Vesper charm",adventure);
  await click("sell:Roadwarden ring",adventure);
  await click("sell-weapon:Star wand",adventure);
  await adventure.reload();
  assert.equal((await state(adventure)).gold,57);
  assert.equal((await state(adventure)).reserveWeapons.length,0);
  await enter({phase:"ending",campaignWon:true,bossesDefeated:5},0);
  const victor=(await state(adventure)).characterId;
  await click("continue-journey",adventure);
  await adventure.reload();
  assert.equal((await state(adventure)).characterId,victor);
  assert.equal((await state(adventure)).phase,"road");
  await click("open:Achievements",adventure);
  assert.match(await adventure.locator(".row").filter({hasText:"Beacon bearer"}).innerText(),/Earned/);
  await enter({bag:["Vesper charm"],affixes:["Keen"],equipped:"Vesper charm",
    reserveWeapons:[{name:"Star wand",mastery:4}]},0);
  await click("open:Inventory",adventure);
  await click("open:Bulk sell",adventure);
  await adventure.locator('[data-sale="Vesper charm"]').check();
  await adventure.locator('[data-sale="Star wand"]').check();
  await click("open:Review sale",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Epic relic.*Equipped/s);
  assert.match(await adventure.locator("#sale-total").innerText(),/2 selected.*27 gold/);
  await click("open:Bulk sell",adventure);
  assert.equal(await adventure.locator("[data-sale]:checked").count(),2);
  assert.equal((await state(adventure)).gold,25);
  await click("open:Review sale",adventure);
  await click("bulk-confirm",adventure);
  await adventure.reload();
  assert.equal((await state(adventure)).gold,52);
  assert.equal((await state(adventure)).bag.length,0);
  await enter({phase:"enemy"},.999);
  assert.equal(await adventure.locator("#dial .slice").count(),6);
  await click("spin",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Nullweave Stalker.*Vulnerable to physical/s);
  await click("close",adventure);
  assert.match(await adventure.locator(".encounter").innerText(),/Resists magic/);
  await enter({phase:"fight",foe:"Ironroot Colossus",enemyHp:100,enemyMax:100},.5);
  await adventure.setViewportSize({width:390,height:760});
  assert.deepEqual(await adventure.locator(".damage-tile b").allTextContents(),["—","—"]);
  await click("fight:strike",adventure);
  const exchange = await state(adventure);
  const exchangeText = [String(100-exchange.enemyHp),String(32-exchange.hp)];
  assert.deepEqual(await adventure.locator(".damage-tile b").allTextContents(),exchangeText);
  await adventure.reload();
  assert.deepEqual(await adventure.locator(".damage-tile b").allTextContents(),exchangeText);
  assert.ok(await adventure.locator(".exchange").evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
  await adventure.setViewportSize({width:1280,height:720});
  const dragon = fresh();
  for (const choice of ["Dragon","Ordinary fate","0","None","1","1","1","1","1","No","1","Evolve"])
    resolve(dragon,choice);
  await enter(dragon,.999);
  await adventure.getByRole("heading",{name:"Dragon Evolution Wheel"}).waitFor();
  await click("spin",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Ancient Dragon/);
  assert.match(await adventure.locator("#panel").innerText(),/Legendary Dragon evolution.*\+5 Power/);
  await adventure.reload();
  assert.ok(!(await adventure.locator("#dial .slice title").allTextContents()).some(t => t.startsWith("Evolve")));
  await click("open:Character",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Ancient Dragon/);
  await enter({...fresh(),rolls:["Human","Ordinary fate","0","None","1","1","1","1","1","Yes"]},0);
  await click("spin",adventure);
  await adventure.getByRole("img",{name:"Iron glaive",exact:true}).waitFor();
  await click("close",adventure);
  await adventure.reload();
  await adventure.getByRole("heading",{name:/Iron glaive mastery wheel/i}).waitFor();
  await adventure.evaluate(()=>Math.random=()=>.999);
  await click("spin",adventure);
  assert.equal((await state(adventure)).weaponMastery,15);
  assert.equal((await state(adventure)).phase,"road");
  await enter({phase:"activity",activity:"Armory",prizes:["Battle"]},0);
  await click("spin",adventure);
  await adventure.getByRole("img",{name:"Iron glaive",exact:true}).waitFor();
  await click("close",adventure);
  await adventure.evaluate(() => Math.random = () => .999);
  await click("spin",adventure);
  assert.match(await adventure.locator("#panel .rank-label").innerText(),/mythic/i);
  assert.equal(await adventure.locator(".reveal h2").evaluate(el => getComputedStyle(el).color),"rgb(255, 133, 135)");
  assert.match(await adventure.locator("#panel").innerText(),/Each weapon keeps its own mastery/);
  await click("close",adventure);
  await enter({gold:60,shards:8},0);
  await click("open:Inventory",adventure);
  const strikeDamage = () => adventure.locator("#panel .row").filter({hasText:"Strike damage"}).innerText();
  const lowDamage = async () => Number((await strikeDamage()).match(/(\d+)–/)[1]);
  const baseDamage = await lowDamage();
  await click("upgrade",adventure);
  assert.equal(await lowDamage(),baseDamage + 1);
  await click("enchant",adventure);
  assert.equal(await lowDamage(),baseDamage + 4);
  for (const [rng, heading] of [[0,"Failed to open vault"],[0.99,"Vault opened"]]) {
    await enter({phase:"choice",event:"Discovery"},rng);
    await click("choice:search",adventure);
    await adventure.getByRole("heading",{name:heading,exact:true}).waitFor();
    assert.match(await adventure.locator("#panel").innerText(),/needed 10/);
    await click("close",adventure);
  }
  await enter({phase:"thread",event:"Blessing"},0);
  await click("spin",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/1 permanent ward/);
  await click("close",adventure);
  await enter({phase:"loot",bag:["Roadwarden ring","Briar amulet","Moonsteel edge","Vesper charm"],affixes:Array(4).fill("Keen")},0);
  await click("spin",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Legendary relic.*5 base damage.*Keen.*Equip at level 2/);
  await click("close",adventure);
  await adventure.reload();
  await click("open:Inventory",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Legendary relic.*5 base damage.*Keen/);
  await enter({phase:"choice",event:"Encounter",gold:42,reserveWeapons:[{name:"Star wand",mastery:6}],weaponMastery:3},0);
  assert.match(await adventure.locator(".money").innerText(),/Gold 42/);
  await click("choice:trade",adventure);
  assert.match(await adventure.locator(".money").innerText(),/Gold 36/);
  await click("open:Inventory",adventure);
  await click("wield:Star wand",adventure);
  assert.equal((await state(adventure)).weaponMastery,6);
  await adventure.reload(); await click("open:Inventory",adventure);
  assert.match(await adventure.locator('#panel .row').filter({hasText:"Star wand"}).first().innerText(),/6\/15/);
  await click("wield:Ash bow",adventure);
  assert.equal((await state(adventure)).weaponMastery,3);
  await enter({ ...fresh(), rolls:["Human","Ordinary fate","1"] },0.525);
  await click("spin",adventure);
  assert.match(await adventure.locator("#panel").innerText(),/Wellspring/);
  assert.match(await adventure.locator("#panel").innerText(),/5 mana after paying the cast cost/);
  await adventure.close();
  // Quick results must never swallow a creation roll: every roll, weapon included, opens its window.
  const quickCreation = await browser.newPage({ reducedMotion: "reduce" });
  await quickCreation.addInitScript(() => localStorage.setItem("fate-settings", JSON.stringify({ quick: true })));
  await quickCreation.goto(url);
  await quickCreation.evaluate(() => (Math.random = () => 0.7)); // rolls a real weapon, not Unarmed
  let weaponWindows = 0;
  for (let rolls = 0; (await state(quickCreation)).phase === "creation" && rolls < 60; rolls++) {
    await click("spin", quickCreation);
    await quickCreation.getByRole("heading", { name: "Wheel result" }).waitFor({ timeout: 5000 });
    if (await quickCreation.locator("#panel .weapon-picture").count()) weaponWindows++;
    await click(await quickCreation.locator('#panel [data-act="open:Your hero"]').count() ? "open:Your hero" : "close", quickCreation);
  }
  assert.ok(weaponWindows >= 1, "the rolled weapon shows its picture with quick results on");
  await quickCreation.close();
  // Developer wheel tester: locked until unlocked, never touches the save, and can spin any wheel repeatedly.
  const locked = await browser.newPage({ reducedMotion: "reduce" });
  await locked.goto(url);
  await locked.locator('header [data-act="open:Settings"]').click();
  assert.equal(await locked.locator('[data-act="open:Developer tools"]').count(), 0, "the tester is hidden until unlocked");
  await locked.close();
  const dev = await browser.newPage({ reducedMotion: "reduce" });
  await dev.addInitScript((hash) => localStorage.setItem("fate-dev", hash), devHash);
  await dev.goto(url);
  await dev.locator('header [data-act="open:Settings"]').click();
  await dev.locator("details.dev summary").click();
  await click("open:Developer tools", dev);
  // The app writes the first save after an async lock at load, so wait for it before taking the snapshot.
  await dev.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith("fatebound")));
  const before = await dev.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith("fatebound"))));
  await dev.locator("#dev-wheel").selectOption({ label: "Weapon type" });
  await click("dev-spin:10", dev);
  assert.match(await dev.locator("#panel").innerText(), /10 spins on this wheel/);
  assert.equal(await dev.locator("#panel .weapon-picture").count(), 1, "the rolled weapon shows its picture");
  assert.equal(await dev.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith("fatebound")))), before, "testing wheels leaves saves alone");
  await dev.close();
  const campaign = await browser.newPage({ reducedMotion: "reduce" });
  await campaign.goto(url);
  await campaign.locator('header [data-act="open:Settings"]').click();
  await click("difficulty:Brutal",campaign);
  assert.equal((await state(campaign)).difficulty,"Brutal");
  await click("difficulty:Easy",campaign);
  await click("close",campaign);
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
  // The last adventure wedge is Train. Practice strength, then verify the
  // higher floor and struck-through ranks on the next visit after a reload.
  await campaign.evaluate(() => (Math.random = () => 0.999));
  await turn();
  await campaign.evaluate(() => (Math.random = () => 0));
  await turn();
  await campaign.evaluate(() => (Math.random = () => 0.999));
  await click("spin", campaign);
  assert.equal(await campaign.locator("#panel .rank-meter i.lit").count(),15);
  await click("close",campaign);
  await turn();
  await campaign.evaluate(() => (Math.random = () => 0));
  await turn();
  await campaign.reload();
  // Strength is now rank 15, so the Training Wheel skips it; the next attribute's
  // struck ranks and open wedges still cover all fifteen ranks.
  assert.notEqual((await state(campaign)).training, "Strength");
  assert.equal(await campaign.locator(".training-track del").count() + await campaign.locator("path.wedge").count(),15);
  await turn();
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
    await campaign.getByRole("heading",{name:/^You defeated /}).waitFor();
    await click("close",campaign);
    while ((await state(campaign)).phase === "activity") await turn();
    while ((await state(campaign)).phase === "thread") await turn();
  }
  assert.equal((await state(campaign)).bossesDefeated, 5);
  // Prepare for the Sovereign using the rewards earned on this journey.
  await click("open:Skill tree",campaign);
  while ((await state(campaign)).skill) await click("train:wards",campaign);
  await click("close",campaign);
  await click("open:Inventory",campaign);
  await click("enchant",campaign);
  await click("upgrade",campaign);
  await click("close",campaign);
  await campaign.evaluate(() => (Math.random = () => 0.99));
  await turn();
  assert.equal((await state(campaign)).foe, "Sovereign of Ash");
  while ((await state(campaign)).phase === "fight")
    await click("fight:strike", campaign);
  await campaign.getByRole("heading",{name:"You defeated Sovereign of Ash"}).waitFor();
  await click("close",campaign);
  while ((await state(campaign)).phase === "activity") await turn();
  assert.equal((await state(campaign)).phase, "ending");
  await campaign.getByRole("heading", { name: "The beacon burns" }).waitFor();
  await click("open:Ranking ladder",campaign);
  await click("rank",campaign);
  await click("publish",campaign);
  const winnerView=await browser.newPage();
  await winnerView.goto(url);await click("open:Ranking ladder",winnerView);
  const portrait=winnerView.locator("#global-standings .champion-thumb").first();
  await portrait.waitFor();
  assert.equal(await portrait.evaluate(async img=>{await img.decode();return img.naturalWidth;}),224);
  await winnerView.close();await click("close",campaign);
  await click("prestige", campaign);
  await click("prestige-boon:Heirloom", campaign);
  assert.equal((await state(campaign)).prestige, 0, "prestige asks before resetting");
  await click("confirm-yes", campaign);
  assert.equal((await state(campaign)).prestige, 1);
  assert.deepEqual((await state(campaign)).boons, ["Heirloom"]);
  assert.equal((await state(campaign)).bag.length, 1, "the Heirloom boon grants a relic");
  const interrupted = await browser.newPage();
  await interrupted.goto(url);
  await interrupted.locator('[data-act="spin"]').waitFor();
  await interrupted.evaluate(() => {
    const spin = document.querySelector('[data-act="spin"]');
    spin.click();
    spin.click();
  });
  await interrupted.waitForFunction(() => document.body.classList.contains("spinning"));
  await interrupted.reload();
  assert.equal((await state(interrupted)).spins, 1);
  await click("open:Save slots", interrupted);
  const downloadEvent = interrupted.waitForEvent("download");
  await click("export", interrupted);
  const download = await downloadEvent;
  const file = await download.path();
  await interrupted.locator("#import").setInputFiles({ name: "notes.json", mimeType: "application/json", buffer: Buffer.from("not a save") });
  await interrupted.getByText("That file is not a readable save.").first().waitFor();
  assert.equal((await state(interrupted)).spins, 1);
  await interrupted.locator("#import").setInputFiles(file);
  await interrupted.getByRole("heading", { name: "Are you sure?" }).waitFor();
  await click("confirm-yes", interrupted);
  await interrupted.waitForFunction(
    () => !document.querySelector("dialog").open,
  );
  assert.equal((await state(interrupted)).spins, 1);
  console.log(
    "Complete campaign and prestige passed through browser controls.",
  );
  assert.deepEqual(errors, []);
  await reviewSessions(browser, url);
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
