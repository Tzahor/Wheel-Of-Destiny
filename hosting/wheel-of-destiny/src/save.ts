import { modes } from "./difficulty.ts";
import { canEvolve } from "./evolution.ts";
import { weaponByName } from "./armory.ts";
import { rankNames } from "./ranks.ts";
import { activities, trainable, prizeTables } from "./adventure.ts";
import { validOrigin, oldFates, record } from "./origin.ts";
import { affixes } from "./inventory.ts";
import { fresh, type State } from "./engine.ts";
import { paths, stages, relics, routeNames, regions } from "./content.ts";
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
  // Earlier releases predate training, weapon mastery and pending rewards.
  s = { ...Object.fromEntries(["pendingWeapon","hasExchange","lastDealt","lastTaken","weaknessCleared","reserveWeapons","activity","training","resume","prizes","friendRolls","weaponMastery","lastRank","lastStage","legacyRanks"]
    .map(key => [key, shape[key as keyof State]])), ...s };
  if (!("campaignWon" in data)) s = {...s,campaignWon:s.phase === "ending" || s.resume === "ending"};
  if (!("rematchGoal" in data)) s = {...s,rematchGoal:s.campaignWon && s.phase!=="ending" && s.resume!=="ending" ? 10 : 0};
  if (!("rematchFights" in data)) s = {...s,rematchFights:0};
  if (!("difficulty" in data)) s = {...s,difficulty:s.phase==="fight" ? "Easy" : "Hard"};
  if (!("adventureSpins" in data)) s = {...s,adventureSpins:0};
  if (!("lastAdventure" in data)) s = {...s,lastAdventure:""};
  if (!("earned" in data)) s = {...s,earned:[]};
  if (!("rematchWait" in data)) s = {...s,rematchWait:0};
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
          (k !== "reserveWeapons" && v.some((x) => typeof x !== "string" || x.length > 500))))
    )
      throw Error("Invalid save field: " + k);
  }
  if (!("reserveWeapons" in data)) {
    const starter = s.origin && record(s.rolls)["Weapon type"];
    if (starter && starter !== s.traits[7] && weaponByName.has(starter))
      s.reserveWeapons = [{name:starter,mastery:0}];
    // Old world events could leave a character on an automatic evolution.
    if (s.event === "Evolution" && s.phase === "thread") s = {...s,event:"",phase:"road"};
  }
  // An old save can be waiting for a second evolution after earning a legacy title.
  if (s.phase === "thread" && s.event === "Evolution" && !canEvolve(s))
    s = {...s,phase:"road",event:""};
  if (s.reserveWeapons.some(w => !w || typeof w !== "object" ||
      (!weaponByName.has(w.name) && w.name !== "Unarmed") || w.name === s.traits[7] ||
      !Number.isInteger(w.mastery) || w.mastery < 0 || w.mastery > 15 ||
      (w.name === "Unarmed" && w.mastery !== 0)) ||
      new Set(s.reserveWeapons.map(w => w.name)).size !== s.reserveWeapons.length)
    throw Error("Invalid weapon collection.");
  if (s.origin && Object.hasOwn(oldFates, s.rolls[1])) {
    const rolls = [...s.rolls];
    rolls[1] = oldFates[rolls[1]];
    s = { ...s, rolls };
  }
  if (
    (s.lastStage !== "" && (s.lastStage === "Weakness" ? s.lastRank !== 0 : !s.lastRank || !Array.isArray(rankNames(s.lastStage)))) ||
    (s.pendingWeapon !== "" && (s.activity !== "Weapon mastery" || !weaponByName.has(s.pendingWeapon))) ||
    !["", ...activities].includes(s.activity) ||
    (s.phase === "activity") !== Boolean(s.activity) ||
    !["road","enemy","thread","ending"].includes(s.resume) ||
    ![s.friendRolls,s.weaponMastery,s.lastRank].every(Number.isInteger) ||
    s.friendRolls > 3 || s.weaponMastery > 15 || s.lastRank > 15 ||
    s.legacyRanks.length !== 5 || s.legacyRanks.some(n => !/^(?:[1-9]|1[0-5])$/.test(n)) ||
    s.prizes.length > 2 || s.prizes.some(p => !Object.hasOwn(prizeTables,p)) ||
    Boolean(s.prizes.length) !== ["Prize","Armory","Weapon mastery"].includes(s.activity) ||
    (s.activity === "Practice" ? !trainable(s).includes(s.training) : s.training !== "") ||
    (!s.prizes.length && s.resume !== "road") ||
    ((s.phase === "thread" || s.resume === "thread") &&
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
      ? !validOrigin(s.rolls, s.phase !== "creation", s.prestige)
      : s.rolls.length !== 0) ||
    s.affixes.length !== s.bag.length ||
    s.affixes.some((a) => !affixes.includes(a)) ||
    s.stamina > 10 ||
    (s.stage !== 13 && s.phase !== "creation") ||
    s.version !== 1 ||
    ![
      "activity",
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
    !Number.isInteger(s.lastDealt) || !Number.isInteger(s.lastTaken) ||
    !modes.includes(s.difficulty) || ![0,10,15,20].includes(s.rematchGoal) ||
    (!s.campaignWon && s.rematchGoal !== 0) || !Number.isInteger(s.rematchFights) || s.rematchFights > s.rematchGoal ||
    !Number.isInteger(s.adventureSpins) || s.adventureSpins > s.spins ||
    (s.lastAdventure !== "" && s.lastAdventure !== "Final Boss" && !paths.some(p => p.name === s.lastAdventure)) ||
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
  repair = true,
): State | null {
  const k = key(slot);
  const value = store.getItem(k);
  if (!value) return null;
  try {
    const raw = JSON.parse(value);
    const loaded = validate(raw);
    if (repair && !raw.characterId) store.setItem(k, JSON.stringify(loaded));
    return loaded;
  } catch {
    const backup = store.getItem(k + "-bak");
    if (!backup) throw Error("Save damaged. Import a backup in Save slots.");
    const recovered = validate(JSON.parse(backup));
    if (repair) store.setItem(k, backup);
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
