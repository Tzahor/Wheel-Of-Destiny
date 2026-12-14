import assert from "node:assert/strict";
import { catalog } from "../src/catalog.ts";
import { dial } from "../src/dial.ts";

export async function reviewSessions(browser, origin) {
  const profiles = await Promise.all([360, 390, 430].map(width =>
    browser.newContext({ viewport: {width, height: 844}, isMobile: true, hasTouch: true, reducedMotion: "reduce" })
  ));
  try {
    const pages = await Promise.all(profiles.map(profile => profile.newPage()));
    const writes = [];
    for (const page of pages) page.on("request", req => {
      if (req.method() !== "GET" || req.url().includes("/api/saves/")) writes.push(req.method());
    });
    await Promise.all(pages.map(page => page.goto(origin)));
    const play = async page => {
      // Land on Treasure so every play is exactly one spin; Battle would chain into the enemy wheel.
      await page.evaluate(() => (Math.random = () => 0.45));
      await page.locator('[data-act="spin"]').tap();
      await page.getByRole("heading", {name:"Wheel result"}).waitFor();
      await page.locator('#panel [data-act="close"]').last().tap();
    };
    const snapshots = () => Promise.all(pages.map(page => page.evaluate(() =>
      JSON.parse(localStorage.getItem("fatebound-v1-1")))));
    await Promise.all(pages.map(async (page, i) => {
      for (let round = 0; round <= i; round++) await play(page);
    }));
    const initial = await snapshots();
    assert.equal(new Set(initial.map(s => s.characterId)).size, 3);
    assert.deepEqual(initial.map(s => s.spins), [1,2,3]);
    await Promise.all(pages.map(page => page.evaluate(() => navigator.serviceWorker.ready.then(() => true))));
    await profiles[1].setOffline(true);
    await Promise.all(pages.map(page => page.reload()));
    await Promise.all(pages.map(page => page.locator("#dial").waitFor()));
    assert.deepEqual(await snapshots(), initial);
    await play(pages[1]);
    await profiles[1].setOffline(false);
    const resumed = await snapshots();
    assert.deepEqual([resumed[0],resumed[2]], [initial[0],initial[2]]);
    assert.equal(resumed[1].spins, 3);
    assert.equal(resumed[1].characterId, initial[1].characterId);
    assert.deepEqual(writes, []);
    const page = pages[0];
    const wheels = catalog();
    let labels = 0;
    for (const angle of [0, 27.5, 181]) {
      const cases = wheels.map(wheel => ({
        name: wheel.name, choices: wheel.choices.map(item => item.label || item.name),
        markup: dial(wheel.choices, angle)
      }));
      const result = await page.evaluate(cases => {
        const stage = document.createElement("div");
        document.body.append(stage);
        try {
          for (const {name, markup, choices} of cases) {
            stage.innerHTML = markup;
            const labels = [...stage.querySelectorAll(".slice text")];
            if (labels.length !== choices.length) return name + " missing labels";
            for (const [i, label] of labels.entries()) {
              const m = label.getScreenCTM();
              const center = new DOMPoint(200, 200).matrixTransform(label.closest("svg").getScreenCTM());
              const outward = Math.atan2(m.f - center.y, m.e - center.x);
              const direction = Math.atan2(m.b, m.a);
              if (Math.cos(outward - direction) < 0.99999 || !label.getBBox().width)
                return name + " has an incorrectly oriented label";
              if (label.textContent !== choices[i])
                return name + " has incomplete caption text";
            }
          }
          return "";
        } finally { stage.remove(); }
      }, cases);
      assert.equal(result, "");
      labels += cases.reduce((n, wheel) => n + wheel.choices.length, 0);
    }
    console.log("PASS three concurrent phone profiles, offline save isolation and " + labels +
      " rendered captions across " + wheels.length + " wheels at three rotations.");
  } finally { await Promise.all(profiles.map(profile => profile.close())); }
}
