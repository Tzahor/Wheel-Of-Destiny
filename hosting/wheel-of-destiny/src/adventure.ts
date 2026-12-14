import { storeArmoryWeapon } from "./inventory.ts";
import type { State } from "./engine.ts";
import { options, type Outcome } from "./content.ts";
import { weaknessEffect } from "./weakness.ts";
import { originChoices, rankAdjustment, record, rolledStats, stageTitle, steps } from "./origin.ts";
import { rankNames } from "./ranks.ts";

export const core = ["Strength", "Intelligence", "Speed", "Durability", "Combat mastery"];
export const activities = ["Training", "Practice", "Prize", "Armory", "Weapon mastery"] as const;
type Reward = "Raid an armory" | "Recruit a friend" | "Claim a purse" | "Restock potions";
const rewards: Record<Reward, string> = {
  "Raid an armory": "Roll a weapon and its mastery. A higher Attack equips it automatically.",
  "Recruit a friend": "A companion joins you. For three eligible spins, your friend favors treasure, training and sanctuary on the road, rarer relics in treasure, and higher practice or weapon mastery ranks.",
  "Claim a purse": "Collect 20 gold.",
  "Restock potions": "Gain two healing potions.",
};
export const prizeTables = {
  Battle: [35, 15, 30, 20], Guardian: [55, 20, 15, 10],
  "Pilgrim escort": [10, 50, 25, 15], "Hound bounty": [45, 10, 35, 10],
  "Relic survey": [35, 25, 30, 10],
} as const;
export type Prize = keyof typeof prizeTables;
export function prizeWheel(source: Prize) {
  return options(Object.keys(rewards), "chest").map((o,i) => ({
    ...o, weight:prizeTables[source][i], detail:rewards[o.name as Reward],
    ...(o.name === "Recruit a friend" && { label: "A companion joins" }),
  }));
}
export function trainable(s: State) {
  const stages = s.origin ? steps(s.rolls).filter(k => k !== "Weapon mastery" && rankNames(k)) : [...core];
  if (s.traits[7] && s.traits[7] !== "Unarmed") stages.push("Weapon mastery");
  return stages;
}
export function rankOf(s: State, stage: string) {
  if (stage === "Weapon mastery") return Math.max(1, s.weaponMastery);
  if (s.origin) return Number(s.rolls[steps(s.rolls).indexOf(stage)]);
  return Number(s.legacyRanks[core.indexOf(stage)] || 1);
}
export function activityTitle(s: State) {
  switch (s.activity) {
    case "Training": return "Training Wheel";
    case "Practice": return stageTitle(s.training, s.rolls) + " Training Wheel";
    case "Prize": return s.prizes[0] + " Prize Wheel";
    case "Armory": return "Armory Weapon Wheel";
    default: return (s.pendingWeapon || s.traits[7]) + " Mastery Wheel";
  }
}
export function activityWheel(s: State): Outcome[] {
  switch (s.activity) {
    // Skip attributes already at rank 15, unless every one is.
    case "Training": return options(trainable(s).filter(k => rankOf(s,k) < 15).length ? trainable(s).filter(k => rankOf(s,k) < 15) : trainable(s), "spark").map(o => ({
      ...o, weight:1, label:stageTitle(o.name, s.rolls),
      detail:"Current rank " + (s.origin ? rankAdjustment(record(s.rolls), o.name, rankOf(s,o.name), s.weaknessCleared, s.prestige).value : rankOf(s,o.name)) + " / 15",
    }));
    case "Practice": return originChoices(s.training,s.rolls).filter(o => Number(o.name) >= rankOf(s,s.training));
    case "Prize": return prizeWheel(s.prizes[0]);
    case "Armory": return originChoices("Weapon type", s.rolls);
    default: return originChoices("Weapon mastery", s.rolls);
  }
}
export function beginPrizes(s: State) {
  if (!s.prizes.length) return;
  s.resume = s.phase;
  s.phase = "activity";
  s.activity = "Prize";
}
function finishPrize(s: State) {
  s.prizes.shift();
  if (s.prizes.length) s.activity = "Prize";
  else {
    s.phase = s.resume;
    s.resume = "road";
    s.activity = "";
  }
}
export function resolveActivity(s: State, name: string) {
  switch (s.activity) {
    case "Training":
      s.training = name;
      s.activity = "Practice";
      return;
    case "Practice": {
      const previous = rankOf(s,s.training);
      const priorDurability = s.origin && s.training === "Durability" ? rolledStats(s.rolls,s.weaknessCleared,s.prestige).durability : previous;
      if (s.origin && weaknessEffect(record(s.rolls).Weakness) === s.training) s.weaknessCleared = true;
      if (s.training === "Weapon mastery") s.weaponMastery = Number(name);
      else if (s.origin) s.rolls[steps(s.rolls).indexOf(s.training)] = name;
      else s.legacyRanks[core.indexOf(s.training)] = name;
      if (s.training === "Durability") {
        const current = s.origin ? rolledStats(s.rolls,s.weaknessCleared,s.prestige).durability : Number(name);
        const gain = 2 * (current - priorDurability);
        s.maxHp += gain; s.hp += gain;
      }
      s.training = ""; s.activity = ""; s.phase = "road";
      return;
    }
    case "Prize":
      if (name === "Raid an armory") { s.activity = "Armory"; return; }
      if (name === "Recruit a friend") s.friendRolls = 3;
      if (name === "Claim a purse") s.gold += 20;
      if (name === "Restock potions") s.potions += 2;
      break;
    case "Armory":
      s.pendingWeapon = name; s.activity = "Weapon mastery";
      return;
    case "Weapon mastery":
      storeArmoryWeapon(s,s.pendingWeapon || s.traits[7],Number(name));
      s.pendingWeapon = "";
      break;
  }
  finishPrize(s);
}
export function companionApplies(s: State) {
  return s.friendRolls > 0 && (s.phase === "road" || s.phase === "loot" ||
    (s.phase === "activity" && (s.activity === "Practice" || s.activity === "Weapon mastery")));
}
