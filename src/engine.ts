import { affinityText, enemyDamage, roadEnemies } from "./enemies.ts";
import { enemyAttackBonus, enemyDefense, scaledEnemyHealth, type Difficulty } from "./difficulty.ts";
import { canEvolve, characterEvolutionWheel } from "./evolution.ts";
import { activities, rankOf, activityWheel, beginPrizes, companionApplies, resolveActivity, type Prize } from "./adventure.ts";
import { weaknessEffect } from "./weakness.ts";
import { rankNames } from "./ranks.ts";
import { powerByName } from "./armory.ts";
import {
  originWheel,
  steps,
  record,
  rolledStats,
  destiny,
  favor,
  powers,
  racialBonus,
  rankAdjustment,
  stageTitle,
  underdog,
} from "./origin.ts";
import { receive, affix, relicDescription, requiredLevel } from "./inventory.ts";
import {
  threadIntro,
  threadWheel,
  startThread,
  finishThread,
  questCheck,
} from "./threads.ts";
import { attributes, hasPerk } from "./attributes.ts";
import {
  paths,
  stages,
  options,
  regions,
  relics,
  tiers,
  type Outcome,
  type Route,
} from "./content.ts";
import { die,withMinimumOdds } from "./wheel.ts";
export type Phase =
  | "activity"
  | "road"
  | "creation"
  | "loot"
  | "enemy"
  | "fight"
  | "choice"
  | "thread"
  | "ending"
  | "dead";
export interface State {
  activity: "" | typeof activities[number];
  training: string;
  resume: Phase;
  prizes: Prize[];
  friendRolls: number;
  weaknessCleared: boolean;
  reserveWeapons: {name:string; mastery:number}[];
  pendingWeapon: string;
  weaponMastery: number;
  lastRank: number;
  lastStage: string;
  legacyRanks: string[];
  version: 1;
  characterId: string;
  origin: boolean;
  rolls: string[];
  name: string;
  phase: Phase;
  stage: number;
  traits: string[];
  hp: number;
  maxHp: number;
  mana: number;
  gold: number;
  xp: number;
  level: number;
  skill: number;
  power: number;
  luck: number;
  wards: number;
  potions: number;
  stamina: number;
  region: number;
  steps: number;
  spins: number;
  adventureSpins: number;
  lastAdventure: string;
  campaignWon: boolean;
  rematchGoal: number;
  rematchFights: number;
  difficulty: Difficulty;
  wins: number;
  bossesDefeated: number;
  prestige: number;
  rep: number;
  route: Route;
  bag: string[];
  affixes: string[];
  equipped: string;
  upgrades: number;
  event: string;
  foe: string;
  hasExchange: boolean;
  lastDealt: number;
  lastTaken: number;
  enemyHp: number;
  enemyMax: number;
  turn: number;
  cooldown: number;
  burn: number;
  summon: number;
  permadeath: boolean;
  log: string[];
  last: string;
  angle: number;
  quest: string;
  questsDone: number;
  weather: string;
  title: string;
  shards: number;
  curse: number;
  enchanted: boolean;
  visited: string[];
  // Achievements kept from earlier prestige journeys.
  earned: string[];
  // Counts for the current Merchant visit as "item:times" entries: each repeat costs 2 gold more, and only one relic is sold.
  shopBought: string[];
  // A successful dodge gives the next Strike or Cast a guaranteed critical hit.
  edge: boolean;
  // Prestige boons taken so far; each prestige journey starts with all of them applied.
  boons: string[];
  // Road Wheel spins left before a lost Sovereign rematch can be tried again.
  rematchWait: number;
}
export function fresh(name = "Alden", creation = true, prestige = 0, difficulty: Difficulty = "Hard"): State {
  return {
    activity: "", training: "", resume: "road", prizes: [], friendRolls: 0,
    weaknessCleared: false, reserveWeapons: [], pendingWeapon:"", weaponMastery: 0, lastRank: 0, lastStage: "", legacyRanks: ["1","1","1","1","1"],
    version: 1,
    characterId: Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join(""),
    origin: creation,
    rolls: [],
    name,
    phase: creation ? "creation" : "road",
    stage: creation ? 0 : 13,
    traits: creation
      ? []
      : [
          "Human",
          "Highland",
          "Ranger",
          "Scout",
          "Thorn Vale",
          "Merciful",
          "Fortune",
          "Ash bow",
          "Wayfarer cloak",
          "Ember lance",
          "Keen eye",
          "Lucky",
          "Watchtower",
        ],
    hp: 32,
    maxHp: 32,
    mana: 12,
    gold: 25,
    xp: 0,
    level: 1,
    skill: 0,
    power: 3 + prestige,
    luck: 0,
    wards: 0,
    potions: 2,
    stamina: 10,
    region: 0,
    steps: 0,
    spins: 0, adventureSpins: 0, lastAdventure: "", campaignWon: false, rematchGoal:0, rematchFights:0, difficulty,
    wins: 0,
    bossesDefeated: 0,
    prestige,
    rep: 0,
    route: "Balanced",
    bag: [],
    affixes: [],
    equipped: "",
    upgrades: 0,
    event: "",
    foe: "",
    hasExchange: false, lastDealt: 0, lastTaken: 0,
    enemyHp: 0,
    enemyMax: 0,
    turn: 0,
    cooldown: 0,
    burn: 0,
    summon: 0,
    permadeath: false,
    log: ["Your journey begins at Cinderwatch."],
    last: "",
    angle: 0,
    quest: "",
    questsDone: 0,
    weather: "",
    title: "Wayfarer",
    shards: 0,
    curse: 0,
    enchanted: false,
    visited: [], earned: [], shopBought: [], edge: false, boons: [], rematchWait: 0,
  };
}
export const finalBoss = "Sovereign of Ash";
export function isBoss(name: string) {
  return (
    name === finalBoss ||
    name === "Keeper of Teeth" ||
    regions.some((r) => r.boss === name)
  );
}
export const region = (s: State) => regions[s.region];
export function log(s: State, message: string) {
  if (s.log[0] === message) return;
  s.log = [message, ...s.log].slice(0, 60);
}
export function xp(s: State, amount: number) {
  s.xp += amount;
  while (s.xp >= s.level * 20) {
    s.xp -= s.level * 20;
    s.level++;
    s.skill++;
    s.maxHp += 4;
    s.hp = Math.min(s.maxHp, s.hp + 8);
    log(s, "Level " + s.level + " reached. A skill point is yours.");
  }
}
export const gear = (s: State) =>
  s.equipped
    ? relics.indexOf(s.equipped) +
      1 +
      (affix(s) === "Keen" ? 2 : affix(s) === "Bloodbound" ? 4 : 0)
    : 0;
export function damageBonus(s: State) {
  return gear(s) + s.upgrades + (s.enchanted ? 3 : 0);
}
export function wheel(s: State): Outcome[] {
  const assisted = companionApplies(s);
  if (s.phase === "activity") {
    const choices = activityWheel(s);
    return assisted ? withMinimumOdds(choices.map(o => ({...o, weight:o.weight * (1 + 0.015 * Number(o.name))}))) : choices;
  }
  if (s.phase === "thread") return s.event === "Evolution" ? characterEvolutionWheel(s) : threadWheel(s.event);
  if (s.phase === "creation") {
    if (s.origin) return originWheel(s.rolls, s.prestige);
    const [label, ...base] = stages[s.stage];
    const names = [...base];
    if (s.prestige && label === "Race") names.push("Celestial");
    if (s.prestige && label === "Class") names.push("Starseer");
    if (label === "Subrace" && s.traits[0] === "Elf")
      names.splice(0, 2, "Woodland", "Moonlit");
    const ancestry = s.traits[0];
    const affinity: Record<string, string> = {
      Elf: "Ranger",
      Dwarf: "Vanguard",
      Tiefling: "Warlock",
      Human: "Spellblade",
      Celestial: "Starseer",
      Dragonkin: "Spellblade",
    };
    return options(names, "spark").map((o) => ({
      ...o,
      weight:
        o.weight *
        (label === "Class" && o.name === affinity[ancestry] ? 1.6 : 1),
    }));
  }
  if ((s.phase === "road" || s.phase === "enemy") && rematchReady(s))
    return [{name:"Final Boss",weight:1,icon:"swords",color:"#96482e",rarity:"Legendary",
      detail:"The Sovereign of Ash has returned. Spin to begin the rematch."}];
  if (s.phase === "enemy")
    return options(
      s.steps >= 4 && (s.bossesDefeated < 5 || s.campaignWon)
        ? [s.campaignWon ? regions[s.bossesDefeated % regions.length].boss : region(s).boss]
        : roadEnemies(region(s).enemy),
      "swords",
    ).map(o => ({...o,detail: isBoss(o.name) ? "Face a guardian in combat. Victory earns a guardian prize roll." : affinityText(o.name) + " Victory earns a battle prize roll."}));
  const fate = destiny(s.rolls);
  // Only luck shifts road and relic odds; relic damage stays a combat bonus.
  const fortune = attributes(s).luck;
  if (s.phase === "loot") {
    const weights = [50, 25, 15, 7, 2.5, 0.45, 0.05];
    const list = relics
      .map((n, i) => ({
        ...options([n], "chest")[0],
        color: paths[i % 6].color,
        rarity: tiers[i],
        detail: relicDescription(n),
        weight:
          weights[i] *
          favor(fate, i / 3 - 1) * (assisted ? 1 + i * 0.08 : 1) *
          (1 + (i * (fortune + s.level)) / 25),
      }))
      .filter((x) => !s.bag.includes(x.name));
    return list.length ? withMinimumOdds(list) : options(["Royal purse", "Moon shard cache", "Master smith"], "chest").map((o, i) => ({...o,
      detail:["Collect 30 gold.", "Collect 3 moon shards for potions and enchanting.", "Temper your weapon for free (+1 damage)."][i] + " You already own every relic."}));
  }
  const finalAvailable = s.bossesDefeated >= 5 && !s.campaignWon;
  const road = withMinimumOdds(paths.map((p, i) => ({
    ...p,
    weight:
      (p.name === s.lastAdventure ? 0.5 : 1) *
      (assisted && ["Treasure","Train","Sanctuary"].includes(p.name) ? 1.18 : 1) *
      // Good fate tilts the road toward Treasure, Sanctuary and Train and away from Battle, at half strength.
      favor(fate / 2, i === 3 ? -1 : [2, 4, 8].includes(i) ? 1 : 0) *
      (p.weight +
        ([1, 2, 5].includes(i)
          ? s.spins
            ? fortune
            : 0
          : 0) +
        (i === 3
          ? s.route === "Bold"
            ? 20
            : s.route === "Cautious"
              ? -12
              : 0
          : 0) +
        (i === 4 && s.hp < s.maxHp / 2 ? 8 : 0) +
        (i === 0 ? s.rep : 0) +
        (i === 5 && s.weather === "Falling stars" ? 10 : 0) -
        (i === 4 && s.weather === "Long winter" ? 5 : 0) +
        (i === 3 ? s.curse : 0) +
        // A full purse draws merchants; an empty one never does (filtered below).
        (i === 7 ? Math.min(10, Math.floor(s.gold / 10)) : 0)),
  })).filter(p => (p.name !== "Evolve" || canEvolve(s)) && (p.name !== "Merchant" || s.gold >= potionPrice(s))),finalAvailable ? 2.5 : 2);
  if (finalAvailable)
    road.push({
      name: "Final Boss",
      icon: "swords",
      color: "#96482e",
      rarity: "Legendary",
      detail: "Face the Sovereign of Ash to win the campaign.",
      weight: road.reduce((sum, p) => sum + p.weight, 0) / (s.lastAdventure === "Final Boss" ? 8 : 4),
    });
  return road;
}
export const potionHeal = (s: State) => Math.ceil(s.maxHp * (hasPerk(s, "Lucky draught") ? 0.4 : 0.3));
export function rematchReady(s: State) {
  return s.campaignWon && s.rematchGoal > 0 && s.rematchFights >= s.rematchGoal && !s.rematchWait;
}
function countRematchFight(s: State) {
  if (s.rematchGoal && s.foe !== finalBoss) s.rematchFights = Math.min(s.rematchGoal,s.rematchFights + 1);
}
export function achievements(s: State) {
  return ([
    ["First turning", s.spins >= 1, "Spin any wheel."],
    ["Blooded blade", s.wins >= 1, "Win a fight."],
    ["Friend of pilgrims", s.rep >= 3, "Aid lantern pilgrims three times (" + Math.min(3, s.rep) + " / 3)."],
    ["Beacon bearer", s.campaignWon || s.prestige > 0, "Defeat the Sovereign of Ash."],
  ] as const).map(([name, now, how]) => ({ name, how, earned: now || s.earned.includes(name) }));
}
// A prestige journey restarts the hero but keeps its name, difficulty, permadeath choice, achievements and bestiary.
export const boons = [
  ["Heirloom", "Start with a relic (a new one each time you take it)."],
  ["Veteran", "Start with 2 extra skill points."],
  ["Windfall", "Start with 60 extra gold."],
  ["Apothecary", "Start with 4 extra healing potions."],
  ["Moon-touched", "Start with 8 moon shards, enough to enchant your weapon at once."],
  ["Star-touched", "Gain 2 permanent luck."],
] as const;
// Three boons are offered each prestige, rotating through the list.
export const boonOffer = (s: State) => [0, 1, 2].map((k) => boons[(s.prestige * 3 + k) % boons.length]);
export function prestigeHero(s: State, boon?: string): State {
  if (s.phase !== "ending" && !(s.campaignWon && s.phase === "road")) throw Error("Win the campaign first.");
  if (boon && !boonOffer(s).some(([name]) => name === boon)) throw Error("That boon is not on offer.");
  const next = fresh(s.name, true, s.prestige + 1, s.difficulty);
  next.boons = boon ? [...s.boons, boon] : [...s.boons];
  for (const b of next.boons) {
    if (b === "Heirloom") { const relic = relics.find((r) => !next.bag.includes(r)); if (relic) receive(next, relic); }
    else if (b === "Veteran") next.skill += 2;
    else if (b === "Windfall") next.gold += 60;
    else if (b === "Apothecary") next.potions += 4;
    else if (b === "Moon-touched") next.shards += 8;
    else if (b === "Star-touched") next.luck += 2;
  }
  next.permadeath = s.permadeath;
  next.earned = achievements(s).filter((a) => a.earned).map((a) => a.name);
  next.visited = [...s.visited];
  return next;
}
export function continueJourney(s: State) {
  if (s.phase !== "ending") throw Error("Finish the campaign first.");
  s.campaignWon = true;
  s.rematchGoal = s.rematchGoal ? Math.min(20,s.rematchGoal+5) : 10;
  s.rematchFights = 0;
  s.phase = "road";
  s.steps = 0;
  s.hp = s.maxHp;
  s.mana = 12;
  log(s,"The beacon burns. Your journey continues.");
}
// Each road step grants 5 travel XP; messages that name an XP amount include it.
function advance(s: State, travelXp = true) {
  s.steps++;
  s.stamina = Math.min(10, s.stamina + 4);
  s.event = "";
  s.mana = Math.min(12, s.mana + 2);
  if (travelXp) xp(s, 5);
  s.phase = s.steps >= 4 && (s.bossesDefeated < 5 || s.campaignWon) ? "enemy" : "road";
}
export function resolve(s: State, name: string, random = Math.random) {
  if (!["creation", "road", "enemy", "loot", "thread", "activity"].includes(s.phase))
    throw Error("Outcome unavailable");
  const outcome = wheel(s).find(item => item.name === name);
  if (!outcome) throw Error("Outcome unavailable");
  const {phase, activity, event, quest, training} = s;
  const rewardWeapon = s.pendingWeapon || s.traits[7];
  const oldRank = activity === "Practice" ? rankOf(s,training) : 0;
  applySpin(s, outcome, random);
  if (phase === "creation") return powerByName.has(name) && /^Power \d+$/.test(steps(s.rolls)[s.rolls.length-1]) ? outcome.detail : undefined;
  let detail = outcome.detail;
  if (phase === "loot") {
    detail = name === "Royal purse" ? "You collected 30 gold." : name === "Moon shard cache" ? "You collected 3 moon shards." :
      name === "Master smith" ? "The smith tempers your weapon for free. Temper bonus +" + s.upgrades + "." : relicDescription(name,s) + " You also earned 1 moon shard.";
    if (quest && !s.quest) detail += " Relic survey completed. You earned 16 gold, 2 additional shards and a survey prize roll.";
  } else if (phase === "thread" && event === "Dungeon" && name === "Flooded gallery") {
    detail = s.log[0];
  } else if (phase === "thread" && event === "Magic") {
    detail = "Learned " + name + ". " + (powerByName.get(name)?.detail || detail);
  } else if (phase === "thread" && event === "Curse") {
    detail += " Battle is also more likely while the curse lasts.";
  } else if (s.phase === "fight") {
    detail = s.foe + " enters combat with " + s.enemyHp + " health. " + detail;
  } else if (activity === "Training") {
    detail += ". Spin again to train this attribute. Lower ranks are locked.";
  } else if (activity === "Practice") {
    // Speak in effective ranks, the same number the result headline and Character sheet show.
    const effective = (rank: number) => s.origin ? rankAdjustment(record(s.rolls), training, rank, s.weaknessCleared, s.prestige).value : rank;
    detail = stageTitle(training,s.rolls) + (Number(name) === oldRank ? " held at rank " + effective(oldRank) : " improved from rank " + effective(oldRank) + " to " + effective(Number(name))) + " / 15. Return to the road wheel.";
  } else if (activity === "Armory") {
    detail = "Found " + name + " (" + detail + "). Roll its mastery to compare Attack.";
  } else if (activity === "Weapon mastery") {
    detail = rewardWeapon === s.traits[7] ? rewardWeapon + " is equipped with mastery " + s.weaponMastery + "/15." : rewardWeapon + " is in your inventory. Its Attack did not exceed your equipped weapon’s Attack.";
  }
  log(s,s.last + ". " + detail);
  return detail;
}
function applySpin(s: State, outcome: Outcome, random: () => number) {
  const name = outcome.name;
  s.spins++;
  if (s.phase === "road") {
    s.adventureSpins++;
    s.lastAdventure = name;
    // The curse lasts a number of Road Wheel spins, including rematch spins.
    s.curse = Math.max(0, s.curse - 1);
    s.rematchWait = Math.max(0, s.rematchWait - 1);
  }
  const rating = s.phase === "creation" && s.origin ? steps(s.rolls)[s.rolls.length] :
    s.activity === "Practice" ? s.training : s.activity === "Weapon mastery" ? "Weapon mastery" : "";
  s.lastRank = rankNames(rating) ? Number(name) : 0;
  s.lastStage = s.lastRank || rating === "Weakness" ? rating : "";
  s.last = outcome.label || name;
  if (companionApplies(s)) s.friendRolls--;
  if (s.phase === "creation") log(s, "The wheel reveals " + s.last + ".");
  if (s.phase === "activity") return resolveActivity(s, name);
  if (s.phase === "thread") {
    if (finishThread(s, name, random) === "advance") advance(s);
    return;
  }
  if (s.phase === "creation") {
    if (s.origin) {
      s.rolls.push(name);
      if (s.rolls.length === 1) log(s, name + " · " + racialBonus(name));
      if (s.rolls.length === steps(s.rolls).length) {
        const r = record(s.rolls);
        if (weaknessEffect(r.Weakness) === "Mana") s.mana = Math.max(0,s.mana-1);
        s.weaponMastery = Number(r["Weapon mastery"] || 0);
        const chosen = powers(s.rolls);
        s.traits = [
          r.Race,
          "",
          "Wayfarer",
          "",
          "",
          "",
          "",
          r["Weapon type"] || "Unarmed",
          "Travel clothes",
          chosen[0]?.name || "",
          "",
          "",
          "Watchtower",
        ];
        s.stage = 13;
        s.phase = "road";
        s.maxHp += 2 * rolledStats(s.rolls, false, s.prestige).durability;
        s.hp = s.maxHp;
        if (underdog(s.rolls)) {
          s.skill += 2;
          s.potions++;
          log(s, "The wheel was unkind, so the lantern keeper sends you off with 2 skill points and an extra potion.");
        }
        log(
          s,
          "Your character is ready. Save a snapshot in the ranking ladder.",
        );
      }
      return;
    }
    s.traits.push(name);
    s.stage++;
    if (s.stage === stages.length) {
      s.phase = "road";
      s.luck +=
        Number(s.traits.includes("Lucky")) +
        Number(s.traits.includes("Fortune"));
      s.power +=
        Number(s.traits.includes("Might")) +
        Number(s.traits.includes("Vanguard"));
      s.wards +=
        Number(s.traits.includes("Iron mail")) +
        Number(s.traits.includes("Dwarf"));
      s.mana = s.traits.includes("Warlock") ? 12 : 10;
      log(s, "You set out from " + name + ".");
    }
    return;
  }
  if (s.phase === "loot") {
    questCheck(s, "Relic survey");
    if (name === "Royal purse") s.gold += 30;
    else if (name === "Moon shard cache") s.shards += 3;
    else if (name === "Master smith") s.upgrades++;
    else {
      receive(s, name, random);
      s.shards++;
    }
    advance(s);
    beginPrizes(s);
    return;
  }
  if (s.phase === "enemy" || name === "Final Boss") {
    s.hasExchange = false;
    s.phase = "fight";
    s.foe = name === "Final Boss" ? finalBoss : name;
    s.enemyMax = s.enemyHp = scaledEnemyHealth(s,
      (s.foe === finalBoss ? 65 : isBoss(s.foe) ? 30 : 24) +
      s.region * 5 +
      s.prestige * 3);
    s.turn = s.cooldown = s.burn = s.summon = 0;
    s.edge = false;
    if (!s.visited.includes(s.foe)) s.visited.push(s.foe);
    return;
  }
  s.event = name;
  if (name === "Merchant") s.shopBought = [];
  if (name === "Evolve") { startThread(s,"Evolution"); return; }
  if (name === "Train") { s.phase = "activity"; s.activity = "Training"; return; }
  if (name === "Battle") s.phase = "enemy";
  else if (name === "Treasure") s.phase = "loot";
  else s.phase = "choice";
}
// Road merchant prices live here so the menu, the buttons and the purchases agree.
const potionPrice = (s: State) => s.weather === "Golden caravan" ? 3 : 6;
const relicPrice = (name: string) => { const i = relics.indexOf(name); return 20 + 10 * i + 5 * i * i; };
// The relic on offer stays fixed for a visit, because steps only change when you leave.
const merchantRelic = (s: State) => { if (bought(s, "buy-relic")) return ""; const left = relics.filter(r => !s.bag.includes(r)); return left.length ? left[s.steps % left.length] : ""; };
const bought = (s: State, id: string) => Number(s.shopBought.find(x => x.startsWith(id + ":"))?.split(":")[1] ?? 0);
const repeats = (s: State, id: string) => 2 * bought(s, id);
export function shopPrice(s: State, id: string): number | undefined {
  switch (id) {
    case "trade": return potionPrice(s);
    case "buy-potion": return potionPrice(s) + repeats(s, id);
    case "buy-tonic": return 14 + repeats(s, id);
    case "buy-shard": return 12 + repeats(s, id);
    case "buy-relic": return merchantRelic(s) ? relicPrice(merchantRelic(s)) : undefined;
  }
}
export function choices(s: State): [string, string][] {
  switch (s.event) {
    case "Merchant": {
      const relic = merchantRelic(s);
      const list: [string, string][] = [["buy-potion", "Healing potion · " + shopPrice(s, "buy-potion") + " gold"]];
      if (s.hp < s.maxHp || s.mana < 12 || s.stamina < 10) list.push(["buy-tonic", "Vigor tonic · restore all health, mana and stamina · " + shopPrice(s, "buy-tonic") + " gold"]);
      list.push(["buy-shard", "Moon shard · " + shopPrice(s, "buy-shard") + " gold"]);
      if (relic) list.push(["buy-relic", relic + " (" + tiers[relics.indexOf(relic)] + (requiredLevel(relic) > s.level ? ", needs level " + requiredLevel(relic) : "") + ") · " + relicPrice(relic) + " gold"]);
      list.push(["leave", "Leave the stall"]);
      return list;
    }
    case "Encounter":
      return [
        ...(!s.quest
          ? [["contract", "Read a contract · Quest Wheel"] as [string, string]]
          : []),
        ["aid", "Guide the pilgrim · +1 reputation"],
        [
          "trade",
          "Buy a potion · " +
            (s.weather === "Golden caravan" ? 3 : 6) +
            " gold",
        ],
      ];
    case "Discovery":
      return [
        ["search", "Search the vault · D20 check"],
        ["map", "Chart the ruins · 13 XP"],
        ["dungeon", "Descend · Dungeon Wheel"],
      ];
    case "Sanctuary":
      return [
        ...(s.hp < s.maxHp || s.mana < 12 ? [["rest", "Rest · recover 12 health"] as [string, string]] : []),
        ["brew", "Gather herbs · +1 potion"],
        ["prayer", "Pray · Blessing Wheel"],
      ];
    default:
      return [
        ["bless", "Follow the star · +1 luck for good"],
        ["risk", "Challenge fate · win 18 gold or lose 4 health"],
        ["curse", "Harvest moon shards · Curse Wheel"],
      ];
  }
}
export interface AdventureNotice { title: string; detail: string; brief?: boolean }
function notice(s: State,title: string,detail: string, brief = false): AdventureNotice {
  log(s,title + ". " + detail);
  return {title,detail,brief};
}
export function choose(s: State, id: string, random = Math.random) {
  if (s.phase !== "choice" || !choices(s).some((x) => x[0] === id))
    throw Error("Choice unavailable");
  const contract = s.quest;
  let result: AdventureNotice;
  if (id.startsWith("buy-")) return buy(s, id, random);
  switch (id) {
    case "leave":
      result = {title:"Left the stall", detail:"You pack up your purchases and walk on.", brief:true};
      s.shopBought = [];
      break;
    case "contract":
      startThread(s, "Quest");
      return notice(s,"Quest Wheel",threadIntro("Quest"),true);
    case "dungeon":
      startThread(s, "Dungeon");
      return notice(s,"Dungeon Wheel",threadIntro("Dungeon"),true);
    case "prayer":
      startThread(s, "Blessing");
      return notice(s,"Blessing Wheel",threadIntro("Blessing"),true);
    case "curse":
      startThread(s, "Curse");
      return notice(s,"Curse Wheel",threadIntro("Curse"),true);
    case "trade": {
      const price = s.weather === "Golden caravan" ? 3 : 6;
      if (s.gold < price)
        throw Error("You need " + price + " gold.");
      s.gold -= price;
      s.potions++;
      result = {title:"Potion purchased", detail:"Spent " + price + " gold. You now carry " + s.potions + (s.potions === 1 ? " healing potion." : " healing potions."), brief:true};
      break;
    }
    case "aid":
      result = {title:"Pilgrim guided",detail:"Gained 1 reputation and " + (11 + Math.floor((attributes(s).charisma - 10) / 2)) + " XP for guiding the pilgrim.",brief:true};
      s.rep++;
      questCheck(s, "Pilgrim escort");
      xp(s, 6 + Math.floor((attributes(s).charisma - 10) / 2));
      break;
    case "search": {
      const r = die(
        20,
        attributes(s).luck + Math.floor((attributes(s).wisdom - 10) / 2),
        s.route === "Bold" ? -1 : s.route === "Cautious" ? 1 : 0,
        random,
      );
      const check = " (roll: " + r.text + ", needed 10)";
      if (r.total >= 10) {
        s.phase = "loot";
        return notice(s,"Vault opened","Spin the Treasure Wheel to claim what is inside." + check);
      }
      result = {title:"Failed to open vault",detail:"The trap costs you " + Math.min(3,s.hp-1) + " health." + check};
      s.hp = Math.max(1, s.hp - 3);
      break;
    }
    case "map":
      result = {title:"Ruins mapped",detail:"Charting the ruins earned you 13 XP.",brief:true};
      xp(s, 8);
      break;
    case "rest":
      result = {title:"Rest complete",detail:"Recovered " + Math.min(12,s.maxHp-s.hp) + " health and " + (12-s.mana) + " mana at the sanctuary.",brief:true};
      s.hp = Math.min(s.maxHp, s.hp + 12);
      s.mana = 12;
      break;
    case "brew":
      s.potions++;
      result = {title:"Healing potion brewed",detail:"Added 1 healing potion. You now carry " + s.potions + ".",brief:true};
      break;
    case "bless":
      s.luck++;
      result = {title:"Star followed",detail:"Gained 1 permanent luck, improving vault checks and treasure odds.",brief:true};
      break;
    case "risk": {
      const r = die(100, s.luck, 0, random);
      const won = r.total >= 45;
      result = {title:won ? "Fate challenge won" : "Fate challenge lost",detail:(won ? "You earned 18 gold." : "You lost " + Math.min(4,s.hp-1) + " health.") + " (roll: " + r.text + ", needed 45)"};
      if (won) s.gold += 18;
      else s.hp = Math.max(1, s.hp - 4);
      break;
    }
    default: throw Error("Choice unavailable");
  }
  advance(s);
  beginPrizes(s);
  if (contract && !s.quest) return notice(s,"Contract fulfilled",result.detail + " " + contract + " earned you 16 gold, 2 moon shards and a quest prize roll.");
  return notice(s,result.title,result.detail,result.brief);
}
// A purchase keeps the shop open so you can buy more; "leave" ends the visit.
function buy(s: State, id: string, random: () => number) {
  const price = shopPrice(s, id)!;
  if (s.gold < price) throw Error("You need " + price + " gold.");
  let title: string, detail: string;
  switch (id) {
    case "buy-potion": s.potions++; title = "Potion purchased"; detail = "You now carry " + s.potions + (s.potions === 1 ? " healing potion." : " healing potions."); break;
    case "buy-tonic": s.hp = s.maxHp; s.mana = 12; s.stamina = 10; title = "Vigor tonic drunk"; detail = "Health, mana and stamina are full."; break;
    case "buy-shard": s.shards++; title = "Moon shard purchased"; detail = "You now hold " + s.shards + " moon shards."; break;
    default: { const name = merchantRelic(s); receive(s, name, random); title = name + " purchased"; detail = relicDescription(name, s); }
  }
  s.gold -= price;
  s.shopBought = [...s.shopBought.filter(x => !x.startsWith(id + ":")), id + ":" + (bought(s, id) + 1)];
  return notice(s, title, "Spent " + price + " gold. " + detail, true);
}
export const castCost = (s: State) => hasPerk(s, "Arcane focus") ? 2 : 3;
export function powerCost(s: State, control = 0) {
  return Math.max(1,
    castCost(s) -
    (control >= 12 ? 2 : control >= 4 ? 1 : 0)
  );
}
// Hard and Brutal bosses (guardians and the Sovereign) are tougher; Easy leaves them as ordinary fights with a telegraph.
const toughBoss = (s: State) => isBoss(s.foe) && s.difficulty !== "Easy";
// A tough boss turns on you below half health and telegraphs a heavy blow every other turn.
export const enraged = (s: State) => toughBoss(s) && s.enemyHp * 2 <= s.enemyMax;
// The turn the enemy telegraphs a heavy blow. The battle card reads this same rule.
export const heavyTurn = (s: State) => enraged(s) ? s.turn % 2 === 1 : s.turn % 3 === 2;
// No single hit takes more than this share of a boss's health, so bosses outlast the first telegraph.
const bossHitCap = 0.3;
// Tuning: boss heavy blows scale by this, and a brace lets this share of a heavy blow through.
const bossHeavyScale = 1.5, braceKeeps = 0.3;
// What a blow whose base damage runs from low to high does to the current foe: weakness or resistance,
// the boss hit cap and the health the foe has left, exactly as fight() applies them. The battle buttons show this.
export function foeDamageRange(s: State, type: "physical" | "magic", low: number, high: number): [number, number] {
  const fit = (n: number) => Math.min(enemyDamage(s.foe, type, n), s.enemyHp, toughBoss(s) ? Math.ceil(s.enemyMax * bossHitCap) : Infinity);
  return [fit(low), fit(high)];
}
export function fight(s: State, action: string, random = Math.random) {
  if (s.phase !== "fight") throw Error("No active battle");
  const stats = attributes(s);
  const heavy = heavyTurn(s);
  let braced = false;
  // A hit is capped for bosses and by the health the enemy has left, so the log and the panel report the same number.
  const limit = (n: number) => Math.min(n, s.enemyHp, toughBoss(s) ? Math.ceil(s.enemyMax * bossHitCap) : Infinity);
  let guard = 0;
  let damage = 0;
  let report = "";
  // Health the hero pays this turn (a Bloodbound strike), shown as damage taken.
  let selfCost = 0;
  if (action === "strike" || action === "magic") {
    const magic = action === "magic";
    if (magic && s.origin && !s.traits[9]) throw Error("No power learned.");
    if (magic && s.mana < castCost(s)) throw Error("You need " + castCost(s) + " mana.");
    if (magic) s.mana -= castCost(s);
    // Strike aims with half of Attack so the D20 still matters; damage keeps all of it.
    const bonus = magic ? stats.magic : stats.attack;
    const aim = magic ? stats.magic : Math.floor(stats.attack / 2);
    const defense = enemyDefense(s, isBoss(s.foe) && s.foe !== finalBoss);
    const hit = die(
      20,
      aim,
      magic && s.foe.includes("Wraith") ? 1 : 0,
      random,
    );
    const dmg = die(
      magic ? 10 : 6,
      bonus + damageBonus(s),
      0,
      random,
    );
    // A natural 1 to 3 always misses, so even the strongest hero can whiff. Spells never miss or graze:
    // the D20 only decides critical hits, which is what Cast trades its lower damage for.
    const edge = s.edge;
    s.edge = false;
    const crit = edge || hit.raw > 20 - stats.critical;
    const whiff = !magic && !edge && hit.raw <= 3;
    const lands = magic || edge || (!whiff && (hit.total >= defense || hit.raw === 20));
    damage =
      whiff
        ? 0
        : lands
          ? dmg.total * (crit ? stats.criticalDamage : 1)
          : 1;
    const full = enemyDamage(s.foe,magic ? "magic" : "physical",damage);
    damage = limit(full);
    // Say so when the boss hit cap trimmed the blow, since the dice total would otherwise not match the damage.
    const trimmed = toughBoss(s) && full > Math.ceil(s.enemyMax * bossHitCap) ? " · boss hit cap " + Math.ceil(s.enemyMax * bossHitCap) : "";
    // Plain outcome first; the dice stay in brackets for players who want them.
    const verb = magic ? "Your spell" : "Your strike";
    const outcome = whiff ? " misses" : lands
      ? (crit ? " lands a critical hit for " : magic ? " strikes true for " : " hits for ") + damage
      : " grazes for " + damage;
    report = verb + outcome + " (" + (magic ? "crit roll: " + hit.text : "roll: " + hit.text + ", needed " + defense) + " · damage " + dmg.text + (edge ? " · edge from your dodge" : "") + trimmed + ")";
    if (magic && damage) s.burn = 2;
    if (affix(s) === "Bloodbound") {
      selfCost = s.hp - Math.max(1, s.hp - 2);
      s.hp -= selfCost;
    }
  } else if (action === "skill" || action.startsWith("gift-")) {
    const bound = action.startsWith("gift-")
      ? powers(s.rolls)[Number(action.slice(5))]
      : undefined;
    if (action.startsWith("gift-") && !bound) throw Error("Unknown power.");
    const ability = bound?.name || s.traits[9];
    if (!ability) throw Error("No power learned.");
    const cost = powerCost(s, bound?.control);
    if (s.cooldown || s.mana < cost)
      throw Error("Ability is recovering or needs " + cost + " mana.");
    s.cooldown = bound ? Math.max(1, 5 - Math.floor(bound.control / 2)) : 4;
    s.mana -= cost;
    const gift = powerByName.get(ability);
    if (!gift) throw Error("Unknown power.");
    const n = gift.amount;
    let extra = 0;
    switch (gift.effect) {
      case "summon":
        s.summon = n;
        break;
      case "guard":
        guard = n;
        break;
      case "heal":
        s.hp = Math.min(s.maxHp, s.hp + n);
        break;
      case "burn":
        s.burn = n;
        break;
      case "burst":
        extra = n;
        break;
      case "mana":
        s.mana = Math.min(12, s.mana + n);
        break;
      case "stamina":
        s.stamina = Math.min(10, s.stamina + n);
        break;
      case "sunder":
        if (isBoss(s.foe)) extra = n;
        break;
      case "drain":
        if (s.hp <= s.maxHp / 2) {
          extra = n;
          s.hp = Math.min(s.maxHp, s.hp + n);
        }
        break;
      case "ward":
        guard = n;
        s.stamina = Math.min(10, s.stamina + n);
        break;
    }
    const roll = die(
      12,
      stats.magic + (bound?.strength || 0) + extra,
      0,
      random,
    );
    const full = enemyDamage(s.foe,"magic",roll.total);
    damage = limit(full);
    const trimmed = toughBoss(s) && full > Math.ceil(s.enemyMax * bossHitCap) ? " · boss hit cap " + Math.ceil(s.enemyMax * bossHitCap) : "";
    report = ability + " deals " + damage + " damage for " + cost + " mana. " + gift.detail + " (roll: " + roll.text + trimmed + ")";
  } else if (action === "dodge") {
    if (s.stamina < 3) throw Error("Dodging needs 3 stamina.");
    s.stamina -= 3;
    const roll = die(20, stats.dodge, stats.speed >= 13 ? 1 : 0, random);
    guard = roll.total >= 12 ? 30 : 2;
    if (guard === 30) s.edge = true;
    report =
      (guard === 30 ? "You dodge the next blow and gain the edge: your next Strike or Cast is a critical hit" : "Your dodge falters") + " (roll: " + roll.text + ", needed 12)";
  } else if (action === "guard") {
    guard = 8;
    report = "Guard raised by 8 for this turn. Recovered " + Math.min(4,12-s.mana) + " mana and " + Math.min(3,10-s.stamina) + " stamina";
    // Bracing against a telegraphed heavy blow always works: it cuts that blow by 70% and ripostes for half a strike.
    if (heavy) {
      braced = true;
      const riposte = die(6, stats.attack + damageBonus(s), 0, random);
      damage = limit(enemyDamage(s.foe, "physical", Math.ceil(riposte.total / 2)));
      report = "You brace for the heavy blow and counter for " + damage + ". Recovered " + Math.min(4,12-s.mana) + " mana and " + Math.min(3,10-s.stamina) + " stamina";
    }
    s.stamina = Math.min(10, s.stamina + 3);
    s.mana = Math.min(12, s.mana + 4);
  } else if (action === "potion") {
    if (!s.potions) throw Error("No potions remain.");
    report = "Healing potion restored " + Math.min(potionHeal(s),s.maxHp-s.hp) + " health";
    s.potions--;
    s.hp = Math.min(s.maxHp, s.hp + potionHeal(s));
  } else throw Error("Unknown action");
  if (s.burn) {
    const burn = enemyDamage(s.foe,"magic",2);
    report += " · Burn deals " + burn + " damage";
    damage += burn;
    s.burn--;
  }
  if (s.summon) {
    const summon = enemyDamage(s.foe,"magic",3);
    report += " · Summon deals " + summon + " damage";
    damage += summon;
    s.summon--;
  }
  s.hasExchange = true;
  s.lastDealt = Math.min(s.enemyHp,damage);
  s.lastTaken = selfCost;
  s.enemyHp -= s.lastDealt;
  log(s, report + ".");
  if (!s.enemyHp) {
    countRematchFight(s);
    s.wins++;
    s.shards++;
    s.prizes.push(isBoss(s.foe) ? "Guardian" : "Battle");
    questCheck(s, "Hound bounty");
    const gold = Math.floor((8 + s.region * 3 + (s.route === "Bold" ? 4 : 0)) * (hasPerk(s, "Fortune's purse") ? 1.25 : 1));
    s.gold += gold;
    const reward = "Battle rewards: " + gold + " gold, 1 moon shard and 19 XP. " + (s.prizes.includes("Hound bounty") ? "Bounty complete: 16 extra gold, 2 shards and a second prize roll." : "Your prize wheel is ready.");
    xp(s, 19);
    if (s.foe === finalBoss) {
      s.campaignWon = true;
      s.phase = "ending";
      s.hp = s.maxHp;
      s.mana = 12;
      log(s, "The Sovereign of Ash falls. The beacon burns again.");
      beginPrizes(s);
      return notice(s,"You defeated " + s.foe,"The campaign is won! " + reward);
    }
    if (isBoss(s.foe)) {
      s.bossesDefeated++;
      if (s.bossesDefeated === 5 && !s.campaignWon) {
        if (s.foe === region(s).boss) {
          log(s, region(s).boss + " falls. The ember seal is yours.");
          s.region = Math.min(regions.length - 1, s.region + 1);
        }
        s.phase = "road";
        s.steps = 0;
        s.hp = s.maxHp;
        s.mana = 12;
        log(
          s,
          "Five bosses defeated. Final Boss is now on the road wheel.",
        );
        beginPrizes(s);
        return notice(s,"You defeated " + s.foe,"Five guardians have fallen. The Final Boss is unlocked. " + reward);
      }
    }
    if (s.foe === region(s).boss || (s.campaignWon && regions.some((r) => r.boss === s.foe))) {
      log(s, s.campaignWon ? s.foe + " falls again. The road ahead is clear for now." : s.foe + " falls. The ember seal is yours.");
      s.region = Math.min(regions.length - 1, s.region + 1);
      s.steps = 0;
      s.hp = s.maxHp;
      s.mana = 12;
      startThread(s, "World Event");
    } else advance(s, false);
    beginPrizes(s);
    return notice(s,"You defeated " + s.foe,reward);
  }
  const attack = die(heavy ? 8 : 4, enemyAttackBonus(s,heavy), 0, random);
  // Boss heavy blows land harder, so taking one while you strike is a real cost.
  const power = heavy && toughBoss(s) ? Math.ceil(attack.total * bossHeavyScale) : attack.total;
  let incoming = Math.max(
    0,
    power - guard - stats.armor - (heavy ? stats.resistance : 0),
  );
  if (braced) incoming = Math.ceil(incoming * (hasPerk(s, "Iron brace") ? 0.2 : braceKeeps));
  const taken = Math.min(s.hp,incoming);
  s.hp -= taken;
  s.lastTaken = selfCost + taken;
  s.turn++;
  s.cooldown = Math.max(0, s.cooldown - 1);
  log(s, (incoming ? s.foe + " hits you for " + incoming : s.foe + "'s blow is blocked") + " (roll: " + attack.text + ").");
  if (!s.hp) {
    countRematchFight(s);
    if (s.permadeath) {
      s.phase = "dead";
      return notice(s,"Defeated by " + s.foe,"Your permadeath journey has ended.");
    }
    s.hp = s.maxHp;
    s.mana = 12;
    s.gold = Math.floor(s.gold / 2);
    s.phase = "road";
    s.steps = Math.min(3, s.steps);
    if (s.foe === finalBoss && s.campaignWon) s.rematchWait = 3;
    return notice(s,"Revived by the lantern keeper",s.foe + " defeated you. Your health is restored at the cost of half your gold.");
  }
}
export function train(s: State, id: string) {
  if (!s.skill || !["power", "luck", "wards"].includes(id))
    throw Error("A skill point is required.");
  s.skill--;
  s[id as "power" | "luck" | "wards"]++;
  log(s, "Trained " + id + ".");
}
