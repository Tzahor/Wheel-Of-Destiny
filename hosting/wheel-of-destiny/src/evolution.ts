import type { Outcome, Rarity } from "./content.ts";
import type { State } from "./engine.ts";
import { destiny } from "./origin.ts";

type Gift = "power" | "wards" | "luck" | "health";
type Form = {name: string; gift: Gift};
const power = (name: string): Form => ({name,gift:"power"});
const ward = (name: string): Form => ({name,gift:"wards"});
const luck = (name: string): Form => ({name,gift:"luck"});
const life = (name: string): Form => ({name,gift:"health"});
type Lineage = [Form,Form,Form,Form,Form,Form,Form,Form,Form];
// Three common, two uncommon, one rare, two epic and one legendary form.
export const lineages: Record<string,Lineage> = {
  Dragon: [power("Fire Dragon"),life("Water Dragon"),ward("Ground Dragon"),life("Plant Dragon"),ward("Ice Dragon"),power("Lightning Dragon"),luck("Light Dragon"),power("Shadow Dragon"),power("Ancient Dragon")],
  Human: [ward("Ironborn Human"),luck("Star-Touched Human"),life("Greenblood Human"),power("Awakened Human"),ward("Runebound Human"),power("Superhuman"),life("Undying Human"),luck("Oracle of Humanity"),power("Human Paragon")],
  Elf: [life("Wood Elf"),luck("River Elf"),ward("Hill Elf"),power("Ember Elf"),ward("Frost Elf"),luck("Moon Elf"),power("Eclipse Elf"),life("Worldroot Elf"),luck("Elder Star Elf")],
  Goblin: [power("Hobgoblin"),luck("Warren Sneak"),ward("Crag Goblin"),life("Moss Goblin"),power("Cinder Goblin"),ward("Ironhide Hobgoblin"),luck("Goblin Hexlord"),power("Goblin Warlord"),power("Goblin Sovereign")],
  Dwarf: [ward("Stone Dwarf"),power("Forge Dwarf"),luck("Gem Dwarf"),ward("Ironroot Dwarf"),life("Hearth Dwarf"),power("Runesmith Dwarf"),ward("Adamant Dwarf"),luck("Deepstar Dwarf"),ward("Mountainheart Ancestor")],
  Orc: [power("Red Orc"),life("Marsh Orc"),ward("Stonehide Orc"),power("Ember Orc"),ward("Ironjaw Orc"),power("Stormtusk Orc"),life("Deathless Orc"),ward("Siegeborn Orc"),power("Firstblood Warchief")],
  Halfling: [luck("Cloverfoot Halfling"),life("Orchard Halfling"),ward("Hillfarer Halfling"),luck("Wayfinder Halfling"),power("Briarblade Halfling"),luck("Seven-Luck Halfling"),ward("Hearthkeeper Elder"),life("Evergreen Halfling"),luck("Goldenfoot Legend")],
  Gnome: [power("Spark Gnome"),ward("Copper Gnome"),life("Garden Gnome"),luck("Gemseeker Gnome"),power("Clockwork Gnome"),ward("Runeshell Gnome"),power("Thunderwright Gnome"),luck("Starglass Gnome"),power("Grand Artificer Gnome")],
  Troll: [life("Bog Troll"),ward("Bridge Troll"),power("Hill Troll"),life("Mossback Troll"),ward("Icehide Troll"),power("Thunder Troll"),life("Evermending Troll"),ward("Obsidian Troll"),life("Primordial Troll")],
  Ogre: [power("Hill Ogre"),ward("Quarry Ogre"),life("Marsh Ogre"),power("Ironfist Ogre"),life("Twinheart Ogre"),ward("Fortress Ogre"),power("Thundermaul Ogre"),ward("Adamant Ogre"),power("Mountainbreaker Ogre")],
  Fae: [luck("Dewdrop Sprite"),life("Petal Sprite"),power("Ember Sprite"),ward("Thistle Fae"),luck("Glimmer Fae"),power("Wild Hunt Fae"),life("Summer Archfey"),ward("Winter Archfey"),luck("First Court Sovereign")],
  Tiefling: [power("Ashhorn Tiefling"),ward("Ironhorn Tiefling"),luck("Gloam Tiefling"),life("Bloodfire Tiefling"),power("Hellbrand Tiefling"),ward("Obsidian Tiefling"),luck("Pactweaver Tiefling"),power("Crownfire Tiefling"),power("Infernal Archon")],
  Centaur: [life("Meadow Centaur"),power("Steppe Centaur"),ward("Hillguard Centaur"),luck("Startrail Centaur"),power("Emberhoof Centaur"),ward("Ironhoof Centaur"),power("Tempest Centaur"),life("Grovekeeper Centaur"),luck("Zodiac Centaur")],
  Minotaur: [ward("Stonehorn Minotaur"),power("Redhorn Minotaur"),life("Wildhorn Minotaur"),ward("Bronzehorn Minotaur"),luck("Maze Seer"),power("Thunderhorn Minotaur"),ward("Labyrinth Sentinel"),power("Black Sun Minotaur"),ward("Eternal Labyrinth Keeper")],
  Merfolk: [life("Reef Merfolk"),luck("Pearl Merfolk"),ward("Shellguard Merfolk"),power("Riptide Merfolk"),life("Kelpkeeper Merfolk"),power("Stormcaller Merfolk"),ward("Abyssal Merfolk"),luck("Moontide Siren"),power("Sovereign of Tides")],
  Harpy: [luck("Gullwing Harpy"),power("Redtalon Harpy"),ward("Cliff Harpy"),life("Dawnwing Harpy"),power("Gale Harpy"),power("Thundercrest Harpy"),luck("Moonveil Harpy"),ward("Steelwing Harpy"),power("Tempest Matriarch")],
  Kobold: [ward("Copper Kobold"),luck("Tunnel Kobold"),power("Cinder Kobold"),life("Mossfang Kobold"),ward("Ironscale Kobold"),power("Drakeblood Kobold"),luck("Wyrmseer Kobold"),power("Dragonfire Kobold"),ward("Firstscale Kobold")],
  Golem: [ward("Stone Golem"),life("Clay Golem"),power("Copper Golem"),ward("Iron Golem"),life("Rootbound Golem"),power("Magma Golem"),ward("Diamond Golem"),luck("Astral Golem"),ward("Worldstone Colossus")],
  Wraith: [luck("Mist Wraith"),ward("Tomb Wraith"),power("Ember Wraith"),life("Soulbound Wraith"),power("Frost Wraith"),ward("Veil Warden"),power("Eclipse Wraith"),luck("Dreamwalking Wraith"),power("Sovereign Revenant")],
  Dryad: [life("Willow Dryad"),ward("Oak Dryad"),luck("Birch Dryad"),power("Thorn Dryad"),life("Blossom Dryad"),ward("Ironwood Dryad"),luck("Moonbloom Dryad"),power("Wildfire Dryad"),life("Worldtree Dryad")],
  Giant: [power("Hill Giant"),ward("Stone Giant"),life("Forest Giant"),power("Fire Giant"),ward("Frost Giant"),power("Storm Giant"),luck("Cloud Titan"),ward("Obsidian Titan"),power("Primordial Titan")],
  Naga: [life("River Naga"),power("Fang Naga"),ward("Rockscale Naga"),luck("Jade Naga"),ward("Coral Naga"),power("Thundercoil Naga"),luck("Moon Oracle Naga"),power("Solar Naga"),ward("Eternal World Serpent")],
  Sylph: [luck("Breeze Sylph"),life("Rain Sylph"),ward("Mist Sylph"),power("Gale Sylph"),ward("Cloud Sylph"),power("Lightning Sylph"),luck("Aurora Sylph"),power("Cyclone Sylph"),luck("First Wind Sylph")],
  Phoenix: [life("Ash Phoenix"),power("Ember Phoenix"),luck("Dawn Phoenix"),ward("Cindersteel Phoenix"),life("Bloom Phoenix"),power("Sunfire Phoenix"),luck("Starfire Phoenix"),ward("Eclipse Phoenix"),life("Eternal Phoenix")],
};
const rarities: Rarity[] = ["Common","Uncommon","Rare","Epic","Legendary"];
const tiers = [0,0,0,1,1,2,3,3,4];
const odds = [18,13,10,4,2];
const colors = ["#59625c","#48705c","#426583","#705886","#916735"];

export function evolutionRace(s: State) {
  const race = s.origin ? s.rolls[0] : s.traits[0];
  return race === "Dragonkin" ? "Dragon" : race;
}
export function evolutionWheel(race: string, fate = 0): Outcome[] {
  return lineages[race].map(({name,gift},i) => {
    const tier = tiers[i], amount = tier + 1;
    const effect = {power:"+" + amount + " Power (Attack and Magic)", wards:"+" + amount + " wards (Armor and dungeon saves)",
      luck:"+" + amount + " Luck (vault checks and treasure odds)", health:"+" + (4 * amount) + " maximum and current health"}[gift];
    // Move probability between tiers, keeping the total at 100 and every form at or above 2%.
    const shifts = fate >= 0 ? [-1,0,1,0.5,1] : [-2/3,0,1,0.5,0];
    const weight = odds[tier] + fate * 0.5 * shifts[tier];
    return {name,weight,rarity:rarities[tier],color:colors[tier],icon:"star",detail:rarities[tier] + " " + race + " evolution. Permanent benefit: " + effect + "."};
  });
}
export function applyEvolution(s: State, name: string) {
  const forms = lineages[evolutionRace(s)];
  const index = forms?.findIndex(f => f.name === name) ?? -1;
  if (s.title !== "Wayfarer" || index < 0) throw Error("Evolution unavailable.");
  const amount = tiers[index] + 1, gift = forms[index].gift;
  if (gift === "health") { s.maxHp += amount * 4; s.hp += amount * 4; }
  else s[gift] += amount;
  s.title = name;
}
export function canEvolve(s: State) {
  return s.title === "Wayfarer" && Object.hasOwn(lineages,evolutionRace(s));
}
export function characterEvolutionWheel(s: State) {
  return canEvolve(s) ? evolutionWheel(evolutionRace(s),destiny(s.rolls)) : [];
}
