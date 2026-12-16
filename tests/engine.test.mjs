import { steps, record, powers, originWheel } from "../src/origin.ts";
import { attributes, hasPerk } from "../src/attributes.ts";
import { powerByName } from "../src/armory.ts";
import { enemyDamage } from "../src/enemies.ts";
import { register, rankings } from "../src/ladder.ts";
import test from "node:test";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import net from "node:net";
import { once } from "node:events";
import { leaderboard } from "../server/leaderboard.mjs";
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
  choices,
  shopPrice,
  isBoss,
  castCost,
  powerCost,
  potionHeal,
  prestigeHero,
  boonOffer,
  foeDamageRange,
  damageBonus,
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
      for (const r of [0, 0.5, 0.999999]) {
        const off = (360 - landing(p.start, p.end, () => r)) % 360;
        assert.ok(off > p.start && off < p.end, "offset landing stays inside its wedge");
      }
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
  for (const {item, percent} of spans(paths))
    assert.ok(Math.abs(counts[item.name] / 1000 - percent) < 0.5);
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
      assert.equal("Weapon mastery" in r, weapon === "Yes");
      assert.equal(s.weaponMastery, weapon === "Yes" ? Number(r["Weapon mastery"]) : 0);
      if (weapon === "Yes") {
        const previous = {...s,rolls:s.rolls.slice(0,-1),weaponMastery:7};
        assert.equal(validate(previous).weaponMastery,7);
      }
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
  const s = fresh("Alden", false,0,"Easy");
  for (let chapter = 0; chapter < 5; chapter++) {
    assert.ok(!wheel(s).some((o) => o.name === "Final Boss"));
    for (let i = 0; i < 4; i++) {
      resolve(s, "Encounter");
      choose(s, "aid");
    }
    resolve(s, wheel(s)[0].name);
    while (s.phase === "fight") fight(s, "strike", () => 0.99);
    while (s.phase === "activity") resolve(s,"Claim a purse");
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
  assert.equal(s.resume,"ending");
  resolve(s,"Claim a purse");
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
      s = fresh("Alden", false,0,"Easy");
    for (let turn = 0; turn < 700 && s.phase !== "ending"; turn++) {
      if (s.phase === "choice") {
        const menu = {
          Encounter: ["aid", "contract"],
          Sanctuary: ["rest", "prayer", "brew"],
          Discovery: ["search", "map", "dungeon"],
          Omen: ["risk", "bless", "curse"],
          Merchant: ["buy-potion", "buy-tonic", "buy-shard", "buy-relic", "leave"],
        }[s.event];
        const open = menu.filter((c) => choices(s).some((x) => x[0] === c) && (shopPrice(s, c) ?? 0) <= s.gold);
        const id =
          s.quest && s.event === "Encounter"
            ? "aid"
            : open[Math.floor(rng() * open.length)];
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
  assert.equal(first.enemyHp - second.enemyHp, 6); // The Briar Hound resists magic.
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

test("weakness odds stay exact at every fate", async () => {
  const {originChoices,fates} = await import("../src/origin.ts");
  for (const fate of fates) {
    const wedges = spans(originChoices("Weakness", ["Dragon",fate.name]));
    assert.equal(new Set(wedges.map(w => w.item.name)).size,71);
    assert.ok(wedges.every(w => w.percent === (w.item.name === "None" ? 30 : 1)));
  }
});
test("training preserves the floor through saves, up to maximum rank", () => {
  const s = fresh();
  while(s.phase === "creation") resolve(s, wheel(s)[0].name);
  for (const value of ["7","7","15"]) {
    resolve(s,"Train"); resolve(s,"Strength");
    validate(s);
    const old = Number(record(s.rolls).Strength);
    const choices = spans(wheel(s));
    assert.equal(Number(choices[0].item.name),old);
    assert.ok(choices.every((o,i) => !i || choices[i-1].percent > o.percent));
    assert.throws(() => resolve(s,String(old-1)));
    resolve(s,value); assert.equal(s.phase,"road"); assert.equal(s.lastRank,Number(value));
    assert.equal(record(s.rolls).Strength,value); validate(s);
  }
  resolve(s,"Train");
  assert.ok(!wheel(s).some(o=>o.name==="Strength"),"a rank-15 attribute leaves the Training Wheel");
});
test("bounty and fight prizes resume in order; armory grants mastery and friends change odds", () => {
  let s = fresh("Traveler",false);
  s.quest = "Hound bounty";
  resolve(s,"Battle"); resolve(s,wheel(s)[0].name);
  while(s.phase === "fight") fight(s,"strike",()=>0.99);
  assert.deepEqual(s.prizes,["Battle","Hound bounty"]);
  resolve(s,"Raid an armory");
  const weapon = wheel(s)[0].name;
  resolve(s,weapon);
  s = validate(JSON.parse(JSON.stringify(s)));
  resolve(s,"8");
  assert.equal(s.weaponMastery,8); assert.equal(s.traits[7],weapon);
  assert.deepEqual(s.prizes,["Hound bounty"]);
  resolve(s,"Recruit a friend");
  assert.equal(s.phase,"road"); assert.equal(s.friendRolls,3);
  const odds = state => spans(wheel(state)).find(x=>x.item.name === "Treasure").percent;
  assert.ok(odds(s)>odds({...s,friendRolls:0}));
  resolve(s,"Train"); assert.equal(s.friendRolls,2);
  resolve(s,"Weapon mastery"); assert.equal(s.friendRolls,2);
  resolve(s,"9"); assert.equal(s.friendRolls,1);
  resolve(s,"Treasure"); assert.equal(s.friendRolls,0);
  validate(s);
});

test("race bonuses and weaknesses produce the same values in combat and the reveal", async () => {
  const {rankAdjustment, rolledStats} = await import("../src/origin.ts");
  const rolls = ["Dragon","Ordinary fate","0","Heavy wings","15","4","1","5","3"];
  const r = record(rolls);
  const speed = rankAdjustment(r,"Speed",1);
  assert.deepEqual(speed.changes,[
    {source:"Dragon",amount:1,value:2}, {source:"Heavy wings",amount:-2,value:0}
  ]);
  assert.equal(rolledStats(rolls).speed,speed.value);
  assert.equal(rankAdjustment(r,"Strength",15).value,18);
  assert.equal(rolledStats(rolls).strength,18);
  assert.equal(rankAdjustment(r,"Intelligence",4).changes.length,0);
});

test("adventure feedback explains actual checks, blessings and awarded relic properties", () => {
  const vault = fresh("Scout",false);
  resolve(vault,"Discovery");
  const success = choose(vault,"search",()=>0.99);
  assert.equal(success.title,"Vault opened");
  assert.match(success.detail,/needed 10/);
  const crown = resolve(vault,"Ember crown",()=>0);
  assert.match(crown,/Legendary relic.*5 base damage.*Keen.*2 extra damage.*Equip at level 2/);
  assert.ok(vault.log[0].includes(crown));
  const scout = fresh("Scout",false);
  resolve(scout,"Discovery");
  const failure = choose(scout,"search",()=>0);
  assert.equal(failure.title,"Failed to open vault");
  assert.match(failure.detail,/3 health/);
  resolve(scout,"Sanctuary"); choose(scout,"prayer");
  assert.match(resolve(scout,"Lantern grace"),/1 permanent ward.*1 armor/);
  assert.equal(scout.wards,1);
});

test("every reachable adventure wheel outcome explains its result in the journal", async () => {
  const {threadNames} = await import("../src/threads.ts");
  const {prizeTables, trainable} = await import("../src/adventure.ts");
  const {regions,relics} = await import("../src/content.ts");
  const base = fresh("Scout",false);
  const checkWheel = changes => {
    const start = {...structuredClone(base), ...changes};
    for (const entry of wheel(start)) {
      const run = structuredClone(start);
      const detail = resolve(run,entry.name,()=>0.5);
      assert.ok(detail && detail !== entry.name && detail !== entry.label, entry.name);
      assert.ok(run.log[0].includes(detail),entry.name);
    }
  };
  checkWheel({}); checkWheel({bossesDefeated:5}); checkWheel({phase:"loot"});
  checkWheel({phase:"loot",bag:[...relics],affixes:relics.map(()=>"Keen")});
  regions.forEach((_,region) => {
    for (const steps of [0,4]) checkWheel({phase:"enemy",steps,region});
  });
  for (const event of threadNames) checkWheel({phase:"thread",event});
  for (const source of Object.keys(prizeTables)) checkWheel({phase:"activity",activity:"Prize",prizes:[source]});
  for (const activity of ["Armory","Weapon mastery"]) checkWheel({phase:"activity",activity,prizes:["Battle"]});
  for (const equipment of ["Yes","No"]) {
    const hero = fresh();
    while(hero.phase === "creation") {
      const stage = steps(hero.rolls)[hero.rolls.length];
      resolve(hero,stage === "Power count" ? "4" : stage === "Weapon" ? equipment : wheel(hero)[0].name);
    }
    checkWheel({...hero,phase:"activity",activity:"Training"});
    for (const training of trainable(hero)) checkWheel({...hero,phase:"activity",activity:"Practice",training});
  }
});
test("every encounter, discovery, sanctuary and omen choice returns player-facing feedback", async () => {
  const {choices} = await import("../src/engine.ts");
  for (const event of ["Encounter","Discovery","Sanctuary","Omen"]) {
    const start = {...fresh("Scout",false),phase:"choice",event};
    for (const [id,label] of choices(start)) for (const rng of [0,0.999]) {
      const run=structuredClone(start);
      const result=choose(run,id,()=>rng);
      assert.ok(result.title && result.detail && result.detail !== label,id);
      assert.ok(run.log[0].includes(result.detail),id);
    }
  }
});

test("weakness applies to the starting roll and clears when that attribute trains", () => {
  const s=fresh();
  for(const v of ["Dragon","Ordinary fate","0","Heavy wings","3","4","6","4","4","No","3"]) resolve(s,v);
  assert.equal(attributes(s).speed,5);
  resolve(s,"Train"); resolve(s,"Intelligence"); resolve(s,"7");
  assert.equal(attributes(s).speed,5);
  resolve(s,"Train"); resolve(s,"Speed"); resolve(s,"7");
  assert.equal(attributes(validate(s)).speed,8);
  resolve(s,"Train"); resolve(s,"Speed"); resolve(s,"9");
  assert.equal(attributes(s).speed,10);
});
test("world conditions return to the road; only landing on Evolve opens the evolution wheel", () => {
  const s=fresh("Scout",false);
  s.phase="thread"; s.event="World Event";
  resolve(s,"Falling stars");
  assert.equal(s.phase,"road"); assert.equal(s.title,"Wayfarer");
  assert.throws(()=>resolve(s,"Starweaver"));
  resolve(s,"Evolve"); assert.equal(s.event,"Evolution");
  resolve(s,"Superhuman"); assert.equal(s.title,"Superhuman"); assert.equal(s.phase,"road");
});
test("weapons retain independent mastery through equipping, duplicate rewards, saves and migration", async () => {
  const {equipOwnedWeapon} = await import("../src/inventory.ts");
  let s=fresh("Scout",false); s.weaponMastery=7;
  const raid = name => {
    s.phase="activity";s.activity="Armory";s.prizes=["Battle"];
    resolve(s,name); assert.throws(()=>equipOwnedWeapon(s,"Ash bow")); resolve(s,"4");
  };
  raid("Star wand");
  assert.equal(s.traits[7],"Ash bow");
  assert.deepEqual(s.reserveWeapons,[{name:"Star wand",mastery:4}]);
  equipOwnedWeapon(s,"Star wand");
  s=validate(JSON.parse(JSON.stringify(s)));
  equipOwnedWeapon(s,"Ash bow");assert.equal(s.weaponMastery,7);
  raid("Ash bow");assert.equal(s.weaponMastery,7);
  equipOwnedWeapon(s,"Star wand"); assert.equal(s.weaponMastery,4);
  assert.throws(()=>validate({...s,reserveWeapons:[{name:"Star wand",mastery:16}]}));
  const old=fresh("Scout",false); delete old.reserveWeapons;delete old.weaknessCleared;
  assert.deepEqual(validate(old).reserveWeapons,[]);
});
test("every power roll returns its combat description, including Wellspring's five mana", async () => {
  const {powerList} = await import("../src/armory.ts");
  const s=fresh(); for(const n of ["Human","Ordinary fate","1"]) resolve(s,n);
  for(const p of powerList) {
    const detail=resolve(structuredClone(s),p.name);assert.equal(detail,p.detail);
    assert.match(detail,/Deals magic damage/);
    if(p.name==="Wellspring") assert.match(detail,/5 mana after paying the cast cost/);
  }
});

test("every weapon has a labeled illustration and ranks have six ordered tiers", async () => {
  const { weapons } = await import("../src/armory.ts");
  const { weaponPicture } = await import("../src/weapon-art.ts");
  const { rankTier } = await import("../src/ranks.ts");
  for (const {name} of weapons) assert.ok(weaponPicture(name).includes('role="img" aria-label="' + name + '"'), name);
  assert.equal(weaponPicture("Ordinary fate"), "");
  assert.deepEqual([1,3,4,6,7,9,10,12,13,14,15,18].map(rankTier),
    ["Common","Common","Uncommon","Uncommon","Rare","Rare","Epic","Epic","Legendary","Legendary","Mythic","Mythic"]);
});
test("tempering and enchanting increase normal strike damage without changing Attack", async () => {
  const { damageBonus } = await import("../src/engine.ts");
  const s = {...fresh("Scout",false), phase:"fight", foe:"Rat", enemyHp:200, gold:50, shards:8};
  const damage = () => {
    const trial = structuredClone(s);
    fight(trial,"strike",() => .55);
    return s.enemyHp - trial.enemyHp;
  };
  const attack = attributes(s).attack, base = damage(), initial = damageBonus(s);
  manage(s,"upgrade");
  assert.equal(damage(),base + 1);
  manage(s,"enchant");
  assert.equal(damage(),base + 4);
  assert.equal(damageBonus(s),initial + 4);
  assert.equal(attributes(s).attack,attack);
});

test("every race evolves once with nine lineage-specific forms, five tiers and persistent bonuses", async () => {
  const { races, fates } = await import("../src/origin.ts");
  const { evolutionWheel, lineages } = await import("../src/evolution.ts");
  assert.deepEqual(Object.keys(lineages).sort(),Object.keys(races).sort());
  for (const race of Object.keys(races)) {
    const hero = fresh();
    for (const v of [race,"Ordinary fate","0","None","1","1","1","1","1","No","1"]) resolve(hero,v);
    resolve(hero,"Evolve");
    const choices = wheel(validate(hero));
    assert.equal(new Set(choices.map(o => o.name)).size,9);
    assert.deepEqual(evolutionWheel(race).map(o=>o.weight),[18,18,18,13,13,10,4,4,2]);
    for (const fate of fates) {
      const options = evolutionWheel(race,fate.modifier);
      assert.ok(options.every(o => o.weight >= 2));
      assert.ok(Math.abs(options.reduce((n,o)=>n+o.weight,0)-100)<1e-8);
    }
    for (const [i,o] of choices.entries()) {
      const run=structuredClone(hero);
      const amount=[1,1,1,2,2,3,4,4,5][i], gift=lineages[race][i].gift;
      assert.match(resolve(run,o.name),new RegExp(o.rarity));
      if(gift==="health") { assert.equal(run.maxHp,hero.maxHp+4*amount);assert.equal(run.hp,hero.hp+4*amount); }
      else assert.equal(run[gift],hero[gift]+amount);
      const loaded=validate(run);
      assert.equal(loaded.title,o.name);
      assert.ok(!wheel(loaded).some(o=>o.name==="Evolve"));
      assert.throws(()=>resolve(loaded,"Evolve"));
    }
  }
  const legacy = fresh("Old scout",false);
  legacy.traits[0]="Dragonkin";
  resolve(legacy,"Evolve");
  assert.ok(wheel(legacy).some(o=>o.name==="Ancient Dragon"));
  for (const title of ["Thornblade","Oathkeeper","Starweaver"]) {
    const old=validate({...legacy,title});
    assert.equal(old.phase,"road");assert.equal(old.title,title);
    assert.throws(()=>resolve(old,"Evolve"));
  }
});

test("selling weapons pays once, preserves reserve mastery and supports an unarmed fallback", async () => {
  const {confirmRelicSale,weaponSalePrice,storeArmoryWeapon} = await import("../src/inventory.ts");
  const {relics} = await import("../src/content.ts");
  assert.deepEqual(relics.map(confirmRelicSale),[false,false,false,true,true,true,true]);
  const s=fresh("Scout",false); s.weaponMastery=7;
  storeArmoryWeapon(s,"Star wand",15);
  manage(s,"sell-weapon","Ash bow");
  assert.equal(s.gold,25+weaponSalePrice(7));
  assert.throws(()=>manage(s,"sell-weapon","Ash bow"));
  s.activity="Weapon mastery";
  assert.throws(()=>manage(s,"sell-weapon","Star wand"));
  s.activity="";
  manage(s,"sell-weapon","Star wand");
  assert.equal(validate(s).traits[7],"Unarmed");
  assert.throws(()=>manage(s,"sell-weapon","Unarmed"));
});
test("only road rolls count toward scaling and suppress the last adventure across reloads", () => {
  const s=fresh("Scout",false);
  resolve(s,"Treasure");resolve(s,"Roadwarden ring");
  const loaded=validate(s);
  assert.equal(loaded.adventureSpins,1);
  assert.equal(loaded.lastAdventure,"Treasure");
  const odds = hero => spans(wheel(hero)).find(w=>w.item.name==="Treasure").percent;
  assert.ok(odds(loaded)<odds({...loaded,lastAdventure:""}));
  resolve(loaded,"Encounter");choose(loaded,"aid");
  assert.equal(odds(loaded)>odds({...loaded,lastAdventure:"Treasure"}),true);
  for(const dungeon of [true,false]) {
    const enter=n=>{
      const hero={...fresh("Scout",false,0,"Easy"),adventureSpins:n,spins:n};
      if(dungeon){hero.phase="thread";hero.event="Dungeon";resolve(hero,"Sealed ossuary");}
      else {hero.phase="enemy";resolve(hero,wheel(hero)[0].name);}
      return hero;
    };
    const a=enter(0),b=enter(32);
    assert.equal(b.enemyMax-a.enemyMax,15);
    fight(a,"strike",()=>0);fight(b,"strike",()=>0);
    assert.equal(a.hp-b.hp,3);
    a.turn=b.turn=2;
    a.hp=b.hp=32;
    fight(a,"strike",()=>0);fight(b,"strike",()=>0);
    assert.equal(a.hp-b.hp,5); // Easy bosses hit like any other enemy.
  }
});
test("old victory and pending prize saves can continue with the same hero and no final boss wedge",async()=>{
  const {continueJourney}=await import("../src/engine.ts");
  for(const pending of [true,false]){
    const old={...fresh("Scout",false),phase:pending?"activity":"ending",resume:pending?"ending":"road",
      activity:pending?"Prize":"",prizes:pending?["Guardian"]:[],bossesDefeated:5};
    delete old.campaignWon;delete old.adventureSpins;delete old.lastAdventure;
    const hero=validate(old);assert.equal(hero.campaignWon,true);
    if(pending)resolve(hero,"Claim a purse");
    const prior={...hero};
    continueJourney(hero);
    assert.equal(validate(hero).phase,"road");
    for(const key of ["characterId","prestige","gold","weaponMastery","hp"]) assert.equal(hero[key],prior[key]);
    assert.ok(!wheel(hero).some(w=>w.name==="Final Boss"));
    assert.throws(()=>continueJourney(hero));
  }
});

test("each regional wheel has three foes vulnerable to each damage type, including persistent magic", async () => {
  const {regions}=await import("../src/content.ts");
  const {enemyDamage}=await import("../src/enemies.ts");
  for(const [region] of regions.entries()){
    const options=wheel({...fresh("Scout",false),phase:"enemy",region});
    assert.equal(new Set(options.map(e=>e.name)).size,6);
    for(const type of ["physical","magic"]) {
      assert.equal(options.filter(e=>enemyDamage(e.name,type,8)===12).length,3);
      assert.equal(options.filter(e=>enemyDamage(e.name,type,8)===6).length,3);
    }
    for(const foe of options.map(e=>e.name)){
      const sample=(name,action)=>{
        const hero={...fresh("Scout",false),phase:"fight",enemyHp:200,enemyMax:200,foe:name};
        fight(hero,action,()=>0.5);
        return 200-hero.enemyHp;
      };
      assert.equal(sample(foe,"strike"),enemyDamage(foe,"physical",sample("Neutral","strike")));
      assert.equal(sample(foe,"magic"),enemyDamage(foe,"magic",sample("Neutral","magic")-2)+enemyDamage(foe,"magic",2));
      assert.equal(enemyDamage(foe,"physical",0),0);
    }
  }
});
test("bulk sales validate the whole selection before paying once at ordinary prices", async()=>{
  const {bulkSell,saleItems}=await import("../src/inventory.ts");
  const hero={...fresh("Scout",false),bag:["Vesper charm"],affixes:["Keen"],equipped:"Vesper charm",
    weaponMastery:3,reserveWeapons:[{name:"Star wand",mastery:4}]};
  const copy=structuredClone(hero);
  for(const invalid of [[],["Vesper charm","Missing"],["Star wand","Star wand"]]){
    assert.throws(()=>bulkSell(hero,invalid));assert.deepEqual(hero,copy);
  }
  const items=saleItems(hero);
  bulkSell(hero,items.map(i=>i.name));
  assert.equal(hero.gold,copy.gold+items.reduce((a,i)=>a+i.price,0));
  assert.equal(validate(hero).traits[7],"Unarmed");assert.deepEqual(hero.bag,[]);
  assert.deepEqual(hero.reserveWeapons,[]);assert.equal(hero.equipped,"");
  assert.throws(()=>bulkSell(hero,["Vesper charm"]));
});

test("last exchange counts actual enemy and player HP lost and survives reload",()=>{
  const hero={...fresh("Scout",false),phase:"fight",foe:"Ironroot Colossus",enemyHp:100,enemyMax:100,burn:1,summon:1};
  const old={...hero};delete old.lastDealt;delete old.lastTaken;delete old.hasExchange;
  assert.equal(validate(old).hasExchange,false);
  fight(hero,"strike",()=>0.5);
  assert.equal(hero.lastDealt,100-hero.enemyHp);
  assert.equal(hero.lastTaken,old.hp-hero.hp);
  assert.deepEqual(validate(hero),hero);
  hero.burn=0;hero.summon=0;
  fight(hero,"guard",()=>0);
  assert.equal(hero.lastDealt,0);assert.equal(hero.lastTaken,0);
  hero.enemyHp=1;
  fight(hero,"strike",()=>0.99);
  assert.equal(hero.lastDealt,1);assert.equal(hero.lastTaken,0);
  hero.phase="enemy";resolve(hero,wheel(hero)[0].name);
  assert.equal(hero.hasExchange,false);
});

test("new weapons compare total attack after mastery; ties preserve the equipped weapon",async()=>{
  const {storeArmoryWeapon,equipOwnedWeapon}=await import("../src/inventory.ts");
  const s=fresh();for (const n of ["Human","Ordinary fate","0","None","1","1","1","1","1","No","5"]) resolve(s,n);
  const base=attributes(s).attack;
  storeArmoryWeapon(s,"Star wand",5);
  assert.equal(s.traits[7],"Unarmed");assert.equal(attributes(s).attack,base);
  equipOwnedWeapon(s,"Star wand");assert.equal(attributes(s).attack,base);
  storeArmoryWeapon(s,"Iron glaive",15);assert.equal(s.traits[7],"Iron glaive");
  assert.ok(attributes(s).attack>base);
  storeArmoryWeapon(s,"Star wand",1);
  assert.equal(s.reserveWeapons.find(w=>w.name==="Star wand").mastery,5);
});

test("postgame rematches follow 10, 15, 20, 20 fights and stay due after defeat",async()=>{
  const {continueJourney,finalBoss,rematchReady}=await import("../src/engine.ts");
  let hero={...fresh("Victor",false),phase:"ending",campaignWon:true,bossesDefeated:5};
  for(const goal of [10,15,20,20]){
    continueJourney(hero);assert.equal(hero.rematchGoal,goal);
    for(let i=0;i<goal;i++){
      assert.ok(!rematchReady(hero));
      Object.assign(hero,{phase:"fight",foe:"Ash Marauder",enemyHp:1,enemyMax:8,hp:hero.maxHp});
      fight(hero,"strike",()=>.99);
      assert.equal(hero.rematchFights,i+1);
      resolve(hero,"Claim a purse");
      hero=validate(hero);
    }
    assert.deepEqual(wheel(hero).map(o=>o.name),["Final Boss"]);
    resolve(hero,"Final Boss");hero.hp=1;hero.wards=0;fight(hero,"strike",()=>0);
    assert.equal(hero.phase,"road");assert.ok(!rematchReady(hero),"a lost rematch waits three road spins");
    assert.ok(wheel(hero).length>1);
    for(let i=0;i<3;i++){Object.assign(hero,{phase:"road",event:"",steps:0});resolve(hero,"Encounter");}
    hero.phase="road";hero.event="";hero=validate(hero);assert.ok(rematchReady(hero));
    resolve(hero,"Final Boss");assert.equal(hero.foe,finalBoss);hero.enemyHp=1;
    fight(hero,"strike",()=>.99);resolve(hero,"Claim a purse");assert.equal(hero.phase,"ending");
  }
  const prestige=fresh(hero.name,true,hero.prestige+1,hero.difficulty);
  assert.equal(prestige.rematchGoal,0);assert.equal(prestige.rematchFights,0);
});
test("modes scale enemy HP and attacks, survive reload and lock during battle",async()=>{
  const {changeDifficulty,scaledEnemyHealth,enemyAttackBonus}=await import("../src/difficulty.ts");
  const hero={...fresh("Scout",false),spins:32,adventureSpins:32};
  assert.equal(hero.difficulty,"Hard");
  const check=["Easy","Hard","Brutal"].map(mode=>{
    changeDifficulty(hero,mode);assert.equal(validate(hero).difficulty,mode);
    return [scaledEnemyHealth(hero,10),enemyAttackBonus(hero,false),enemyAttackBonus(hero,true)];
  });
  assert.deepEqual(check,[[22,4,8],[32,8,13],[46,11,17]]);
  hero.phase="fight";assert.throws(()=>changeDifficulty(hero,"Easy"));
  assert.throws(()=>validate({...hero,difficulty:"Unknown"}));
});
test("player-facing source has no broken characters", async () => {
  const { readdirSync, readFileSync } = await import("node:fs");
  for (const f of readdirSync("src"))
    assert.ok(!readFileSync("src/" + f, "utf8").includes("�"), f);
});
test("weapon and power count wedges read as outcomes", () => {
  const s = fresh();
  for (const choice of ["Human", "Ordinary fate"]) resolve(s, choice);
  assert.equal(wheel(s).find((w) => w.name === "0").label, "No powers");
});
test("strikes must beat the enemy's defense, so a strong hero can still miss", async () => {
  const { enemyDefense } = await import("../src/difficulty.ts");
  const hero = { ...fresh("Scout", false), phase: "fight", foe: "Ash Marauder", enemyHp: 200, enemyMax: 200 };
  const aim = Math.floor(attributes(hero).attack / 2), defense = enemyDefense(hero, false);
  assert.equal(defense, 14); // Hard, first region, road enemy.
  const swing = (raw) => { const h = structuredClone(hero); fight(h, "strike", () => (raw - 1) / 20 + 0.001); return h.lastDealt; };
  const short = defense - aim - 1;
  if (short >= 2) assert.equal(swing(short), 1, "a roll just short of defense only grazes");
  assert.ok(swing(Math.max(2, defense - aim)) > 1, "meeting defense lands a full hit");
  assert.ok(enemyDefense({ ...hero, region: 4, difficulty: "Brutal" }, true) > defense);
});

test("ranked wheels darken from parchment to ember with readable captions", async () => {
  const { originChoices } = await import("../src/origin.ts");
  const light = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return 0.299 * r + 0.587 * g + 0.114 * b; };
  for (const stage of ["Strength", "Weapon mastery", "Fist mastery"]) {
    const wheel = originChoices(stage);
    assert.equal(wheel.length, 15, stage);
    assert.equal(wheel[0].color, "#f3e6c2");
    assert.equal(wheel.at(-1).color, "#2e0f12");
    for (let i = 1; i < wheel.length; i++) assert.ok(light(wheel[i].color) < light(wheel[i - 1].color), stage + " rank " + (i + 1) + " is darker");
    // Dark ink on pale wedges, cream on deep ones, so every caption keeps contrast.
    for (const w of wheel) assert.equal(w.ink, light(w.color) > 150 ? "#1b1a14" : "#f7eacb");
  }
});

test("a good fate favors Treasure and Train on the road, not Discovery, and relics do not shift the odds", () => {
  const odds = (fate, equip) => {
    const s = fresh("Alden", false); s.spins = 1; s.rolls = ["Human", fate];
    if (equip) { s.bag = [equip]; s.equipped = equip; }
    return Object.fromEntries(spans(wheel(s)).map((w) => [w.item.name, w.percent]));
  };
  const plain = odds("Ordinary fate"), chosen = odds("Chosen one");
  for (const name of ["Treasure", "Train", "Sanctuary"]) assert.ok(chosen[name] > plain[name], name);
  assert.ok(chosen.Discovery <= plain.Discovery);
  assert.ok(chosen.Battle < plain.Battle && chosen.Battle > 5, "fate thins battles without removing them");
  assert.deepEqual(odds("Ordinary fate", "Dawnstar"), plain);
});

test("playtest fixes: fifth guardian advances the chapter, no repeat guardians before the finale, Sovereign heals",async()=>{
  const {regions}=await import("../src/content.ts");
  const {continueJourney,finalBoss}=await import("../src/engine.ts");
  const hero={...fresh("Vale",false),phase:"fight",region:3,bossesDefeated:4,foe:regions[3].boss,enemyHp:1,enemyMax:30};
  fight(hero,"strike",()=>.99);
  assert.equal(hero.bossesDefeated,5);
  assert.equal(hero.region,4,"the fifth kill still breaks the region seal");
  validate(hero);
  const road={...fresh("Vale",false),phase:"enemy",steps:4,bossesDefeated:5};
  assert.ok(!wheel(road).some(o=>o.name===regions[road.region].boss),"no guardian between the fifth kill and the Sovereign");
  const finale={...fresh("Vale",false),phase:"fight",foe:finalBoss,enemyHp:1,enemyMax:100,bossesDefeated:5,hp:3};
  fight(finale,"strike",()=>.99);
  assert.equal(finale.hp,finale.maxHp);
  finale.hp=2;finale.phase="ending";finale.prizes=[];finale.activity="";finale.resume="road";
  continueJourney(finale);
  assert.equal(finale.hp,finale.maxHp);
});

test("playtest fixes: prestige keeps achievements, bestiary and permadeath, and offers Celestial",async()=>{
  const {prestigeHero,achievements}=await import("../src/engine.ts");
  const won={...fresh("Vale",true),phase:"ending",campaignWon:true,spins:40,wins:6,permadeath:true,visited:["Ash Marauder"]};
  const next=prestigeHero(won);
  assert.equal(next.prestige,1);assert.equal(next.permadeath,true);assert.deepEqual(next.visited,["Ash Marauder"]);
  assert.ok(achievements(next).find(a=>a.name==="Blooded blade").earned);
  assert.ok(wheel(next).some(o=>o.name==="Celestial"),"prestige race wheel offers Celestial");
  assert.ok(!wheel(fresh("Vale",true)).some(o=>o.name==="Celestial"));
  validate(next);
  assert.throws(()=>prestigeHero(fresh("Vale",true)));
});

test("playtest fixes: XP messages match XP granted, curse ticks on every road spin, Bloodbound cost counts as damage taken",()=>{
  const hero={...fresh("Vale",false),phase:"fight",foe:"Ash Marauder",enemyHp:1,enemyMax:8};
  const before=hero.xp;
  fight(hero,"strike",()=>.99);
  assert.equal(hero.xp-before,19);
  const cursed={...fresh("Vale",false),curse:3};
  resolve(cursed,"Encounter");
  assert.equal(cursed.curse,2);
  const bled={...fresh("Vale",false),phase:"fight",foe:"Ash Marauder",enemyHp:200,enemyMax:200,bag:["Iron glaive"],affixes:["Bloodbound"],equipped:"Iron glaive"};
  assert.equal(affix(bled),"Bloodbound");
  const hpBefore=bled.hp;
  fight(bled,"strike",()=>.01);
  assert.equal(hpBefore-bled.hp,bled.lastTaken,"health paid to Bloodbound shows as taken");
  assert.ok(bled.lastTaken>=2);
});

test("design changes: prestige ranks, underdog help, temper cost, potions, late treasure, misses, guardians, rest",async()=>{
  const {rankAdjustment,underdog}=await import("../src/origin.ts");
  const {potionHeal,choices}=await import("../src/engine.ts");
  const {temperCost}=await import("../src/inventory.ts");
  const {regions}=await import("../src/content.ts");
  assert.equal(rankAdjustment({},"Strength",7,false,2).value,9);
  assert.equal(rankAdjustment({},"Strength",14,false,3).value,15,"prestige stops at rank 15");
  assert.equal(rankAdjustment({},"Fate",7,false,2).value,7);
  const weak=fresh("Low");let n=0;
  while(weak.phase==="creation"){const w=wheel(weak);resolve(weak,(steps(weak.rolls)[weak.rolls.length]||"").match(/^(Strength|Intelligence|Speed|Durability|Combat mastery)$/)?"1":w[0].name);if(++n>40)break;}
  assert.ok(underdog(weak.rolls));assert.equal(weak.skill,2);assert.equal(weak.potions,3);
  const hero=fresh("Smith",false);hero.gold=100;
  assert.equal(temperCost(hero),15);manage(hero,"upgrade");assert.equal(temperCost(hero),20);assert.equal(hero.gold,85);
  hero.maxHp=80;assert.equal(potionHeal(hero),24);
  const rich=fresh("Rich",false);rich.phase="loot";
  rich.bag=wheel(rich).map(o=>o.name);rich.affixes=rich.bag.map(()=>"");
  assert.deepEqual(wheel(rich).map(o=>o.name),["Royal purse","Moon shard cache","Master smith"]);
  resolve(rich,"Master smith");assert.equal(rich.upgrades,1);
  const foe={...fresh("Aim",false),phase:"fight",foe:"Ash Marauder",enemyHp:50,enemyMax:50,power:99};
  fight(foe,"strike",()=>.12);assert.equal(foe.enemyHp,50,"a natural 3 misses even with huge Attack");
  const after={...fresh("Late",false),campaignWon:true,phase:"enemy",steps:4};
  const seen=new Set();for(let k=0;k<5;k++){after.bossesDefeated=10+k;seen.add(wheel(after)[0].name);}
  assert.equal(seen.size,regions.length,"post-victory guardians rotate through every chapter");
  const rest={...fresh("Calm",false),phase:"choice",event:"Sanctuary"};
  assert.ok(!choices(rest).some(c=>c[0]==="rest"));rest.hp--;assert.ok(choices(rest).some(c=>c[0]==="rest"));
});

test("heavy blows follow the telegraph rhythm and bosses enrage below half health", async () => {
  const { heavyTurn, enraged } = await import("../src/engine.ts");
  const { regions } = await import("../src/content.ts");
  const boss = regions[0].boss;
  const hero = (foe, enemyHp, turn) => ({ ...fresh("Scout", false), phase: "fight", foe, enemyHp, enemyMax: 100, turn });
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(turn => heavyTurn(hero(boss, 80, turn))), [false, false, true, false, false, true]);
  assert.deepEqual([0, 1, 2, 3].map(turn => heavyTurn(hero(boss, 50, turn))), [false, true, false, true], "an enraged boss telegraphs every other turn");
  assert.ok(enraged(hero(boss, 50, 0)) && !enraged(hero(boss, 51, 0)));
  assert.ok(!enraged(hero("Ash Marauder", 10, 1)), "road monsters never enrage");
  const { readFileSync } = await import("node:fs");
  const ui = readFileSync("src/main.ts", "utf8");
  assert.ok(ui.includes("heavyTurn(s)") && !ui.includes("% 3 === 2"), "the battle card reads the engine's telegraph rule");
});
test("guard braces a telegraphed heavy blow and counters; off the telegraph it only recovers", async () => {
  const { regions } = await import("../src/content.ts");
  const run = (foe, turn, action) => {
    const h = { ...fresh("Scout", false, 0, "Hard"), phase: "fight", foe, enemyHp: 1000, enemyMax: 1000, turn, adventureSpins: 300, spins: 300, hp: 400, maxHp: 400, armor: 0 };
    fight(h, action, () => 0.5);
    return { taken: 400 - h.hp, dealt: h.lastDealt };
  };
  for (const foe of ["Ash Marauder", regions[0].boss]) {
    const strike = run(foe, 2, "strike"), guard = run(foe, 2, "guard");
    assert.ok(guard.taken < strike.taken / 2, foe + ": bracing cuts the heavy blow by more than half");
    assert.ok(guard.dealt > 0, foe + ": bracing ripostes");
    assert.equal(run(foe, 0, "guard").dealt, 0, foe + ": an ordinary turn has no counter");
  }
});
test("a boss hit never takes more than 30% of its health", async () => {
  const { regions } = await import("../src/content.ts");
  const h = { ...fresh("Scout", false), phase: "fight", foe: regions[0].boss, enemyHp: 100, enemyMax: 100, power: 99 };
  fight(h, "strike", () => 0.99);
  assert.equal(h.lastDealt, 30);
  const road = { ...h, foe: "Ash Marauder", enemyHp: 100, enemyMax: 100 };
  fight(road, "strike", () => 0.99);
  assert.ok(road.lastDealt > 30, "road monsters are uncapped");
});
test("boss toughening applies to Hard and Brutal only", async () => {
  const { heavyTurn, enraged } = await import("../src/engine.ts");
  const { regions } = await import("../src/content.ts");
  const boss = regions[0].boss;
  const hero = (difficulty, turn) => ({ ...fresh("Scout", false, 0, difficulty), phase: "fight", foe: boss, enemyHp: 40, enemyMax: 100, turn, power: 99, adventureSpins: 300, spins: 300, hp: 400, maxHp: 400, armor: 0 });
  assert.ok(!enraged(hero("Easy", 1)) && !heavyTurn(hero("Easy", 1)), "an Easy boss never enrages");
  assert.ok(heavyTurn(hero("Easy", 2)), "an Easy boss still telegraphs every third turn");
  for (const mode of ["Hard", "Brutal"]) assert.ok(enraged(hero(mode, 1)) && heavyTurn(hero(mode, 1)));
  const easy = hero("Easy", 0); easy.enemyHp = easy.enemyMax = 100;
  fight(easy, "strike", () => 0.99);
  assert.ok(easy.lastDealt > 30, "no per-hit cap on Easy");
  const hard = hero("Hard", 0); hard.enemyHp = hard.enemyMax = 100;
  fight(hard, "strike", () => 0.99);
  assert.equal(hard.lastDealt, 30);
});
test("spells never miss or graze, and Cast beats Strike against monsters that resist physical damage", () => {
  const hero = foe => ({ ...fresh("Scout", false, 0, "Brutal"), phase: "fight", foe, enemyHp: 9999, enemyMax: 9999, region: 4, power: 6 });
  const dealt = (foe, action, roll) => { const h = hero(foe); fight(h, action, () => roll); return h.lastDealt; };
  // A natural 1 whiffs a strike but cannot stop a spell; a low roll short of Brutal defense only grazes a strike.
  assert.equal(dealt("Rat", "strike", 0), 0);
  assert.ok(dealt("Rat", "magic", 0) > 1, "a natural 1 cannot stop a spell");
  assert.equal(dealt("Rat", "strike", 0.25), 1, "a roll short of defense grazes a strike");
  assert.ok(dealt("Rat", "magic", 0.25) > 1, "a spell never grazes");
  // Spell damage ignores the hit roll, so identical damage dice give identical damage whatever the D20 shows.
  const seq = (hit, dmg) => { const h = hero("Rat"); let n = 0; fight(h, "magic", () => [hit, dmg][n++ % 2]); return h.lastDealt; };
  assert.equal(seq(0.2, 0.5), seq(0.6, 0.5), "the D20 does not change a spell's damage unless it is a critical");
  // Wandering Wraith resists physical and is weak to magic: averaged over every roll, Cast out-damages Strike.
  const avg = (foe, action) => Array.from({ length: 100 }, (_, i) => dealt(foe, action, i / 100 + 0.004)).reduce((a, b) => a + b, 0) / 100;
  assert.ok(avg("Wandering Wraith", "magic") > avg("Wandering Wraith", "strike"));
});
test("Character and Inventory show what Cast and each power deal, and non-casters see no spell rows", async () => {
  const { readFileSync } = await import("node:fs");
  const ui = readFileSync("src/main.ts", "utf8");
  assert.ok(ui.includes('row("Cast damage"') && ui.includes("spellRows()"), "combatSummary lists spell damage");
  assert.ok(ui.includes("if (s.origin && !s.traits[9]) return"), "heroes with no powers get no spell rows");
});

test("the road merchant sells goods, raises repeat prices, sells one relic per visit and leaves on request", () => {
  const s = { ...fresh("Mara", false), phase: "road", gold: 5, steps: 0 };
  assert.ok(!wheel(s).some(o => o.name === "Merchant"), "no merchant when a potion is unaffordable");
  s.gold = 20; const poor = wheel(s).find(o => o.name === "Merchant").weight;
  s.gold = 200; const rich = wheel(s).find(o => o.name === "Merchant").weight;
  assert.ok(rich > poor, "a fuller purse draws merchants more often");
  resolve(s, "Merchant");
  assert.equal(s.phase, "choice"); assert.equal(s.event, "Merchant");
  assert.ok(choices(s).some(c => c[0] === "buy-relic") && choices(s).some(c => c[0] === "leave"));
  assert.ok(!choices(s).some(c => c[0] === "buy-tonic"), "a rested hero is not offered a tonic");
  const potions = s.potions, shards = s.shards;
  assert.deepEqual([shopPrice(s, "buy-potion"), shopPrice(s, "buy-shard")], [6, 12]);
  choose(s, "buy-potion"); choose(s, "buy-potion"); choose(s, "buy-shard");
  assert.equal(s.phase, "choice", "the shop stays open after a purchase");
  assert.equal(s.potions, potions + 2); assert.equal(s.shards, shards + 1);
  assert.equal(s.gold, 200 - 6 - 8 - 12, "each repeat costs 2 gold more");
  assert.deepEqual([shopPrice(s, "buy-potion"), shopPrice(s, "buy-shard")], [10, 14]);
  assert.equal(shopPrice(s, "trade"), 6, "the Encounter potion keeps its flat price");
  assert.ok(choices(s).some(c => c[1] === "Healing potion · 10 gold"));
  s.hp = 1; s.mana = 0; s.stamina = 0;
  choose(s, "buy-tonic");
  assert.deepEqual([s.hp, s.mana, s.stamina], [s.maxHp, 12, 10]);
  const price = shopPrice(s, "buy-relic"), before = s.gold;
  choose(s, "buy-relic");
  assert.equal(s.gold, before - price); assert.equal(s.bag.length, 1); assert.equal(s.affixes.length, 1);
  assert.ok(!choices(s).some(c => c[0] === "buy-relic"), "only one relic is sold per visit");
  s.gold = 0;
  assert.throws(() => choose(s, "buy-potion"), /You need/);
  choose(s, "leave");
  assert.ok(["road", "enemy"].includes(s.phase)); assert.equal(s.event, ""); assert.deepEqual(s.shopBought, []);
  s.phase = "road"; s.gold = 200; resolve(s, "Merchant");
  assert.equal(shopPrice(s, "buy-potion"), 6, "prices reset on the next visit");
  assert.ok(choices(s).some(c => c[0] === "buy-relic"), "a new visit sells a relic again");
});
test("saves from before the merchant load with an empty visit record", () => {
  const old = JSON.parse(JSON.stringify(fresh("Mara", false)));
  delete old.shopBought; delete old.edge; delete old.boons;
  const loaded = validate(old);
  assert.deepEqual([loaded.shopBought, loaded.edge, loaded.boons], [[], false, []]);
});
test("the update worker reloads pages in any hosting folder, not only at the site root", async () => {
  const {readFileSync} = await import("node:fs");
  const source = readFileSync(new URL("../scripts/cache.mjs", import.meta.url), "utf8");
  assert.match(source, /new URL\('\.\/', location\)\.pathname/);
  assert.doesNotMatch(source, /pathname === '\/'/);
});

const sequence = (...values) => () => (values.length ? values.shift() : 0.5);
test("a successful dodge gives the next strike a guaranteed critical hit", () => {
  const hero = { ...fresh("Scout", false), phase: "fight", foe: "Briar Hound", enemyHp: 500, enemyMax: 500, stamina: 10, hp: 80, maxHp: 80 };
  fight(hero, "dodge", sequence(0.99, 0.5));
  assert.equal(hero.edge, true, "a dodge that beats 12 earns the edge");
  const before = hero.enemyHp;
  fight(hero, "strike", sequence(0, 0.5, 0.5)); // a natural 1 would normally miss
  assert.equal(hero.edge, false, "the edge is spent by the next strike");
  assert.ok(before - hero.enemyHp > 0);
  assert.ok(hero.log.some((line) => /critical hit/.test(line)));
  fight(hero, "dodge", sequence(0, 0, 0.5)); // a fast hero rolls twice and keeps the better die, so both are low
  assert.equal(hero.edge, false, "a failed dodge earns nothing");
});
test("skill perks unlock at 5 and 10 points and change combat, potions and gold", () => {
  const base = { ...fresh("Scout", false), power: 0, luck: 0, wards: 0 };
  const at = (skill, n) => ({ ...base, [skill]: n });
  assert.equal(castCost(base), 3);
  assert.equal(castCost(at("power", 5)), 2); assert.equal(powerCost(at("power", 5), 0), 2);
  assert.equal(attributes(at("power", 10)).critical, attributes(at("power", 9)).critical + 2);
  assert.ok(potionHeal(at("luck", 5)) > potionHeal(at("luck", 4)));
  assert.equal(attributes(at("wards", 5)).resistance, attributes(at("wards", 4)).resistance + 2);
  assert.ok(hasPerk(at("wards", 10), "Iron brace") && !hasPerk(at("wards", 9), "Iron brace"));
  const killGold = (hero) => {
    const h = { ...hero, phase: "fight", foe: "Briar Hound", enemyHp: 1, enemyMax: 30, burn: 1, gold: 0, region: 0, route: "Balanced" };
    fight(h, "guard", sequence()); return h.gold;
  };
  assert.equal(killGold(at("luck", 9)), 8); assert.equal(killGold(at("luck", 10)), 10);
});
test("prestige offers three boons, applies all boons taken so far and rejects others", () => {
  const won = (extra = {}) => ({ ...fresh("Scout", false), phase: "ending", campaignWon: true, ...extra });
  const plain = fresh("Scout", true, 1, "Hard");
  assert.deepEqual(boonOffer(won()).map((b) => b[0]), ["Heirloom", "Veteran", "Windfall"]);
  assert.throws(() => prestigeHero(won(), "Apothecary"), /not on offer/);
  const first = prestigeHero(won(), "Windfall");
  assert.deepEqual(first.boons, ["Windfall"]); assert.equal(first.gold, plain.gold + 60);
  validate(JSON.parse(JSON.stringify(first)));
  const second = prestigeHero(won({ prestige: 1, boons: ["Windfall"] }), "Apothecary");
  assert.deepEqual(second.boons, ["Windfall", "Apothecary"]);
  assert.equal(second.gold, plain.gold + 60); assert.equal(second.potions, plain.potions + 4);
  const heir = prestigeHero(won(), "Heirloom");
  assert.equal(heir.bag.length, 1); assert.equal(heir.affixes.length, 1);
  validate(JSON.parse(JSON.stringify(heir)));
});
test("Heart lantern and Aether current are strong enough to matter", () => {
  assert.equal(powerByName.get("Heart lantern").amount, 12);
  assert.equal(powerByName.get("Aether current").amount, 6);
});

test("the developer lock stores only a hash and rejects wrong passwords", async () => {
  const { devHash, hashPassword, checkDevPassword } = await import("../src/devlock.ts");
  assert.match(devHash, /^[0-9a-f]{64}$/);
  assert.equal(await checkDevPassword("not the password"), false);
  assert.equal(await hashPassword("a password"), await hashPassword("a password"));
  assert.notEqual(await hashPassword("a password"), await hashPassword("another one"));
});

test("battle button damage ranges match what Cast really deals against weak, resistant and neutral foes", () => {
  for (const foe of ["Briar Hound", "Wandering Wraith", "Ironroot Colossus"]) {
    const make = () => ({ ...fresh("Scout", false), phase: "fight", foe, enemyHp: 500, enemyMax: 500, mana: 12, hp: 80, maxHp: 80 });
    const hitDraws = foe.includes("Wraith") ? 2 : 1; // a Wraith gives spells advantage, so the hit die draws twice
    const magic = attributes(make()).magic + damageBonus(make());
    const [low, high] = foeDamageRange(make(), "magic", magic + 1, magic + 10);
    const dealt = (damageDie) => {
      const hero = make();
      fight(hero, "magic", sequence(...Array(hitDraws).fill(0), damageDie));
      return hero.lastDealt - enemyDamage(foe, "magic", 2); // Cast also sets a burn that ticks the same turn
    };
    assert.equal(dealt(0), low, foe + " lowest roll");
    assert.equal(dealt(0.999), high, foe + " highest roll");
  }
  const boss = { ...fresh("Scout", false), phase: "fight", foe: "The Hollow Warden", enemyHp: 40, enemyMax: 40, difficulty: "Hard" };
  assert.deepEqual(foeDamageRange(boss, "physical", 1, 500), [1, 12], "boss hit cap applies");
  assert.deepEqual(foeDamageRange({ ...boss, enemyHp: 5 }, "physical", 8, 20), [5, 5], "never more than the health left");
});

function ladderDb() {
  const database = new DatabaseSync(":memory:");
  for (const f of ["0000_late_rocket_racer.sql", "0001_old_the_initiative.sql"]) database.exec(readFileSync("drizzle/" + f, "utf8"));
  return { prepare(sql) { const q = database.prepare(sql); return { bind: (...a) => ({ all: () => ({ results: q.all(...a) }), run: () => q.run(...a) }) }; } };
}
const hero = { name: "Test", race: "Human", level: 3, wins: 2, score: 400 };
const send = (db, method, body, headers = {}) => leaderboard(new Request("http://x/api/ladder", {
  method, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  headers: { "Content-Type": "application/json", Authorization: "Bearer " + "a".repeat(32), ...headers } }), db);
test("the ladder endpoint refuses bad input and only the owner can delete", async () => {
  const db = ladderDb();
  assert.equal((await send(db, "PUT", hero)).status, 200);
  assert.equal((await send(db, "PUT", hero, { Authorization: "" })).status, 401);
  assert.equal((await send(db, "PUT", hero, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await send(db, "PUT", "x".repeat(96001))).status, 413);
  assert.equal((await send(db, "PUT", "{nope")).status, 400);
  assert.equal((await send(db, "PUT", { ...hero, score: -1 })).status, 400);
  assert.equal((await send(db, "PUT", { ...hero, level: 0 })).status, 400);
  assert.equal((await send(db, "PUT", { ...hero, portrait: "data:text/html;base64,PHNjcmlwdD4=" })).status, 400);
  assert.equal((await send(db, "PUT", { ...hero, portrait: "data:image/jpeg;base64,/9j/AAAA" })).status, 200);
  assert.equal((await send(db, "DELETE", undefined, { Authorization: "Bearer " + "b".repeat(32) })).status, 200);
  assert.equal((await (await leaderboard(new Request("http://x/api/ladder"), db)).json()).entries.length, 1, "another key removes nothing");
  assert.equal((await send(db, "DELETE")).status, 200);
  assert.equal((await (await leaderboard(new Request("http://x/api/ladder"), db)).json()).entries.length, 0);
});
test("the ladder stops taking new heroes when full but still updates existing ones", async () => {
  const db = ladderDb();
  assert.equal((await send(db, "PUT", hero)).status, 200);
  const insert = db.prepare("INSERT INTO character_ladder(owner,name,race,level,wins,score,portrait) VALUES(?,?,?,?,?,?,?)");
  for (let i = 0; i < 4999; i++) insert.bind("o" + i, "n", "Human", 1, 0, 1, null).run();
  assert.equal((await send(db, "PUT", { ...hero, score: 500 })).status, 200, "an existing hero can still update");
  assert.equal((await send(db, "PUT", hero, { Authorization: "Bearer " + "c".repeat(32) })).status, 507, "a new hero is refused");
});
// A timeout keeps a server that cannot start from stalling the deploy for hours.
test("cloud saves keep non-English names intact when an upload arrives in pieces", { timeout: 30000 }, async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "destiny-saves-"));
  const server = spawn(process.execPath, ["--no-warnings", "--experimental-strip-types", "scripts/server.mjs"], { env: { ...process.env, PORT: "4791", SAVE_DIR: dir }, stdio: ["ignore", "pipe", "inherit"], signal: t.signal });
  try {
    await once(server.stdout, "data", { signal: t.signal });
    const state = { ...fresh(), name: "שלום" };
    const body = Buffer.from(JSON.stringify({ revision: 0, state }));
    const cut = body.indexOf(Buffer.from("שלום")) + 1; // inside the first letter
    const key = "a".repeat(48);
    const socket = net.connect(4791, "127.0.0.1");
    socket.resume();
    socket.write("PUT /api/saves/1 HTTP/1.1\r\nHost: x\r\nAuthorization: Bearer " + key + "\r\nContent-Type: application/json\r\nContent-Length: " + body.length + "\r\nConnection: close\r\n\r\n");
    socket.write(body.subarray(0, cut));
    await new Promise((r) => setTimeout(r, 150));
    socket.end(body.subarray(cut));
    await once(socket, "close", { signal: t.signal });
    const saved = await (await fetch("http://127.0.0.1:4791/api/saves/1", { headers: { Authorization: "Bearer " + key } })).json();
    assert.equal(saved.state.name, "שלום");
  } finally { server.kill(); if (server.exitCode === null) await once(server, "exit").catch(() => {}); rmSync(dir, { recursive: true, force: true }); }
});
