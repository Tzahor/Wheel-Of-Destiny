import type { State } from "./engine.ts";
import { relics } from "./content.ts";
export const affixes = ["Keen", "Warded", "Fortunate", "Bloodbound"];
export function requiredLevel(name: string) {
  return 1 + Math.floor(relics.indexOf(name) / 3);
}
export function affix(s: State, name = s.equipped) {
  return s.affixes[s.bag.indexOf(name)] || "";
}
export function setBonus(s: State) {
  return (
    (s.traits.includes("Iron glaive") && s.traits.includes("Iron mail")) ||
    (s.traits.includes("Star wand") && s.traits.includes("Runic robes")) ||
    (s.traits.includes("Ash bow") && s.traits.includes("Wayfarer cloak"))
  );
}
export function receive(s: State, name: string, random = Math.random) {
  if (!relics.includes(name) || s.bag.includes(name))
    throw Error("Invalid relic reward.");
  s.bag.push(name);
  s.affixes.push(affixes[Math.floor(random() * affixes.length)]);
  if (!s.equipped && s.level >= requiredLevel(name)) s.equipped = name;
}
export function manage(s: State, action: string, item = "") {
  switch (action) {
    case "equip":
      if (!s.bag.includes(item) || s.level < requiredLevel(item))
        throw Error("Item requirements unmet.");
      s.equipped = item;
      return;
    case "sell": {
      const i = s.bag.indexOf(item);
      if (i < 0) throw Error("Item unavailable.");
      s.bag.splice(i, 1);
      s.affixes.splice(i, 1);
      s.gold += 5 + 3 * relics.indexOf(item);
      if (s.equipped === item) s.equipped = "";
      return;
    }
    case "craft":
      if (s.shards < 2) throw Error("Two moon shards required.");
      s.shards -= 2;
      s.potions++;
      return;
    case "enchant":
      if (s.shards < 4 || s.enchanted) throw Error("Enchantment unavailable.");
      s.shards -= 4;
      s.enchanted = true;
      return;
    case "upgrade":
      if (s.gold < 15) throw Error("Insufficient gold.");
      s.gold -= 15;
      s.upgrades++;
      return;
    default:
      throw Error("Unknown inventory action.");
  }
}
