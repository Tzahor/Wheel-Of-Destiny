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
} from "./origin.ts";
import { receive, affix } from "./inventory.ts";
import {
  threadWheel,
  startThread,
  finishThread,
  questCheck,
} from "./threads.ts";
import { attributes } from "./attributes.ts";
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
}
export function fresh(name = "Alden", creation = true, prestige = 0): State {
  return {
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
    spins: 0,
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
    visited: [],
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
export function wheel(s: State): Outcome[] {
  if (s.phase === "thread") return threadWheel(s.event);
  if (s.phase === "creation") {
    if (s.origin) return originWheel(s.rolls);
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
  if (s.phase === "enemy")
    return options(
      s.steps >= 4
        ? [region(s).boss]
        : [region(s).enemy, "Ash Marauder", "Wandering Wraith"],
      "swords",
    );
  if (s.phase === "loot") {
    const weights = [50, 25, 15, 7, 2.5, 0.45, 0.05];
    const list = relics
      .map((n, i) => ({
        ...options([n], "chest")[0],
        color: paths[i % 6].color,
        rarity: tiers[i],
        weight:
          weights[i] *
          favor(destiny(s.rolls), i / 3 - 1) *
          (1 + (i * (attributes(s).luck + s.level + gear(s))) / 25),
      }))
      .filter((x) => !s.bag.includes(x.name));
    return list.length ? withMinimumOdds(list) : options(["Royal purse"], "chest");
  }
  const road = withMinimumOdds(paths.map((p, i) => ({
    ...p,
    weight:
      favor(destiny(s.rolls), i === 3 ? -1 : [1, 2, 4].includes(i) ? 1 : 0) *
      (p.weight +
        ([1, 2, 5].includes(i)
          ? s.spins
            ? attributes(s).luck + gear(s)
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
        (i === 3 ? s.curse : 0)),
  })),s.bossesDefeated>=5?2.5:2);
  if (s.bossesDefeated >= 5)
    road.push({
      name: "Final Boss",
      icon: "swords",
      color: "#96482e",
      rarity: "Legendary",
      detail: "Face the Sovereign of Ash to win the campaign.",
      weight: road.reduce((sum, p) => sum + p.weight, 0) / 4,
    });
  return road;
}
function advance(s: State) {
  s.steps++;
  s.curse = Math.max(0, s.curse - 1);
  s.stamina = Math.min(10, s.stamina + 4);
  s.event = "";
  s.mana = Math.min(12, s.mana + 2);
  xp(s, 5);
  s.phase = s.steps >= 4 && s.bossesDefeated < 5 ? "enemy" : "road";
}
export function resolve(s: State, name: string, random = Math.random) {
  if (
    !["creation", "road", "enemy", "loot", "thread"].includes(s.phase) ||
    !wheel(s).some((x) => x.name === name)
  )
    throw Error("Outcome unavailable");
  s.spins++;
  s.last =
    (s.phase === "creation" && s.origin
      ? originWheel(s.rolls).find((o) => o.name === name)?.label
      : undefined) || name;
  log(s, "The wheel reveals " + s.last + ".");
  if (s.phase === "thread") {
    if (finishThread(s, name, random) === "advance") advance(s);
    return;
  }
  if (s.phase === "creation") {
    if (s.origin) {
      s.rolls.push(name);
      if (s.rolls.length === 1) log(s, name + " � " + racialBonus(name));
      if (s.rolls.length === steps(s.rolls).length) {
        const r = record(s.rolls);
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
        s.maxHp += 2 * rolledStats(s.rolls).durability;
        s.hp = s.maxHp;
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
    else {
      receive(s, name, random);
      s.shards++;
    }
    advance(s);
    return;
  }
  if (s.phase === "enemy" || name === "Final Boss") {
    s.phase = "fight";
    s.foe = name === "Final Boss" ? finalBoss : name;
    s.enemyMax = s.enemyHp =
      (s.foe === finalBoss ? 65 : isBoss(s.foe) ? 20 : 10) +
      s.region * 5 +
      s.prestige * 3;
    s.turn = s.cooldown = s.burn = s.summon = 0;
    if (!s.visited.includes(s.foe)) s.visited.push(s.foe);
    return;
  }
  s.event = name;
  if (name === "Battle") s.phase = "enemy";
  else if (name === "Treasure") s.phase = "loot";
  else s.phase = "choice";
}
export function choices(s: State): [string, string][] {
  switch (s.event) {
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
        ["map", "Chart the ruins · 8 XP"],
        ["dungeon", "Descend · Dungeon Wheel"],
      ];
    case "Sanctuary":
      return [
        ["rest", "Rest · recover 12 health"],
        ["brew", "Gather herbs · +1 potion"],
        ["prayer", "Pray · Blessing Wheel"],
      ];
    default:
      return [
        ["bless", "Follow the star · +1 luck"],
        ["risk", "Challenge fate · D100 check"],
        ["curse", "Harvest moon shards · Curse Wheel"],
      ];
  }
}
export function choose(s: State, id: string, random = Math.random) {
  if (s.phase !== "choice" || !choices(s).some((x) => x[0] === id))
    throw Error("Choice unavailable");
  let msg = "";
  switch (id) {
    case "contract":
      startThread(s, "Quest");
      return;
    case "dungeon":
      startThread(s, "Dungeon");
      return;
    case "prayer":
      startThread(s, "Blessing");
      return;
    case "curse":
      startThread(s, "Curse");
      return;
    case "trade":
      if (s.gold < (s.weather === "Golden caravan" ? 3 : 6))
        throw Error("You need 6 gold.");
      s.gold -= s.weather === "Golden caravan" ? 3 : 6;
      s.potions++;
      break;
    case "aid":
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
      msg = r.text;
      if (r.total >= 10) {
        s.phase = "loot";
        log(s, msg + " · The vault opens.");
        return;
      }
      s.hp = Math.max(1, s.hp - 3);
      break;
    }
    case "map":
      xp(s, 8);
      break;
    case "rest":
      s.hp = Math.min(s.maxHp, s.hp + 12);
      s.mana = 12;
      break;
    case "brew":
      s.potions++;
      break;
    case "bless":
      s.luck++;
      break;
    case "risk": {
      const r = die(100, s.luck, 0, random);
      msg = r.text;
      if (r.total >= 45) s.gold += 18;
      else s.hp = Math.max(1, s.hp - 4);
      break;
    }
  }
  log(s, choices(s).find((x) => x[0] === id)![1] + (msg ? " · " + msg : ""));
  advance(s);
}
export function powerCost(s: State, control = 0) {
  return (
    3 +
    (s.rolls.includes("Arcane drain") ? 1 : 0) -
    (control >= 12 ? 2 : control >= 4 ? 1 : 0)
  );
}
export function fight(s: State, action: string, random = Math.random) {
  if (s.phase !== "fight") throw Error("No active battle");
  const stats = attributes(s);
  const heavy = s.turn % 3 === 2;
  let guard = 0;
  let damage = 0;
  let report = "";
  if (action === "strike" || action === "magic") {
    const magic = action === "magic";
    if (magic && s.origin && !s.traits[9]) throw Error("No power learned.");
    if (magic && s.mana < 3) throw Error("You need 3 mana.");
    if (magic) s.mana -= 3;
    const bonus = magic ? stats.magic : stats.attack;
    const hit = die(
      20,
      bonus,
      magic && s.foe.includes("Wraith") ? 1 : 0,
      random,
    );
    const dmg = die(
      magic ? 10 : 6,
      bonus + gear(s) + s.upgrades + (s.enchanted ? 3 : 0),
      0,
      random,
    );
    damage =
      hit.raw === 1
        ? 0
        : hit.total >= 8 || hit.raw === 20
          ? dmg.total *
            (hit.raw > 20 - stats.critical ? stats.criticalDamage : 1)
          : 1;
    report =
      hit.text +
      " to hit · " +
      dmg.text +
      " damage roll · " +
      damage +
      " dealt";
    if (magic && damage) s.burn = 2;
    if (affix(s) === "Bloodbound") s.hp = Math.max(1, s.hp - 2);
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
    damage = roll.total;
    report = ability + " · " + roll.text;
  } else if (action === "dodge") {
    if (s.stamina < 3) throw Error("Dodging needs 3 stamina.");
    s.stamina -= 3;
    const roll = die(20, stats.dodge, stats.speed >= 13 ? 1 : 0, random);
    guard = roll.total >= 12 ? 30 : 2;
    report =
      "Dodge check " + roll.text + (guard === 30 ? " succeeds" : " falters");
  } else if (action === "guard") {
    guard = 8;
    s.stamina = Math.min(10, s.stamina + 3);
    s.mana = Math.min(12, s.mana + 4);
    report = "Guard raised. Recovered 4 mana";
  } else if (action === "potion") {
    if (!s.potions) throw Error("No potions remain.");
    s.potions--;
    s.hp = Math.min(s.maxHp, s.hp + 14);
    report = "Potion restores up to 14 health";
  } else throw Error("Unknown action");
  if (s.burn) {
    damage += 2;
    s.burn--;
  }
  if (s.summon) {
    damage += 3;
    s.summon--;
  }
  s.enemyHp = Math.max(0, s.enemyHp - damage);
  log(s, report + ".");
  if (!s.enemyHp) {
    s.wins++;
    s.shards++;
    questCheck(s, "Hound bounty");
    s.gold += 8 + s.region * 3 + (s.route === "Bold" ? 4 : 0);
    xp(s, 14);
    if (s.foe === finalBoss) {
      s.phase = "ending";
      log(s, "The Sovereign of Ash falls. The beacon burns again.");
      return;
    }
    if (isBoss(s.foe)) {
      s.bossesDefeated++;
      if (s.bossesDefeated === 5) {
        s.phase = "road";
        s.steps = 0;
        s.hp = s.maxHp;
        s.mana = 12;
        log(
          s,
          "Five bosses defeated. Final Boss is now on the adventure wheel.",
        );
        return;
      }
    }
    if (s.foe === region(s).boss) {
      log(s, region(s).boss + " falls. The ember seal is yours.");
      s.region = Math.min(regions.length - 1, s.region + 1);
      s.steps = 0;
      s.hp = s.maxHp;
      s.mana = 12;
      startThread(s, "World Event");
    } else advance(s);
    return;
  }
  const attack = die(heavy ? 8 : 4, s.region + (heavy ? 3 : 1), 0, random);
  const incoming = Math.max(
    0,
    attack.total - guard - stats.armor - (heavy ? stats.resistance : 0),
  );
  s.hp = Math.max(0, s.hp - incoming);
  s.turn++;
  s.cooldown = Math.max(0, s.cooldown - 1);
  log(s, s.foe + " rolls " + attack.text + " · " + incoming + " damage.");
  if (!s.hp) {
    if (s.permadeath) {
      s.phase = "dead";
      return;
    }
    s.hp = s.maxHp;
    s.mana = 12;
    s.gold = Math.floor(s.gold / 2);
    s.phase = "road";
    s.steps = Math.min(3, s.steps);
    log(s, "The lantern keeper revives you for half your gold.");
  }
}
export function train(s: State, id: string) {
  if (!s.skill || !["power", "luck", "wards"].includes(id))
    throw Error("A skill point is required.");
  s.skill--;
  s[id as "power" | "luck" | "wards"]++;
  log(s, "Trained " + id + ".");
}
