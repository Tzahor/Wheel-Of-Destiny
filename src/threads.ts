import { options, type Outcome } from "./content.ts";
import { die } from "./wheel.ts";
import type { State } from "./engine.ts";
type Thread =
  | "Quest"
  | "Dungeon"
  | "Blessing"
  | "Curse"
  | "Magic"
  | "World Event"
  | "Evolution";
const threads: Record<Thread, [string, string, string][]> = {
  Quest: [
    ["Pilgrim escort", "camp", "Aid one pilgrim for a purse of gold."],
    ["Hound bounty", "swords", "Win a fight for the roadwardens."],
    ["Relic survey", "chest", "Recover a relic for the archivist."],
  ],
  Dungeon: [
    ["Flooded gallery", "drop", "Pass a saving throw to claim a cache."],
    ["Sealed ossuary", "shield", "Challenge the hidden Keeper of Teeth."],
    ["Crystal stair", "spark", "Descend to a forgotten spell altar."],
  ],
  Blessing: [
    ["Lantern grace", "star", "Gain one permanent ward."],
    ["Bright fortunes", "coin", "Gain two luck."],
    ["Verdant pulse", "leaf", "Increase maximum health by six."],
  ],
  Curse: [
    ["Hollow echo", "drop", "Lose four mana and gain a moon shard."],
    ["Heavy purse", "coin", "Lose up to eight gold and gain two shards."],
    ["Blood price", "heart", "Lose up to five health and find three shards."],
  ],
  Magic: [
    ["Ember lance", "spark", "Burn foes for three turns."],
    ["Spirit wolf", "leaf", "Summon a companion for three turns."],
    ["Frost bind", "drop", "Shield yourself while striking."],
  ],
  "World Event": [
    ["Falling stars", "star", "Omens grow more frequent this chapter."],
    ["Long winter", "drop", "Sanctuaries grow scarce this chapter."],
    ["Golden caravan", "coin", "Merchant prices fall this chapter."],
  ],
  Evolution: [
    ["Oathkeeper", "shield", "Gain two wards and the Oathkeeper title."],
    ["Starweaver", "star", "Gain three luck and the Starweaver title."],
    ["Thornblade", "swords", "Gain two power and the Thornblade title."],
  ],
};
export const threadNames = Object.keys(threads);
export function threadWheel(name: string): Outcome[] {
  const data = threads[name as Thread];
  if (!data) throw Error("Unknown wheel.");
  return options(
    data.map((x) => x[0]),
    "star",
  ).map((o, i) => ({ ...o, icon: data[i][1], detail: data[i][2] }));
}
export function startThread(s: State, name: Thread) {
  s.phase = "thread";
  s.event = name;
}
export function finishThread(
  s: State,
  name: string,
  random = Math.random,
): "advance" | "stay" {
  const index = threadWheel(s.event).findIndex((x) => x.name === name);
  s.phase = "road";
  switch (s.event) {
    case "Quest":
      s.quest = name;
      break;
    case "Dungeon":
      if (index === 0) {
        const check = die(20, s.wards + s.level, 0, random);
        s.log.unshift("Flood save " + check.text);
        if (check.total < 10) s.hp = Math.max(1, s.hp - 4);
        s.phase = "loot";
      } else if (index === 1) {
        s.phase = "fight";
        s.foe = "Keeper of Teeth";
        s.enemyMax = s.enemyHp = 24 + s.region * 4;
        s.turn = s.burn = s.summon = s.cooldown = 0;
        if (!s.visited.includes(s.foe)) s.visited.push(s.foe);
      } else startThread(s, "Magic");
      return "stay";
    case "Blessing":
      if (index === 0) s.wards++;
      if (index === 1) s.luck += 2;
      if (index === 2) {
        s.maxHp += 6;
        s.hp += 6;
      }
      break;
    case "Curse":
      s.shards += index + 1;
      if (index === 0) s.mana = Math.max(0, s.mana - 4);
      if (index === 1) s.gold = Math.max(0, s.gold - 8);
      if (index === 2) s.hp = Math.max(1, s.hp - 5);
      s.curse = 3;
      break;
    case "Magic":
      s.traits[9] = name;
      break;
    case "World Event":
      s.weather = name;
      startThread(s, "Evolution");
      return "stay";
    case "Evolution":
      s.title = name;
      if (index === 0) s.wards += 2;
      if (index === 1) s.luck += 3;
      if (index === 2) s.power += 2;
      return "stay";
  }
  return "advance";
}
export function questCheck(s: State, objective: string) {
  if (s.quest !== objective) return;
  s.gold += 16;
  s.shards += 2;
  s.quest = "";
  s.questsDone++;
  s.log.unshift(
    "Contract fulfilled: " +
      objective +
      ". Earned 16 gold and two moon shards.",
  );
}
