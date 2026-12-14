import { weaknessEffect, weaknessWheel } from "./weakness.ts";
import { rankNames, rankedOdds, displayRank, rankColor, rankInk } from "./ranks.ts";
import { powerList, powerByName, weapons, weaponByName } from "./armory.ts";
import { colors, type Outcome } from "./content.ts";
type Stat =
  | "strength"
  | "intelligence"
  | "speed"
  | "durability"
  | "combat mastery"
  | "fate";
export const races: Record<string, Partial<Record<Stat, number>>> = {
  Human: { intelligence: 1 },
  Elf: { speed: 2, intelligence: 1 },
  Dwarf: { durability: 3 },
  Dragon: { strength: 3, speed: 1 },
  Goblin: { speed: 3 },
  Orc: { strength: 3 },
  Halfling: { fate: 1, speed: 1 },
  Gnome: { intelligence: 3 },
  Troll: { durability: 2, strength: 2 },
  Ogre: { strength: 4 },
  Fae: { fate: 1, intelligence: 1 },
  Tiefling: { intelligence: 2, "combat mastery": 1 },
  Centaur: { speed: 2, strength: 1 },
  Minotaur: { strength: 2, "combat mastery": 1 },
  Merfolk: { speed: 1, durability: 2 },
  Harpy: { speed: 2, "combat mastery": 1 },
  Kobold: { intelligence: 1, speed: 1 },
  Golem: { durability: 4 },
  Wraith: { speed: 1, intelligence: 2 },
  Dryad: { durability: 1, fate: 1 },
  Giant: { strength: 2, durability: 2 },
  Naga: { "combat mastery": 2, intelligence: 1 },
  Sylph: { speed: 4 },
  Phoenix: { fate: 1, strength: 1 },
};
// Unlocked by prestige: only heroes on a prestige journey can roll these. Celestials cannot evolve.
export const prestigeRaces: Record<string, Partial<Record<Stat, number>>> = {
  Celestial: { fate: 1, intelligence: 1, speed: 1 },
};
const raceBonus = (race: string) => races[race] ?? prestigeRaces[race];
export const gifts = powerList.map((p) => p.name);
export function racialBonus(race: string) {
  return Object.entries(raceBonus(race) || {})
    .map(([k, v]) => "+" + v + " " + k)
    .join(", ");
}
export const fates = [
  { name: "Ordinary fate", weight: 50, modifier: 0, detail: "Neutral odds." },
  {
    name: "Star-crossed",
    weight: 20,
    modifier: 0.5,
    detail: "A little advantage on favorable outcomes.",
  },
  {
    name: "Cursed fate",
    weight: 15,
    modifier: -0.5,
    detail: "A little disadvantage on favorable outcomes.",
  },
  {
    name: "Short-lived",
    weight: 8,
    modifier: -1.5,
    detail: "A larger disadvantage on favorable outcomes.",
  },
  {
    name: "Lucky star",
    weight: 5,
    modifier: 1.5,
    detail: "A large advantage on favorable outcomes.",
  },
  {
    name: "Chosen one",
    weight: 2,
    modifier: 2.5,
    detail: "The greatest advantage on favorable outcomes.",
  },
];
export const oldFates: Record<string, string> = {
  Cursed: "Short-lived",
  "Ill-starred": "Cursed fate",
  Balanced: "Ordinary fate",
  Favored: "Star-crossed",
  Destined: "Chosen one",
};

export function steps(rolls: string[]) {
  const labels = ["Race", "Fate", "Power count"];
  for (let i = 1; i <= Number(rolls[2] || 0) && i <= 4; i++)
    labels.push(
      "Power " + i,
      "Power " + i + " strength",
      "Power " + i + " control",
    );
  labels.push(
    "Weakness",
    "Strength",
    "Intelligence",
    "Speed",
    "Durability",
    "Combat mastery",
    "Weapon",
  );
  const armed = rolls[labels.length - 1];
  if (armed === "Yes") labels.push("Weapon type","Weapon mastery");
  if (armed === "No") labels.push("Fist mastery");
  return labels;
}
export function record(rolls: string[]) {
  const labels = steps(rolls);
  return Object.fromEntries(rolls.map((v, i) => [labels[i], v])) as Record<
    string,
    string
  >;
}
export function stageTitle(stage: string, rolls: string[]) {
  if (stage === "Weapon mastery" && steps(rolls)[rolls.length] === stage)
    return record(rolls)["Weapon type"] + " mastery";
  const match = /^Power (\d+) (strength|control)$/.exec(stage);
  const selected = match && rolls[3 + (Number(match[1]) - 1) * 3];
  return selected ? selected + " " + match![2] : stage;
}
export function characterRolls(rolls: string[]) {
  return Object.entries(record(rolls)).map(([stage, value]) => [
    stageTitle(stage, rolls),
    displayRank(stage, value),
  ]);
}
export function destiny(rolls: string[]) {
  if (!rolls[1]) return 0;
  return (
    (fates.find((f) => f.name === (oldFates[rolls[1]] || rolls[1]))?.modifier ||
      0) + (raceBonus(rolls[0])?.fate || 0)
  );
}
export function favor(fate: number, quality: number) {
  return Math.exp(0.35 * fate * quality);
}
export function originWheel(rolls: string[], prestige = 0): Outcome[] {
  const label = steps(rolls)[rolls.length];
  return originChoices(label, rolls, prestige);
}
export function originChoices(label: string, rolls: string[] = [], prestige = 0): Outcome[] {
  const ranks = rankNames(label);
  if (ranks) {
    const exponent = 1.3 - destiny(rolls) * 0.13;
    const weights = rankedOdds(ranks.map((_, i) => (14 - i) ** exponent));
    return ranks.map((title, i) => ({
      name: String(i + 1),
      label: title,
      detail: stageTitle(label, rolls) + " · " + (i + 1) + "/15",
      weight: weights[i],
      icon: "spark",
      color: rankColor(i, ranks.length),
      ink: rankInk(rankColor(i, ranks.length)),
      rarity: "Common",
    }));
  }
  if (label === "Power count") {
    const weights = rankedOdds(
      [49, 25, 12, 4, Math.max(0, destiny(rolls)) * 0.4].map(
        (n, i) => n * Math.exp(0.08 * destiny(rolls) * i),
      ),
    );
    return weights.map((weight, i) => ({
      name: String(i),
      label: i === 0 ? "No powers" : i === 1 ? "1 power" : i + " powers",
      detail: i + " starting powers",
      weight,
      icon: "spark",
      color: colors[i],
      rarity: "Common",
    }));
  }
  let names: string[] = [],
    details: string[] = [],
    weighted = true;
  if (label === "Race") {
    names = [...Object.keys(races), ...(prestige ? Object.keys(prestigeRaces) : [])];
    details = names.map((n) => racialBonus(n) + (prestigeRaces[n] ? ". Unlocked by prestige; cannot evolve" : ""));
    weighted = false;
  } else if (label === "Fate") {
    return fates.map((f, i) => ({
      name: f.name,
      weight: f.weight,
      icon: "star",
      color: colors[i],
      rarity: "Common",
      detail: f.detail,
    }));
  } else if (/^Power \d$/.test(label)) {
    names = gifts.filter((n) => !rolls.includes(n));
    details = names.map((n) => powerByName.get(n)!.detail);
    weighted = false;
  } else if (label === "Weakness") {
    return weaknessWheel();
  } else if (label === "Weapon") names = ["No", "Yes"];
  else if (label === "Weapon type") {
    names = weapons.map((w) => w.name);
    details = names.map((n) => {
      const w = weaponByName.get(n)!;
      return "+" + w.bonus + " " + w.stat;
    });
    weighted = false;
  }
  // Weapon outcomes keep their saved names but read as outcomes on the wheel.
  const labels = label === "Weapon" ? ["Unarmed", "Armed"] : [];
  return names.map((name, i) => ({
    name,
    ...(labels[i] && { label: labels[i] }),
    weight: weighted
      ? favor(
          destiny(rolls),
          (2 * i) / (names.length - 1) - 1,
        )
      : 1,
    icon: "spark",
    color: colors[i % colors.length],
    rarity: "Common",
    detail: details[i] || label + " · " + name,
  }));
}
export function powers(rolls: string[]) {
  const r = record(rolls);
  return Array.from({ length: Number(rolls[2] || 0) }, (_, i) => ({
    name: r["Power " + (i + 1)],
    strength: Number(r["Power " + (i + 1) + " strength"] || 0),
    control: Number(r["Power " + (i + 1) + " control"] || 0),
  })).filter((p) => p.name);
}
// Each prestige journey adds 1 to these starting attribute ranks, up to rank 15.
export const prestigeStages = ["Strength", "Intelligence", "Speed", "Durability", "Combat mastery"];
export function rankAdjustment(r: Record<string,string>, stage: string, base: number, weaknessCleared = false, prestige = 0) {
  const changes: { source: string; amount: number; value: number }[] = [];
  let value = base;
  const lift = prestigeStages.includes(stage) ? Math.max(0, Math.min(15, base + prestige) - base) : 0;
  if (lift) {
    value += lift;
    changes.push({source:"Prestige", amount:lift, value});
  }
  const bonus = raceBonus(r.Race)?.[stage.toLowerCase() as Stat] || 0;
  if (bonus && stage !== "Fate") {
    value += bonus;
    changes.push({source:r.Race, amount:bonus, value});
  }
  if (!weaknessCleared && weaknessEffect(r.Weakness) === stage) {
    value = Math.max(0, value - 2);
    changes.push({source:r.Weakness, amount:-2, value});
  }
  return {base, changes, value};
}
// Heroes whose five rolled attribute ranks add up to 20 or less (about 1 in 6) get starting help.
export function underdog(rolls: string[]) {
  const r = record(rolls);
  return prestigeStages.reduce((n, k) => n + Number(r[k] || 0), 0) <= 20;
}
export function rolledStats(rolls: string[], weaknessCleared = false, prestige = 0) {
  const r = record(rolls);
  const score = (stage: string) => rankAdjustment(r, stage, Number(r[stage] || 0),weaknessCleared,prestige).value;
  return {
    strength: score("Strength"), intelligence: score("Intelligence"),
    speed: score("Speed"), durability: score("Durability"),
    mastery: score("Combat mastery"), fist: Number(r["Fist mastery"] || 0),
  };
}
export function validOrigin(rolls: string[], complete: boolean, prestige = 0) {
  const prefix: string[] = [];
  for (const value of rolls) {
    if (
      prefix.length >= steps(prefix).length ||
      !originWheel(prefix, prestige).some((o) => o.name === value)
    )
      return false;
    prefix.push(value);
  }
  const next = steps(rolls)[rolls.length];
  // Completed armed characters from earlier releases keep their existing equipped mastery.
  if (complete && next === "Weapon mastery") return true;
  return (!next) === complete;
}
