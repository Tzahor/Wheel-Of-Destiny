import test from "node:test";
import assert from "node:assert/strict";
import { manage, receive, affix } from "../src/inventory.ts";
import {
  fresh,
  wheel,
  resolve,
  choose,
  fight,
  train,
  xp,
} from "../src/engine.ts";
import { die, select, spans, landing } from "../src/wheel.ts";
import { save, read, validate, key } from "../src/save.ts";
import { paths, stages } from "../src/content.ts";
function generator(seed = 48) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
test("normalized wedges, boundaries and pointer landing", () => {
  for (const set of [
    paths,
    [paths[0]],
    wheel({ ...fresh(), phase: "loot", luck: 200 }),
  ]) {
    const parts = spans(set);
    assert.ok(Math.abs(parts.at(-1).end - 360) < 1e-8);
    for (const p of parts) {
      const pointer = (360 - landing(p.start, p.end)) % 360;
      assert.ok(pointer >= p.start && pointer < p.end);
      assert.equal(select(set, () => pointer / 360).item.name, p.item.name);
    }
    assert.equal(select(set, () => 0).item.name, set[0].name);
  }
  assert.throws(() => spans([{ weight: -2 }]));
});
test("100000 seeded draws match the advertised widths", () => {
  const rng = generator(),
    counts = {};
  const start = performance.now();
  for (let i = 0; i < 100000; i++) {
    const n = select(paths, rng).item.name;
    counts[n] = (counts[n] || 0) + 1;
  }
  for (const p of paths)
    assert.ok(Math.abs(counts[p.name] / 1000 - p.weight) < 0.5);
  assert.ok(performance.now() - start < 3000);
});
test("all dice include endpoints, modifiers and advantage", () => {
  for (const d of [4, 6, 8, 10, 12, 20, 100]) {
    assert.equal(die(d, 2, 0, () => 0).total, 3);
    assert.equal(die(d, 0, 0, () => 0.999999).raw, d);
  }
  for (const adv of [-1, 1]) {
    const rolls = [0.1, 0.9];
    assert.equal(die(20, 0, adv, () => rolls.shift()).raw, adv > 0 ? 19 : 3);
  }
});
test("creation advances through thirteen wheels and prestige reveals a class", () => {
  const s = fresh("Lark", true, 1);
  for (let i = 0; i < stages.length; i++) {
    const opts = wheel(s);
    if (i === 2) assert.ok(opts.some((o) => o.name === "Starseer"));
    resolve(s, opts[0].name);
    validate(s);
  }
  assert.equal(s.phase, "road");
  assert.equal(s.traits.length, 13);
});
test("route, health and fortune change exploration odds", () => {
  const s = fresh();
  const base = wheel(s);
  s.route = "Bold";
  s.hp = 1;
  s.luck = 5;
  s.spins = 2;
  const alt = wheel(s);
  for (const i of [1, 2, 3, 4]) assert.ok(alt[i].weight > base[i].weight);
});
test("inventory loot is unique and progression spends points once", () => {
  const s = fresh();
  resolve(s, "Treasure");
  resolve(s, "Moonsteel edge");
  assert.equal(s.equipped, "Moonsteel edge");
  s.phase = "loot";
  assert.ok(!wheel(s).some((i) => i.name === s.equipped));
  xp(s, 20);
  train(s, "power");
  assert.throws(() => train(s, "power"));
  assert.throws(() => resolve(s, "Moonsteel edge"));
});
test("guard, critical failure, magic cost and death", () => {
  const s = fresh();
  resolve(s, "Battle");
  resolve(s, wheel(s)[0].name);
  fight(s, "guard", () => 0);
  assert.equal(s.hp, s.maxHp);
  fight(s, "strike", () => 0);
  assert.equal(s.enemyHp, s.enemyMax);
  s.enemyHp = s.enemyMax = 99;
  fight(s, "magic", () => 0.99);
  assert.equal(s.mana, 9);
  const doomed = {
    ...fresh(),
    phase: "fight",
    foe: "Hound",
    enemyHp: 99,
    enemyMax: 99,
    hp: 1,
    permadeath: true,
  };
  fight(doomed, "strike", () => 0);
  assert.equal(doomed.phase, "dead");
});
test("three region campaign resolves to an ending and changes pilgrim reputation", () => {
  const s = fresh();
  for (let chapter = 0; chapter < 3; chapter++) {
    for (let i = 0; i < 4; i++) {
      resolve(s, "Encounter");
      choose(s, "aid");
    }
    resolve(s, wheel(s)[0].name);
    while (s.phase === "fight") fight(s, "strike", () => 0.99);
    while (s.phase === "thread") resolve(s, wheel(s)[0].name);
    validate(s);
  }
  assert.equal(s.phase, "ending");
  assert.equal(s.rep, 12);
  assert.equal(s.wins, 3);
});
test("versioned slots, corrupted primary recovery and invalid import rejection", () => {
  const map = new Map(),
    store = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
    };
  const s = fresh();
  save(1, s, store);
  s.gold = 99;
  save(1, s, store);
  assert.equal(read(1, store).gold, 99);
  assert.equal(read(2, store), null);
  map.set(key(1), "bad");
  assert.equal(read(1, store).gold, 25);
  for (const bad of [
    { version: 9 },
    { ...s, region: -1 },
    { ...s, bag: ["invalid"] },
    { ...s, phase: "fight", enemyHp: 0 },
  ])
    assert.throws(() => validate(bad));
});
test("contracts pay once and all side wheels are reachable through choices", () => {
  const s = fresh();
  resolve(s, "Encounter");
  choose(s, "contract");
  resolve(s, "Pilgrim escort");
  resolve(s, "Encounter");
  choose(s, "aid");
  assert.equal(s.questsDone, 1);
  assert.equal(s.gold, 41);
  assert.equal(s.quest, "");
  for (const [event, action, outcome] of [
    ["Sanctuary", "prayer", "Lantern grace"],
    ["Omen", "curse", "Blood price"],
    ["Discovery", "dungeon", "Crystal stair"],
  ]) {
    const t = fresh();
    resolve(t, event);
    choose(t, action);
    resolve(t, outcome);
    if (event === "Discovery") {
      assert.equal(t.event, "Magic");
      resolve(t, "Spirit wolf");
      assert.equal(t.traits[9], "Spirit wolf");
    }
    assert.equal(t.phase, "road");
    validate(t);
  }
  const t = fresh();
  resolve(t, "Discovery");
  choose(t, "dungeon");
  resolve(t, "Sealed ossuary");
  assert.equal(t.foe, "Keeper of Teeth");
  assert.equal(t.phase, "fight");
});
test("item affixes, requirements, crafting, sale and enchantment", () => {
  const s = fresh();
  receive(s, "Dawnstar", () => 0.99);
  assert.equal(s.equipped, "");
  assert.throws(() => manage(s, "equip", "Dawnstar"));
  s.level = 3;
  manage(s, "equip", "Dawnstar");
  assert.equal(affix(s), "Bloodbound");
  s.shards = 6;
  manage(s, "craft");
  manage(s, "enchant");
  assert.equal(s.shards, 0);
  assert.equal(s.potions, 3);
  assert.throws(() => manage(s, "enchant"));
  manage(s, "sell", "Dawnstar");
  assert.equal(s.bag.length, 0);
  assert.equal(s.affixes.length, 0);
  validate(s);
});
test("200 seeded expeditions maintain valid saves and reach their endings", () => {
  for (let run = 1; run <= 200; run++) {
    const rng = generator(run),
      s = fresh();
    for (let turn = 0; turn < 700 && s.phase !== "ending"; turn++) {
      if (s.phase === "choice") {
        const menu = {
          Encounter: ["aid", "contract"],
          Sanctuary: ["rest", "prayer", "brew"],
          Discovery: ["search", "map", "dungeon"],
          Omen: ["risk", "bless", "curse"],
        }[s.event];
        const id =
          s.quest && s.event === "Encounter"
            ? "aid"
            : menu[Math.floor(rng() * menu.length)];
        choose(s, id, rng);
      } else if (s.phase === "fight")
        fight(
          s,
          s.hp < 12 && s.potions
            ? "potion"
            : s.mana >= 3 && !s.cooldown
              ? "skill"
              : "strike",
          rng,
        );
      else resolve(s, select(wheel(s), rng).item.name, rng);
      if (s.skill) train(s, "power");
      validate(s);
    }
    assert.equal(s.phase, "ending", "seed " + run);
  }
});
