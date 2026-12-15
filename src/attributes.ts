import { weaponByName } from "./armory.ts";
import { rolledStats } from "./origin.ts";
import { affix, setBonus } from "./inventory.ts";
import type { State } from "./engine.ts";
// Skill perks unlock at 5 and 10 points in a skill (Blademastery, Star reading, Iron ward).
export const perks = [
  { skill: "power", at: 5, name: "Arcane focus", text: "Cast and powers cost 1 less mana." },
  { skill: "power", at: 10, name: "Executioner", text: "+2 critical faces on your D20." },
  { skill: "luck", at: 5, name: "Lucky draught", text: "Potions heal 40% of your health instead of 30%." },
  { skill: "luck", at: 10, name: "Fortune's purse", text: "Battles pay 25% more gold." },
  { skill: "wards", at: 5, name: "Stalwart", text: "Resistance +2 against heavy blows." },
  { skill: "wards", at: 10, name: "Iron brace", text: "Bracing lets only 20% of a heavy blow through." },
] as const;
export const hasPerk = (s: State, name: (typeof perks)[number]["name"]) =>
  perks.some((p) => p.name === name && s[p.skill] >= p.at);
export function attributes(s: State) {
  const a = baseAttributes(s);
  return { ...a, critical: a.critical + (hasPerk(s, "Executioner") ? 2 : 0), resistance: a.resistance + (hasPerk(s, "Stalwart") ? 2 : 0) };
}
function baseAttributes(s: State) {
  if (s.origin) {
    const r = rolledStats(s.rolls,s.weaknessCleared,s.prestige),
      weapon = s.traits[7];
    const gear = weaponByName.get(weapon);
    const bonus = (stat: string) => (gear?.stat === stat ? gear.bonus : 0);
    return {
      strength: r.strength,
      intelligence: r.intelligence,
      speed: r.speed,
      durability: r.durability,
      combatMastery: r.mastery,
      dexterity: r.speed,
      constitution: r.durability,
      wisdom: 10 + r.intelligence,
      charisma: 10,
      luck: s.luck + (affix(s) === "Fortunate" ? 2 : 0),
      armor:
        s.wards +
        Math.floor(r.durability / 3) +
        bonus("armor") +
        (affix(s) === "Warded" ? 2 : 0),
      attack:
        s.power +
        r.strength +
        s.weaponMastery + r.mastery +
        (weapon === "Unarmed" ? r.fist : bonus("attack")),
      magic: s.power + r.intelligence + bonus("magic"),
      critical: 1 + bonus("critical"),
      criticalDamage: 2,
      dodge: 3 + r.speed + bonus("dodge"),
      resistance: Math.floor(r.durability / 4),
    };
  }
  const [might, mind, haste, endurance, mastery] = s.legacyRanks.map(n => Number(n) - 1);
  const gear = weaponByName.get(s.traits[7]);
  const bonus = (stat: string) => gear?.stat === stat ? gear.bonus : 0;
  const has = (...names: string[]) =>
    names.filter((n) => s.traits.includes(n)).length;
  const strength =
    10 +
    s.power + might +
    has("Orc", "Dwarf", "Vanguard", "Smith", "Iron glaive", "Might");
  const dexterity =
    10 + 2 * haste + has("Elf", "Ranger", "Scout", "Ash bow", "Quick feet", "Woodland") * 2;
  const constitution =
    10 + endurance + s.wards + has("Dwarf", "Steadfast", "Highland", "Iron mail") * 2;
  const intelligence =
    10 + mind +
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
      bonus("armor") + s.wards +
      (affix(s) === "Warded" ? 2 : 0) +
      Math.floor((constitution - 10) / 4),
    attack: s.power + mastery + s.weaponMastery + bonus("attack") + Number(setBonus(s)) + Math.floor((strength - 10) / 3),
    magic: s.power + bonus("magic") + Math.floor((intelligence - 10) / 2),
    critical: bonus("critical") + Math.min(4, 1 + Math.floor((dexterity - 10) / 4)),
    criticalDamage: 2 + (has("Dragonkin", "Defiant") > 0 ? 1 : 0),
    dodge: 4 + bonus("dodge") + Math.floor((dexterity - 10) / 2),
    resistance: has("Runic robes", "Tiefling", "Arcane"),
    speed: 10 + Math.floor((dexterity - 10) / 2),
  };
}

export const attributeGuide: Record<string,string> = {
  Strength: "Each point adds 1 Attack. Attack adds to both your strike hit roll and its damage.",
  Intelligence: "Each point adds 1 Magic for basic casts and learned powers, and 1 Wisdom for vault checks.",
  Speed: "Each point adds 1 to your dodge roll. At 13 Speed, roll two D20s and keep the higher. A total of 12 blocks 30 damage on that turn.",
  Durability: "Each point adds 2 maximum health. Every 3 points grant 1 Armor against enemy hits. Every 4 grant 1 Resistance against heavy hits.",
  "Combat mastery": "Each point adds 1 Attack with any weapon or your fists.",
  "Weapon mastery": "Each point adds 1 Attack while this weapon is equipped. Each weapon keeps its own mastery.",
  "Fist mastery": "Each point adds 1 Attack while unarmed.",
  "Power strength": "Each point adds 1 damage when you use this particular power.",
  "Power control": "Control reduces this power’s mana cost from 3 to 2 at rank 4 and to 1 at rank 12. Every two ranks shorten its cooldown, down to one turn.",
};
export function attributeEffect(stage: string, origin: boolean) {
  if (origin || stage === "Weapon mastery") return attributeGuide[stage.replace(/^Power [0-9]+ (strength|control)$/, "Power $1")] || "";
  return ({
    Strength: "Every 3 Strength above 10 adds 1 Attack.",
    Intelligence: "Every 2 Intelligence above 10 adds 1 Magic.",
    Speed: "Speed helps dodge. At 13 Speed, roll two D20s and keep the higher.",
    Durability: "Durability training increases maximum health and Constitution. Every 4 Constitution above 10 adds 1 Armor.",
    "Combat mastery": "Each training rank adds 1 Attack.",
  } as Record<string,string>)[stage] || "";
}
