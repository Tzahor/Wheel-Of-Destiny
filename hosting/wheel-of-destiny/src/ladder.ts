import { championPortrait } from "./champion.ts";
import type { State } from "./engine.ts";
import { attributes } from "./attributes.ts";
import { powers } from "./origin.ts";
import { validate } from "./save.ts";
const key = "destiny-character-ladder";
export function score(s: State) {
  const a = attributes(s);
  return Math.round(
    a.attack +
      a.magic +
      a.armor +
      a.speed +
      s.maxHp +
      powers(s.rolls).reduce((n, p) => n + p.strength + p.control, 0) +
      s.level * 10 +
      s.wins * 5 +
      // Five guardians open the finale; later guardian kills don't add ladder points.
      Math.min(5, s.bossesDefeated) * 50 +
      s.prestige * 150,
  );
}
export function rankings(store: Storage = localStorage): State[] {
  const list: unknown = JSON.parse(store.getItem(key) || "[]");
  if (!Array.isArray(list)) throw Error("Invalid ladder data.");
  return list
    .map(validate)
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        a.name.localeCompare(b.name) ||
        a.characterId.localeCompare(b.characterId),
    );
}
export function register(s: State, store: Storage = localStorage) {
  if (s.phase === "creation")
    throw Error("Finish your character before ranking it.");
  const list = rankings(store).filter((e) => e.characterId !== s.characterId);
  list.push(validate(s));
  store.setItem(key, JSON.stringify(list));
}

export interface PublicCharacter {name:string; race:string; level:number; wins:number; score:number; portrait?:string}
export async function publishCharacter(s:State) {
  if (s.phase === "creation") throw Error("Finish character creation before induction.");
  const row: PublicCharacter = {name:s.name,race:s.rolls[0] || s.traits[0],level:s.level,wins:s.wins,score:score(s)};
  if(s.campaignWon) row.portrait=await championPortrait(s);
  const response = await fetch("./api/ladder",{method:"PUT",headers:{
    Authorization:"Bearer "+s.characterId,"Content-Type":"application/json"
  },body:JSON.stringify(row)});
  if (!response.ok || !(await response.json()).published) throw Error("Global induction did not complete.");
}
export async function globalRankings(page:number):Promise<{entries:PublicCharacter[];more:boolean}> {
  const response=await fetch("./api/ladder?page="+page,{cache:"no-store"});
  if (!response.ok) throw Error("Leaderboard unavailable.");
  return response.json();
}
