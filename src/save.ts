import { validOrigin, oldFates } from "./origin.ts";
import { affixes } from "./inventory.ts";
import { fresh, type State } from "./engine.ts";
import { stages, relics, routeNames, regions } from "./content.ts";
export function validate(data: unknown): State {
  if (!data || typeof data !== "object") throw Error("Invalid save file.");
  const shape = fresh();
  const legacy =
    !("characterId" in data) && !("origin" in data) && !("rolls" in data);
  let s = (
    legacy
      ? { ...data, characterId: shape.characterId, origin: false, rolls: [] }
      : data
  ) as State;
  if (!("bossesDefeated" in data))
    s = { ...s, bossesDefeated: s.phase === "ending" ? 3 : s.region };
  for (const k of Object.keys(shape) as (keyof State)[]) {
    const v = s[k];
    if (
      typeof v !== typeof shape[k] ||
      (typeof v === "number" && (!Number.isFinite(v) || v < 0 || v > 1e9)) ||
      (typeof v === "string" && v.length > 250) ||
      (Array.isArray(shape[k]) &&
        (!Array.isArray(v) ||
          v.length > 100 ||
          v.some((x) => typeof x !== "string" || x.length > 500)))
    )
      throw Error("Invalid save field: " + k);
  }
  if (s.origin && Object.hasOwn(oldFates, s.rolls[1])) {
    const rolls = [...s.rolls];
    rolls[1] = oldFates[rolls[1]];
    s = { ...s, rolls };
  }
  if (
    (s.phase === "thread" &&
      ![
        "Quest",
        "Dungeon",
        "Blessing",
        "Curse",
        "Magic",
        "World Event",
        "Evolution",
      ].includes(s.event)) ||
    !/^[a-f0-9]{32}$/.test(s.characterId) ||
    (s.origin
      ? !validOrigin(s.rolls, s.phase !== "creation")
      : s.rolls.length !== 0) ||
    s.affixes.length !== s.bag.length ||
    s.affixes.some((a) => !affixes.includes(a)) ||
    s.stamina > 10 ||
    (s.stage !== 13 && s.phase !== "creation") ||
    s.version !== 1 ||
    ![
      "creation",
      "road",
      "loot",
      "enemy",
      "fight",
      "choice",
      "thread",
      "ending",
      "dead",
    ].includes(s.phase) ||
    !Number.isInteger(s.bossesDefeated) ||
    !Number.isInteger(s.region) ||
    !regions[s.region] ||
    !Number.isInteger(s.stage) ||
    s.stage > 13 ||
    s.traits.length !== s.stage ||
    !routeNames.includes(s.route) ||
    s.hp > s.maxHp ||
    s.maxHp < 1 ||
    s.level < 1 ||
    s.mana > 12 ||
    s.bag.some((x) => !relics.includes(x)) ||
    new Set(s.bag).size !== s.bag.length ||
    (s.equipped && !s.bag.includes(s.equipped)) ||
    (s.phase === "creation" && !stages[s.stage]) ||
    (s.phase === "choice" &&
      !["Encounter", "Discovery", "Sanctuary", "Omen"].includes(s.event)) ||
    (s.phase === "fight" && (!s.foe || !s.enemyHp || s.enemyHp > s.enemyMax))
  )
    throw Error("Incompatible or damaged save.");
  if (legacy && s.phase === "creation" && s.stage === 0) s.origin = true;
  if (
    legacy &&
    s.spins === 0 &&
    s.phase === "road" &&
    s.name === "Alden" &&
    s.level === 1 &&
    s.gold === 25 &&
    !s.upgrades &&
    !s.log.slice(1).length
  )
    return shape;
  return Object.fromEntries(
    Object.keys(shape).map((k) => [k, s[k as keyof State]]),
  ) as unknown as State;
}
export const key = (slot: number) => "fatebound-v1-" + slot;
export function read(
  slot: number,
  store: Storage = localStorage,
): State | null {
  const k = key(slot);
  const value = store.getItem(k);
  if (!value) return null;
  try {
    const raw = JSON.parse(value);
    const loaded = validate(raw);
    if (!raw.characterId) store.setItem(k, JSON.stringify(loaded));
    return loaded;
  } catch {
    const backup = store.getItem(k + "-bak");
    if (!backup) throw Error("Save damaged. Import a backup in Save slots.");
    const recovered = validate(JSON.parse(backup));
    store.setItem(k, backup);
    recovered.log.unshift("Recovered the previous local snapshot.");
    return recovered;
  }
}
export function save(slot: number, s: State, store: Storage = localStorage) {
  validate(s);
  const k = key(slot);
  const prior = store.getItem(k);
  if (prior) {
    try {
      validate(JSON.parse(prior));
      store.setItem(k + "-bak", prior);
    } catch {
      /* Preserve the existing valid backup. */
    }
  }
  store.setItem(k, JSON.stringify(s));
}
