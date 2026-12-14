import { scaledEnemyHealth } from "./difficulty.ts";
import { applyEvolution } from "./evolution.ts";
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
const introductions: Record<Thread,string> = {
  Quest: "Spin to take a contract. Complete its objective to earn gold, moon shards and a quest prize.",
  Dungeon: "Explore a chamber. Its wheel can lead to a treasure cache, a guardian fight or a spell altar.",
  Blessing: "Spin for a permanent increase to wards, luck or maximum health.",
  Curse: "Trade mana, gold or health for moon shards. The curse also makes battles more likely.",
  Magic: "Learn a combat skill from the altar. It becomes your active learned skill.",
  "World Event": "Spin to set the current world condition, then continue your adventure.",
  Evolution: "Discover your race’s final form. Each form grants a permanent bonus to Power, wards, Luck or health, and rarer forms grant more. Each character evolves once, and the form becomes your title.",
};
export function threadIntro(name: string) { return introductions[name as Thread]; }
const threads: Record<Exclude<Thread,"Evolution">, [string, string, string][]> = {
  Quest: [
    ["Pilgrim escort", "camp", "Guide a pilgrim during an Encounter to earn 16 gold, 2 moon shards and an escort prize roll."],
    ["Hound bounty", "swords", "Win a fight to earn 16 gold, 2 moon shards and a bounty prize roll."],
    ["Relic survey", "chest", "Claim treasure to earn 16 gold, 2 moon shards and a survey prize roll."],
  ],
  Dungeon: [
    ["Flooded gallery", "drop", "Reach the treasure cache. A D20 saving throw of 10 or higher avoids up to 4 damage."],
    ["Sealed ossuary", "shield", "Fight the Keeper of Teeth. Defeating this dungeon guardian counts toward unlocking the Final Boss."],
    ["Crystal stair", "spark", "Visit the spell altar and spin the Magic Wheel to learn a combat skill."],
  ],
  Blessing: [
    ["Lantern grace", "star", "Gain 1 permanent ward, adding 1 armor and improving your flooded-gallery saving throw by 1."],
    ["Bright fortunes", "coin", "Gain 2 permanent luck, improving vault checks and treasure odds."],
    ["Verdant pulse", "leaf", "Gain 6 maximum health and restore 6 health."],
  ],
  Curse: [
    ["Hollow echo", "drop", "Lose up to four mana and gain a moon shard."],
    ["Heavy purse", "coin", "Lose up to eight gold and gain two shards."],
    ["Blood price", "heart", "Lose up to five health and find three shards."],
  ],
  Magic: [
    ["Ember lance", "spark", "Burn foes for three turns."],
    ["Spirit wolf", "leaf", "Summon a companion for three turns."],
    ["Frost bind", "drop", "Shield yourself while striking."],
  ],
  "World Event": [
    ["Falling stars", "star", "Omens become more likely on the road wheel while Falling stars is active."],
    ["Long winter", "drop", "Sanctuaries become less likely on the road wheel while Long winter is active."],
    ["Golden caravan", "coin", "Encounter potions cost 3 gold instead of 6 while Golden caravan is active."],
  ],
};
export const threadNames = Object.keys(threads);
export function threadWheel(name: string): Outcome[] {
  const data = threads[name as keyof typeof threads];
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
  if (s.event === "Evolution") {
    applyEvolution(s,name);
    s.event = "";
    s.phase = "road";
    return "stay";
  }
  const index = threadWheel(s.event).findIndex((x) => x.name === name);
  s.phase = "road";
  switch (s.event) {
    case "Quest":
      s.quest = name;
      break;
    case "Dungeon":
      if (index === 0) {
        const check = die(20, s.wards + s.level, 0, random);
        const damage = check.total < 10 ? Math.min(4,s.hp - 1) : 0;
        s.log.unshift((damage ? "The flood costs you " + damage + " health on the way to the cache" : "You wade through the flood to the cache unharmed") + " (roll: " + check.text + ", needed 10).");
        if (check.total < 10) s.hp = Math.max(1, s.hp - 4);
        s.phase = "loot";
      } else if (index === 1) {
        s.hasExchange = false;
        s.phase = "fight";
        s.foe = "Keeper of Teeth";
        s.enemyMax = s.enemyHp = scaledEnemyHealth(s,24 + s.region * 4);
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
      return "stay";
  }
  return "advance";
}
export function questCheck(s: State, objective: "Pilgrim escort" | "Hound bounty" | "Relic survey") {
  if (s.quest !== objective) return;
  s.gold += 16;
  s.shards += 2;
  s.quest = "";
  s.questsDone++;
  s.prizes.push(objective);
  s.log.unshift(
    "Contract fulfilled: " +
      objective +
      ". Earned 16 gold and two moon shards.",
  );
}
