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
      (s.phase === "ending" ? 3 : s.region) * 50 +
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
