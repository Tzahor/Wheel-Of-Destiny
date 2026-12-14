import { attributes } from "./attributes.ts";
import { weaponByName } from "./armory.ts";
import type { State } from "./engine.ts";
import { relics, tiers } from "./content.ts";
export const affixes = ["Keen", "Warded", "Fortunate", "Bloodbound"];
export function requiredLevel(name: string) {
  return 1 + Math.floor(relics.indexOf(name) / 3);
}
// Each temper costs 5 gold more than the last, so late-game gold can't become endless damage.
export const temperCost = (s: State) => 15 + 5 * s.upgrades;
export function affix(s: State, name = s.equipped) {
  return s.affixes[s.bag.indexOf(name)] || "";
}
const affixEffects: Record<string,string> = {
  Keen: "+2 extra damage on strikes and casts",
  Warded: "+2 armor",
  Fortunate: "+2 luck",
  Bloodbound: "+4 extra damage on strikes and casts, which cost up to 2 health each",
};
export function relicDescription(name: string, owner?: State) {
  const index = relics.indexOf(name);
  const level = requiredLevel(name);
  const base = tiers[index] + " relic. Adds " + (index + 1) + " base damage to strikes and casts while equipped.";
  const modifier = owner && affix(owner,name);
  if (!owner || !modifier) return base + " Requires level " + level + ".";
  const status = owner.equipped === name ? "Equipped now." : owner.level < level ?
    "In your inventory. Equip at level " + level + "." : "In your inventory, ready to equip.";
  return base + " " + modifier + " grants " + affixEffects[modifier] + ". " + status;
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
// Equipped mastery stays on the character; each stowed weapon keeps its own rank.
function switchWeapon(s: State,name: string,mastery: number) {
  const previous = s.traits[7];
  if (previous === name) return;
  s.reserveWeapons = s.reserveWeapons.filter(w => w.name !== name);
  if (previous) s.reserveWeapons.push({name:previous,mastery:s.weaponMastery});
  s.traits[7] = name;
  s.weaponMastery = mastery;
}
export function storeArmoryWeapon(s: State,name: string,rolledMastery = 0) {
  if (!weaponByName.has(name)) throw Error("Unknown armory weapon.");
  if (s.traits[7] === name) {
    s.weaponMastery = Math.max(s.weaponMastery,rolledMastery);
    return;
  }
  const owned = s.reserveWeapons.find(w => w.name === name);
  const mastery = Math.max(owned?.mastery ?? 0,rolledMastery);
  const traits = [...s.traits];
  traits[7] = name;
  if (attributes({...s,traits,weaponMastery:mastery}).attack > attributes(s).attack)
    switchWeapon(s,name,mastery);
  else if (owned) owned.mastery = mastery;
  else s.reserveWeapons.push({name,mastery});
}
export function equipOwnedWeapon(s: State,name: string) {
  if (s.activity === "Weapon mastery" || s.training === "Weapon mastery")
    throw Error("Finish the current mastery roll before switching weapons.");
  const owned = s.reserveWeapons.find(w => w.name === name);
  if (!owned) throw Error("Weapon is not in this inventory.");
  switchWeapon(s,owned.name,owned.mastery);
}
export const relicSalePrice = (name: string) => 5 + 3 * relics.indexOf(name);
export const weaponSalePrice = (mastery: number) => 5 + 2 * mastery;
export const confirmRelicSale = (name: string) =>
  ["Epic","Legendary","Mythic","Divine"].includes(tiers[relics.indexOf(name)]);
function sellWeapon(s: State, name: string) {
  if (!weaponByName.has(name)) throw Error("Weapon unavailable.");
  const active = name === s.traits[7];
  const mastery = active ? s.weaponMastery : s.reserveWeapons.find(w => w.name === name)?.mastery;
  if (mastery === undefined) throw Error("Weapon unavailable.");
  if (active) {
    if (s.activity === "Weapon mastery" || s.training === "Weapon mastery")
      throw Error("Finish this weapon’s mastery roll before selling it.");
    switchWeapon(s,"Unarmed",0);
  }
  s.reserveWeapons = s.reserveWeapons.filter(w => w.name !== name);
  s.gold += weaponSalePrice(mastery);
}
export function manage(s: State, action: string, item = "") {
  switch (action) {
    case "equip":
      if (!s.bag.includes(item) || s.level < requiredLevel(item))
        throw Error("Item requirements unmet.");
      s.equipped = item;
      return;
    case "sell-weapon": return sellWeapon(s,item);
    case "sell": {
      const i = s.bag.indexOf(item);
      if (i < 0) throw Error("Item unavailable.");
      s.bag.splice(i, 1);
      s.affixes.splice(i, 1);
      s.gold += relicSalePrice(item);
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
      if (s.gold < temperCost(s)) throw Error("Insufficient gold.");
      s.gold -= temperCost(s);
      s.upgrades++;
      return;
    default:
      throw Error("Unknown inventory action.");
  }
}

export interface SaleItem {
  kind: "relic" | "weapon";
  name: string;
  price: number;
  detail: string;
}
export function saleItems(s: State): SaleItem[] {
  const relicItems = s.bag.map(name => ({
    kind:"relic" as const,name,price:relicSalePrice(name),
    detail:tiers[relics.indexOf(name)] + " relic" + (name === s.equipped ? " · Equipped" : ""),
  }));
  const active = s.traits[7];
  const weapons = [...s.reserveWeapons];
  if (s.activity !== "Weapon mastery" && s.training !== "Weapon mastery")
    weapons.unshift({name:active,mastery:s.weaponMastery});
  return [...relicItems,...weapons.filter(w => weaponByName.has(w.name)).map(w => ({
    kind:"weapon" as const,name:w.name,price:weaponSalePrice(w.mastery),
    detail:"Weapon · Mastery " + w.mastery + "/15" + (w.name === active ? " · Equipped; selling leaves you unarmed" : ""),
  }))];
}
export function bulkSell(s: State, names: string[]) {
  const available = saleItems(s);
  const selected = available.filter(item => names.includes(item.name));
  if (!names.length || selected.length !== names.length) throw Error("Review the available items before selling.");
  for (const item of selected) manage(s,item.kind === "relic" ? "sell" : "sell-weapon",item.name);
}
