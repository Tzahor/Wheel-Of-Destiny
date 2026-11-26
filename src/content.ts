export type Rarity =
  "Common" | "Uncommon" | "Rare" | "Epic" | "Legendary" | "Mythic" | "Divine";
export interface Outcome {
  name: string;
  label?: string;
  weight: number;
  icon: string;
  color: string;
  rarity: Rarity;
  detail: string;
}
export const colors = [
  "#455f52",
  "#585074",
  "#85663b",
  "#843f3c",
  "#3b6470",
  "#5f4a67",
];
export const paths: Outcome[] = [
  {
    name: "Encounter",
    weight: 25,
    icon: "camp",
    color: colors[0],
    rarity: "Common",
    detail: "Meet a traveler on the old road.",
  },
  {
    name: "Discovery",
    weight: 20,
    icon: "compass",
    color: colors[1],
    rarity: "Uncommon",
    detail: "Search a forgotten landmark.",
  },
  {
    name: "Treasure",
    weight: 15,
    icon: "chest",
    color: colors[2],
    rarity: "Rare",
    detail: "Unseal a relic from the March.",
  },
  {
    name: "Battle",
    weight: 20,
    icon: "swords",
    color: colors[3],
    rarity: "Common",
    detail: "Face a foe and earn experience.",
  },
  {
    name: "Sanctuary",
    weight: 12,
    icon: "leaf",
    color: colors[4],
    rarity: "Uncommon",
    detail: "Recover health or gather supplies.",
  },
  {
    name: "Omen",
    weight: 8,
    icon: "star",
    color: colors[5],
    rarity: "Epic",
    detail: "Accept a blessing or defy the stars.",
  },
];
export const regions = [
  {
    name: "The Ashen March",
    short: "Ashen March",
    roman: "I",
    landmark: "Cinderwatch Keep",
    enemy: "Briar Hound",
    boss: "The Hollow Warden",
    story: "Beyond the treeline, a silent keep guards the first ember seal.",
    clue: "The bell at Cinderwatch rings beneath the earth.",
  },
  {
    name: "The Glasswild",
    short: "Glasswild",
    roman: "II",
    landmark: "The Mirror Spire",
    enemy: "Glass Revenant",
    boss: "The Shard Matron",
    story:
      "Silver branches whisper your name along the road to the Mirror Spire.",
    clue: "Reflections walk alone under the Mirror Spire.",
  },
  {
    name: "The Dusk Crown",
    short: "Dusk Crown",
    roman: "III",
    landmark: "The Last Beacon",
    enemy: "Crown Sentinel",
    boss: "The Unlit King",
    story:
      "Bring the last ember to the beacon before the kingdom falls silent.",
    clue: "An empty throne waits beneath the Last Beacon.",
  },
  {
    name: "The Salt Reliquary",
    short: "Salt Reliquary",
    roman: "IV",
    landmark: "The Drowned Altar",
    enemy: "Brinecaller",
    boss: "The Salt Oracle",
    story: "The tide recedes to reveal a staircase paved with drowned stars.",
    clue: "A voice still speaks through the salt-encrusted altar.",
  },
  {
    name: "The Starless Reach",
    short: "Starless Reach",
    roman: "V",
    landmark: "The Hollow Gate",
    enemy: "Night Shepherd",
    boss: "The Gate Eater",
    story: "The fifth seal lies at the threshold of an unlit sky.",
    clue: "Five fallen bosses draw the Sovereign of Ash onto the road.",
  },
];
export const stages = [
  ["Race", "Human", "Elf", "Dwarf", "Tiefling", "Dragonkin"],
  ["Subrace", "Highland", "Lowland", "Starborn"],
  ["Class", "Vanguard", "Ranger", "Spellblade", "Warlock"],
  ["Background", "Archivist", "Scout", "Smith"],
  ["Origin", "Cinder Coast", "Lost Court", "Thorn Vale"],
  ["Alignment", "Merciful", "Resolute", "Defiant"],
  ["Attributes", "Might", "Insight", "Fortune"],
  ["Weapon", "Iron glaive", "Ash bow", "Star wand"],
  ["Armor", "Wayfarer cloak", "Iron mail", "Runic robes"],
  ["Ability", "Ember lance", "Spirit wolf", "Frost bind"],
  ["Talent", "Keen eye", "Deep reserves", "Quick feet"],
  ["Trait", "Lucky", "Steadfast", "Arcane"],
  ["Starting location", "Watchtower", "Pilgrim gate", "River ford"],
];
export const tiers: Rarity[] = [
  "Common",
  "Uncommon",
  "Rare",
  "Epic",
  "Legendary",
  "Mythic",
  "Divine",
];
export const relics = [
  "Roadwarden ring",
  "Briar amulet",
  "Moonsteel edge",
  "Vesper charm",
  "Ember crown",
  "Astral diadem",
  "Dawnstar",
];
export const routeNames = ["Balanced", "Cautious", "Bold"] as const;
export type Route = (typeof routeNames)[number];
export function options(names: string[], icon: string): Outcome[] {
  return names.map((name, i) => ({
    name,
    weight: Math.max(1, 8 - i * 2),
    color: colors[i % 6],
    icon,
    rarity: tiers[Math.min(i, 6)],
    detail: name,
  }));
}
