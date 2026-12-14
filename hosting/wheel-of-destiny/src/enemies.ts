import { regions } from "./content.ts";

type DamageType = "physical" | "magic";
const travelers: {name:string; weakness:DamageType}[] = [
  {name:"Ash Marauder",weakness:"physical"},
  {name:"Wandering Wraith",weakness:"magic"},
  {name:"Ironroot Colossus",weakness:"magic"},
  {name:"Mirror Husk",weakness:"magic"},
  {name:"Nullweave Stalker",weakness:"physical"},
];
const weaknesses = new Map<string,DamageType>(travelers.map(e => [e.name,e.weakness]));
for (const region of regions) weaknesses.set(region.enemy,"physical");

export function roadEnemies(local: string) {
  return [local,...travelers.map(e => e.name)];
}
export function affinityText(name: string) {
  const weak = weaknesses.get(name);
  if (!weak) return "";
  const resist = weak === "physical" ? "magic" : "physical";
  return "Vulnerable to " + weak + " (+50% damage). Resists " + resist + " (−25% damage).";
}
export function enemyDamage(name: string, type: DamageType, base: number) {
  const weak = weaknesses.get(name);
  if (!weak || !base) return base;
  return Math.max(1,Math.floor(base * (weak === type ? 1.5 : 0.75)));
}
