import { steps, record, powers, originWheel } from "../src/origin.ts";
import { attributes } from "../src/attributes.ts";
import { register, rankings } from "../src/ladder.ts";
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
    wheel({ ...fresh("Alden", false), phase: "loot", luck: 200 }),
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
test("race-first creation branches for every count and equipment path", () => {
  for (let count = 0; count <= 4; count++)
    for (const weapon of ["Yes", "No"]) {
      const s = fresh();
      assert.equal(s.phase, "creation");
      assert.ok(wheel(s).length >= 20);
      for (let i = 0; s.phase === "creation"; i++) {
        const stage = steps(s.rolls)[i],
          opts = wheel(s);
        const value =
          i === 0
            ? "Dragon"
            : stage === "Power count"
              ? String(count)
              : stage === "Weapon"
                ? weapon
                : opts[0].name;
        resolve(s, value);
        validate(s);
      }
      const r = record(s.rolls);
      assert.equal(powers(s.rolls).length, count);
      assert.equal(new Set(powers(s.rolls).map((p) => p.name)).size, count);
      assert.equal("Fist mastery" in r, weapon === "No");
      assert.equal("Weapon type" in r, weapon === "Yes");
      assert.equal(attributes(s).strength, Number(r.Strength) + 3);
    }
});
test("fate shifts probabilities in both directions and ladder snapshots persist separately", () => {
  const best = spans(originWheel(["Human", "Chosen one"])),
    worst = spans(originWheel(["Human", "Short-lived"]));
  assert.ok(
    best[4].percent > worst[4].percent && best[0].percent < worst[0].percent,
  );
  const map = new Map(),
    store = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
    };
  const a = fresh("Same name", false),
    b = fresh("Same name", false);
  register(a, store);
  b.wins = 9;
  register(b, store);
  register(b, store);
  assert.equal(rankings(store).length, 2);
  assert.equal(rankings(store)[0].characterId, b.characterId);
  assert.throws(() => register(fresh(), store));
  const { origin, rolls, characterId, ...old } = a;
  old.spins = 7;
  assert.equal(validate(old).spins, 7);
  assert.equal(validate({ ...old, name: "Alden", spins: 0 }).phase, "creation");
});
test("route, health and fortune change exploration odds", () => {
  const s = fresh("Alden", false);
  const base = wheel(s);
  s.route = "Bold";
  s.hp = 1;
  s.luck = 5;
  s.spins = 2;
  const alt = wheel(s);
  for (const i of [1, 2, 3, 4]) assert.ok(alt[i].weight > base[i].weight);
});
test("inventory loot is unique and progression spends points once", () => {
  const s = fresh("Alden", false);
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
  const s = fresh("Alden", false);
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
    ...fresh("Alden", false),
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
test("five guardian wins unlock the final boss and changes pilgrim reputation", () => {
  const s = fresh("Alden", false);
  for (let chapter = 0; chapter < 5; chapter++) {
    assert.ok(!wheel(s).some((o) => o.name === "Final Boss"));
    for (let i = 0; i < 4; i++) {
      resolve(s, "Encounter");
      choose(s, "aid");
    }
    resolve(s, wheel(s)[0].name);
    while (s.phase === "fight") fight(s, "strike", () => 0.99);
    while (s.phase === "thread") resolve(s, wheel(s)[0].name);
    validate(s);
  }
  assert.equal(s.phase, "road");
  assert.equal(s.bossesDefeated, 5);
  assert.ok(Math.abs(spans(wheel(s)).at(-1).percent - 20) < 1e-8);
  resolve(s, "Final Boss");
  validate(s);
  const attempt = structuredClone(s);
  attempt.hp = 1;
  attempt.wards = 0;
  fight(attempt, "strike", () => 0);
  assert.equal(attempt.phase, "road");
  assert.ok(wheel(attempt).some((o) => o.name === "Final Boss"));
  while (s.phase === "fight") fight(s, "strike", () => 0.99);
  assert.equal(s.phase, "ending");
  assert.equal(s.rep, 20);
  assert.equal(s.wins, 6);
});
test("versioned slots, corrupted primary recovery and invalid import rejection", () => {
  const map = new Map(),
    store = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v),
    };
  const s = fresh("Alden", false);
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
  const s = fresh("Alden", false);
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
    const t = fresh("Alden", false);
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
  const t = fresh("Alden", false);
  resolve(t, "Discovery");
  choose(t, "dungeon");
  resolve(t, "Sealed ossuary");
  assert.equal(t.foe, "Keeper of Teeth");
  assert.equal(t.phase, "fight");
});
test("item affixes, requirements, crafting, sale and enchantment", () => {
  const s = fresh("Alden", false);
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
      s = fresh("Alden", false);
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

test("each bound power uses its own strength, control, mana cost and combat log", () => {
  const s = fresh("Sola");
  const build = [
    "Human",
    "Ordinary fate",
    "2",
    "Frost bind",
    "1",
    "1",
    "Thunderclap",
    "5",
    "5",
    "Arcane drain",
    "2",
    "2",
    "2",
    "2",
    "2",
    "No",
    "4",
  ];
  for (const outcome of build) resolve(s, outcome);
  resolve(s, "Battle");
  resolve(s, wheel(s)[0].name);
  s.enemyHp = s.enemyMax = 100;
  const first = structuredClone(s),
    second = structuredClone(s);
  fight(first, "gift-0", () => 0);
  fight(second, "gift-1", () => 0);
  assert.equal(first.mana, 8);
  assert.equal(second.mana, 9);
  assert.ok(second.cooldown < first.cooldown);
  assert.equal(first.enemyHp - second.enemyHp, 8);
  assert.ok(second.log.some((line) => line.includes("Thunderclap")));
  assert.equal(attributes(s).intelligence, 3);
});

test("the full library covers 100 distinct usable powers and weapons; weighted counts stay ordered", async () => {
  const { catalog } = await import("../src/catalog.ts");
  const { originChoices, fates, races } = await import("../src/origin.ts");
  const library = catalog();
  for (const name of ["Power selection", "Weapon type"]) {
    const entry = library.find((w) => w.name === name);
    assert.equal(new Set(entry.choices.map((o) => o.name)).size, 100);
    assert.ok(entry.choices.every((o) => o.detail.length > 4));
  }
  for (const race of Object.keys(races))
    for (const fate of fates) {
      const weights = originChoices("Power count", [race, fate.name]).map(
        (o) => o.weight,
      );
      assert.ok(weights.every((w, i) => i === 0 || weights[i - 1] > w));
    }
  assert.deepEqual(
    originChoices("Power count", ["Human", "Ordinary fate"]).map(
      (o) => o.weight,
    ),
    [51, 27, 14, 6, 2],
  );
  assert.equal(
    fates.reduce((n, f) => n + f.weight, 0),
    100,
  );
  const partial = fresh();
  resolve(partial, "Human");
  resolve(partial, "Ordinary fate");
  partial.rolls[1] = "Balanced";
  assert.equal(validate(partial).rolls[1], "Ordinary fate");
});

test("eight attribute wheels have fifteen distinct named ranks with decreasing odds and a two-percent floor", async () => {
  const { originChoices, fates, stageTitle, characterRolls } =
    await import("../src/origin.ts");
  for (const stage of [
    "Strength",
    "Intelligence",
    "Speed",
    "Durability",
    "Combat mastery",
    "Fist mastery",
    "Power 2 strength",
    "Power 2 control",
  ]) {
    for (const race of ["Human", "Phoenix"])
      for (const f of fates) {
        const rows = spans(originChoices(stage, [race, f.name]));
        assert.equal(new Set(rows.map((x) => x.item.label)).size, 15);
        assert.ok(
          rows.every(
            (x, i) =>
              x.item.name === String(i + 1) &&
              x.percent >= 2 - 1e-10 &&
              (!i || rows[i - 1].percent > x.percent),
          ),
        );
      }
  }
  const rolls = [
    "Human",
    "Ordinary fate",
    "2",
    "Frost bind",
    "1",
    "5",
    "Thunderclap",
    "15",
    "14",
  ];
  assert.equal(stageTitle("Power 2 control", rolls), "Thunderclap control");
  assert.deepEqual(characterRolls(rolls).at(-2), [
    "Thunderclap strength",
    "Boundless Power (15/15)",
  ]);
  const old = fresh();
  delete old.bossesDefeated;
  assert.equal(validate(old).bossesDefeated, 0);
  const choices = originChoices("Intelligence");
  assert.equal(choices[0].label, "Clueless");
  assert.equal(choices.at(-1).label, "Universal Intellect");
});
