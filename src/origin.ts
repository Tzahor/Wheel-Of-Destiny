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
export const gifts = [
  "Ember lance",
  "Frost bind",
  "Spirit wolf",
  "Thunderclap",
  "Life siphon",
  "Iron skin",
];
const descriptions = [
  "Burn your foe for three turns.",
  "Block eight incoming damage.",
  "Summon a wolf for three turns.",
  "Deal four extra shock damage.",
  "Recover five health.",
  "Block twelve incoming damage.",
];
export function racialBonus(race: string) {
  return Object.entries(races[race] || {})
    .map(([k, v]) => "+" + v + " " + k)
    .join(", ");
}
const fates = ["Cursed", "Ill-starred", "Balanced", "Favored", "Destined"];
const ratings = ["1", "2", "3", "4", "5"];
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
  if (rolls[labels.length - 1])
    labels.push(
      rolls[labels.length - 1] === "Yes" ? "Weapon type" : "Fist mastery",
    );
  return labels;
}
export function record(rolls: string[]) {
  const labels = steps(rolls);
  return Object.fromEntries(rolls.map((v, i) => [labels[i], v])) as Record<
    string,
    string
  >;
}
export function destiny(rolls: string[]) {
  if (!rolls[1]) return 0;
  return fates.indexOf(rolls[1]) - 2 + (races[rolls[0]]?.fate || 0);
}
export function favor(fate: number, quality: number) {
  return Math.exp(0.35 * fate * quality);
}
export function originWheel(rolls: string[]): Outcome[] {
  const label = steps(rolls)[rolls.length];
  let names = ratings,
    details: string[] = [],
    weighted = true;
  if (label === "Race") {
    names = Object.keys(races);
    details = names.map(racialBonus);
    weighted = false;
  } else if (label === "Fate") {
    names = fates;
    details = names.map(
      (_, i) =>
        ["Much lower", "Lower", "Standard", "Higher", "Much higher"][i] +
        " odds of favorable rolls.",
    );
    weighted = false;
  } else if (label === "Power count") names = ["0", "1", "2", "3", "4"];
  else if (/^Power \d$/.test(label)) {
    names = gifts.filter((n) => !rolls.includes(n));
    details = names.map((n) => descriptions[gifts.indexOf(n)]);
    weighted = false;
  } else if (label === "Weakness") {
    names = ["Frail", "Clumsy", "Arcane drain", "None"];
    details = [
      "Two fewer durability.",
      "Two fewer speed.",
      "Special powers cost one extra mana.",
      "No penalty.",
    ];
  } else if (label === "Weapon") names = ["No", "Yes"];
  else if (label === "Weapon type") {
    names = ["Iron glaive", "Ash bow", "Star wand", "Moonblade"];
    weighted = false;
  }
  return names.map((name, i) => ({
    name,
    weight: weighted
      ? favor(
          destiny(rolls),
          label === "Weakness"
            ? name === "None"
              ? 1
              : -1
            : (2 * i) / (names.length - 1) - 1,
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
export function rolledStats(rolls: string[]) {
  const r = record(rolls),
    bonus = races[rolls[0]] || {};
  const score = (label: string, key: Stat) =>
    Number(r[label] || 0) + (bonus[key] || 0);
  return {
    strength: score("Strength", "strength"),
    intelligence: score("Intelligence", "intelligence"),
    speed: Math.max(
      0,
      score("Speed", "speed") - (r.Weakness === "Clumsy" ? 2 : 0),
    ),
    durability: Math.max(
      0,
      score("Durability", "durability") - (r.Weakness === "Frail" ? 2 : 0),
    ),
    mastery: score("Combat mastery", "combat mastery"),
    fist: Number(r["Fist mastery"] || 0),
  };
}
export function validOrigin(rolls: string[], complete: boolean) {
  const prefix: string[] = [];
  for (const value of rolls) {
    if (
      prefix.length >= steps(prefix).length ||
      !originWheel(prefix).some((o) => o.name === value)
    )
      return false;
    prefix.push(value);
  }
  return (rolls.length === steps(rolls).length) === complete;
}
