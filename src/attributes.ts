import { affix, setBonus } from "./inventory.ts";
import type { State } from "./engine.ts";
export function attributes(s: State) {
  const has = (...names: string[]) =>
    names.filter((n) => s.traits.includes(n)).length;
  const strength =
    10 +
    s.power +
    has("Orc", "Dwarf", "Vanguard", "Smith", "Iron glaive", "Might");
  const dexterity =
    10 + has("Elf", "Ranger", "Scout", "Ash bow", "Quick feet", "Woodland") * 2;
  const constitution =
    10 + s.wards + has("Dwarf", "Steadfast", "Highland", "Iron mail") * 2;
  const intelligence =
    10 +
    has(
      "Spellblade",
      "Warlock",
      "Star wand",
      "Archivist",
      "Insight",
      "Starseer",
      "Deep reserves",
      "Celestial",
      "Arcane",
    ) *
      2;
  const wisdom = 10 + has("Keen eye", "Starborn", "Moonlit", "Thorn Vale") * 2;
  const charisma =
    10 + has("Human", "Merciful", "Lost Court", "Pilgrim gate") * 2;
  const luck =
    s.luck +
    (affix(s) === "Fortunate" ? 2 : 0) +
    has("Lucky", "Fortune", "River ford");
  return {
    strength,
    dexterity,
    constitution,
    intelligence,
    wisdom,
    charisma,
    luck,
    armor:
      s.wards +
      (affix(s) === "Warded" ? 2 : 0) +
      Math.floor((constitution - 10) / 4),
    attack: s.power + Number(setBonus(s)) + Math.floor((strength - 10) / 3),
    magic: s.power + Math.floor((intelligence - 10) / 2),
    critical: Math.min(4, 1 + Math.floor((dexterity - 10) / 4)),
    criticalDamage: 2 + (has("Dragonkin", "Defiant") > 0 ? 1 : 0),
    dodge: 4 + Math.floor((dexterity - 10) / 2),
    resistance: has("Runic robes", "Tiefling", "Arcane"),
    speed: 10 + Math.floor((dexterity - 10) / 2),
  };
}
