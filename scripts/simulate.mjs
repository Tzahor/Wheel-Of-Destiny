// Balance simulator: plays whole campaigns through the engine (no UI, no animation).
// Usage: node --experimental-strip-types scripts/simulate.mjs [campaigns=200] [seed=1]
// Compares a naive player (strike, drink at <40% HP) with a telegraph-aware player
// (guard or dodge on the turn the enemy telegraphs a heavy blow). The GAP between the two
// is what shows whether defensive play matters, so read it next to the raw win rates.
import * as E from "../src/engine.ts";
import { select } from "../src/wheel.ts";
import { manage } from "../src/inventory.ts";
import { powers } from "../src/origin.ts";
import { powerByName } from "../src/armory.ts";
import { enemyDamage } from "../src/enemies.ts";

const campaigns = Number(process.argv[2] || 200);
const baseSeed = Number(process.argv[3] || 1);
const rng = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;
const heavyNow = s => (E.heavyTurn ? E.heavyTurn(s) : s.turn % 3 === 2);

// Casters: the hero must own at least one power (CASTERS=1 re-rolls creation until it does).
const wantCasters = process.env.CASTERS === "1";
const wantNoPower = process.env.NOPOWER === "1"; // heroes who rolled no powers: physical only
const perFoe = {}; // road monsters only: fights, losses and turns by foe
// A sensible caster: attack powers when ready, heal/ward/drain only when they help, never burn a turn on a utility power otherwise.
const useMagic = (s, heavy, castToo) => {
  const gifts = powers(s.rolls);
  const boss = E.isBoss(s.foe);
  for (let i = 0; i < gifts.length; i++) {
    const g = gifts[i];
    if (s.cooldown || s.mana < E.powerCost(s, g.control)) continue;
    const e = powerByName.get(g.name)?.effect, low = s.hp / s.maxHp;
    const good = e === "burst" || e === "burn" || e === "summon" || (e === "sunder" && boss) || (e === "drain" && low <= 0.5) ||
      (e === "heal" && low < 0.5) || ((e === "guard" || e === "ward") && heavy) || (e === "mana" && s.mana < 3) || (e === "stamina" && s.stamina < 3);
    if (good) return "gift-" + i;
  }
  if (castToo && s.traits[9] && s.mana >= 3) return "magic";
  return null;
};
const policies = {
  // Smart play, powers when useful, and Cast at monsters that are weak to magic (strike the rest).
  arcane: (s, heavy) => {
    if (heavy) return "guard";
    if (s.hp / s.maxHp < 0.55 && s.potions) return "potion";
    const g = useMagic(s, heavy, false);
    if (g) return g;
    return s.traits[9] && s.mana >= 3 && enemyDamage(s.foe, "magic", 100) > 100 ? "magic" : "strike";
  },
  // Smart play that also spends powers (and optionally basic Cast) whenever they are ready.
  mage: (s, heavy) => heavy ? "guard" : s.hp / s.maxHp < 0.55 && s.potions ? "potion" : useMagic(s, heavy, false) || "strike",
  magecast: (s, heavy) => heavy ? "guard" : s.hp / s.maxHp < 0.55 && s.potions ? "potion" : useMagic(s, heavy, true) || "strike",
  // Brace (guard) on the telegraphed turn, heal on a safe turn at half health.
  smart: (s, heavy) => {
    if (heavy) return "guard";
    if (s.hp / s.maxHp < 0.55 && s.potions) return "potion";
    return "strike";
  },
  // Always dodge the telegraphed blow while stamina lasts.
  dodger: (s, heavy) => {
    if (heavy) return s.stamina >= 3 ? "dodge" : "guard";
    if (s.hp / s.maxHp < 0.55 && s.potions) return "potion";
    return "strike";
  },
  naive: (s, heavy) => (s.hp / s.maxHp < 0.4 && s.potions ? "potion" : "strike"),
  aware: (s, heavy) => {
    if (s.hp / s.maxHp < 0.4 && s.potions) return "potion";
    if (heavy) return s.stamina >= 3 && s.mana >= 0 ? (s.turn % 2 ? "dodge" : "guard") : "guard";
    return "strike";
  },
};

function housekeeping(s) {
  while (s.skill > 0) E.train(s, "power");
  let best = s.equipped, top = best ? E.damageBonus(s) : -1;
  for (const item of [...s.bag]) {
    const keep = s.equipped;
    try { manage(s, "equip", item); } catch { continue; }
    const v = E.damageBonus(s);
    if (v > top) { top = v; best = item; } else s.equipped = keep;
  }
  if (best && s.equipped !== best) { try { manage(s, "equip", best); } catch {} }
}

function play(difficulty, policy, random) {
  let s = E.fresh("Sim", true, 0, difficulty);
  const create = () => { for (let i = 0; i < 30 && s.phase === "creation"; i++) E.resolve(s, select(E.wheel(s), random).item.name, random); };
  if (wantCasters) { for (let tries = 0; tries < 50; tries++) { s = E.fresh("Sim", true, 0, difficulty); create(); if (s.traits[9]) break; } }
  if (wantNoPower) { for (let tries = 0; tries < 50; tries++) { s = E.fresh("Sim", true, 0, difficulty); create(); if (!s.traits[9]) break; } }
  const out = { won: false, roadSpins: 0, deaths: 0, potions: 0, bossFights: 0, bossTurns: 0, sovTries: 0, sovWins: 0, sovTurns: 0, goldSpent: 0, relicsBought: 0 };
  for (let i = 0; i < 4000 && !out.won; i++) {
    housekeeping(s);
    if (s.campaignWon) { out.won = true; break; }
    if (s.phase === "dead") break;
    if (s.phase === "choice") {
      // At a merchant: the relic first, then a tonic when hurt, then potions up to 5, then leave.
      const ids = E.choices(s).map(c => c[0]), afford = id => (E.shopPrice(s, id) ?? 0) <= s.gold;
      const id = s.event !== "Merchant" ? ids[0]
        : ["buy-relic", s.hp < s.maxHp * 0.6 ? "buy-tonic" : "", s.potions < 5 ? "buy-potion" : ""].find(c => c && ids.includes(c) && afford(c)) ?? "leave";
      if (id === "buy-relic") out.relicsBought = (out.relicsBought ?? 0) + 1;
      if (id.startsWith("buy-")) out.goldSpent = (out.goldSpent ?? 0) + E.shopPrice(s, id);
      E.choose(s, id, random);
    } else if (s.phase === "fight") {
      const boss = E.isBoss(s.foe), sov = s.foe === E.finalBoss;
      if (sov) out.sovTries++;
      let turns = 0;
      while (s.phase === "fight" && turns < 80) {
        const potionsBefore = s.potions;
        let action = policy(s, heavyNow(s));
        try { E.fight(s, action, random); } catch { E.fight(s, "strike", random); }
        if (s.potions < potionsBefore) out.potions++;
        turns++;
      }
      if (!boss) { const f = (perFoe[s.foe] ??= { fights: 0, lost: 0, turns: 0 }); f.fights++; f.turns += turns; if (s.enemyHp > 0) f.lost++; }
      if (boss) { out.bossFights++; out.bossTurns += turns; }
      if (sov) { out.sovTurns += turns; if (s.enemyHp === 0) out.sovWins++; }
      if (s.enemyHp > 0) out.deaths++;
    } else {
      if (s.phase === "road") { out.roadSpins++; if (out.roadSpins > 400) break; }
      const outcome = select(E.wheel(s), random).item.name;
      E.resolve(s, outcome, random);
    }
  }
  return out;
}

const pct = (n, d) => (d ? (100 * n / d).toFixed(0) + "%" : "-");
const avg = (n, d) => (d ? (n / d).toFixed(1) : "-");
console.log("campaigns per cell:", campaigns, "| seed:", baseSeed);
console.log("difficulty policy | reach end | sovereign win/try | boss turns | sov turns | deaths/camp | potions/camp | road spins | shop gold | relics bought");
for (const difficulty of (process.env.DIFF ? process.env.DIFF.split(",") : ["Easy", "Hard", "Brutal"])) {
  for (const name of (process.env.POL ? process.env.POL.split(",") : Object.keys(policies))) {
    const t = { won: 0, roadSpins: 0, deaths: 0, potions: 0, bossFights: 0, bossTurns: 0, sovTries: 0, sovWins: 0, sovTurns: 0, goldSpent: 0, relicsBought: 0 };
    for (let c = 0; c < campaigns; c++) {
      const r = play(difficulty, policies[name], rng(baseSeed * 100003 + c));
      for (const k of Object.keys(t)) t[k] += Number(r[k]);
    }
    console.log(
      difficulty.padEnd(7), name.padEnd(6), "|",
      pct(t.won, campaigns).padStart(9), "|",
      (pct(t.sovWins, t.sovTries) + " (" + t.sovWins + "/" + t.sovTries + ")").padStart(17), "|",
      avg(t.bossTurns, t.bossFights).padStart(10), "|",
      avg(t.sovTurns, t.sovTries).padStart(9), "|",
      avg(t.deaths, campaigns).padStart(11), "|",
      avg(t.potions, campaigns).padStart(12), "|",
      avg(t.roadSpins, campaigns).padStart(10), "|",
      avg(t.goldSpent, campaigns).padStart(9), "|",
      avg(t.relicsBought, campaigns).padStart(13),
    );
  }
}
if (process.env.FOES === "1") {
  console.log("\nroad monsters (all cells above): fights | lost | avg turns");
  for (const [name, f] of Object.entries(perFoe).sort())
    console.log(name.padEnd(20), String(f.fights).padStart(6), pct(f.lost, f.fights).padStart(5), avg(f.turns, f.fights).padStart(6));
}
