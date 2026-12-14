import type { State } from "./engine.ts";

// Tiers begin at 3, 12, 27, 48, ... resolved adventure spins.
export function monsterTier(s: State) {
  return Math.floor(Math.sqrt(s.adventureSpins / 3));
}

export const modes = ["Easy","Hard","Brutal"] as const;
export type Difficulty = typeof modes[number];
const curves = {
  Easy:   {base:1,    growth:1,   attack:0, attackGrowth:0},
  Hard:   {base:1.25, growth:1.6, attack:1, attackGrowth:0.75},
  Brutal: {base:1.55, growth:2.5, attack:2, attackGrowth:1.5},
};
export function scaledEnemyHealth(s: State, base: number) {
  const curve = curves[s.difficulty];
  return Math.ceil(base * curve.base + monsterTier(s) * (3 + Math.ceil(base / 16)) * curve.growth);
}
export function enemyAttackBonus(s:State,heavy:boolean) {
  const tier = monsterTier(s);
  const curve = curves[s.difficulty];
  const growth = tier + Math.ceil(tier * curve.attackGrowth);
  return s.region + curve.attack + growth + (heavy ? 3 + Math.ceil(growth / 2) : 1);
}
export function changeDifficulty(s:State,mode:string) {
  if (!modes.includes(mode as Difficulty)) throw Error("Unknown difficulty.");
  if (s.phase === "fight") throw Error("Change difficulty between fights.");
  s.difficulty = mode as Difficulty;
}
