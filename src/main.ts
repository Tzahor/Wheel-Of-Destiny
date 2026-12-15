import { modes, changeDifficulty } from "./difficulty.ts";
import changelog from "../CHANGELOG.md?raw";
import { affinityText, enemyDamage, roadEnemies } from "./enemies.ts";
import { evolutionRace, evolutionWheel, lineages } from "./evolution.ts";
import { weaponPicture } from "./weapon-art.ts";
import { weaponByName, powerByName } from "./armory.ts";
import { threadIntro, threadWheel } from "./threads.ts";
import { activityTitle, rankOf } from "./adventure.ts";
import { rankNames, rankTier } from "./ranks.ts";
import { escapeText as esc } from "./markup.ts";
import { stageTitle, characterRolls } from "./origin.ts";
import { isBoss, damageBonus, gear, finalBoss, heavyTurn, enraged, shopPrice, castCost, boonOffer, foeDamageRange } from "./engine.ts";
import { catalog } from "./catalog.ts";
import { rankings, register, score, publishCharacter, globalRankings } from "./ladder.ts";
import { weaknessDescription } from "./weakness.ts";
import { originChoices, rankAdjustment, steps, record, powers, racialBonus } from "./origin.ts";
import { powerCost } from "./engine.ts";
import { saleItems, bulkSell, confirmRelicSale, weaponSalePrice, relicSalePrice, equipOwnedWeapon, relicDescription, affix, requiredLevel, manage, setBonus, temperCost } from "./inventory.ts";
import { attributes, attributeEffect, attributeGuide, perks } from "./attributes.ts";
import gameStyles from "./style.css?inline";
import {
  fresh, continueJourney, rematchReady, achievements, prestigeHero, potionHeal,
  region,
  wheel,
  resolve,
  choices,
  choose,
  fight,
  train,
  log,
  type State,
  type AdventureNotice,
} from "./engine.ts";
import {
  regions,
  stages,
  routeNames,
  relics,
  tiers,
  type Route,
} from "./content.ts";
import { select, spans, landing } from "./wheel.ts";
import { checkDevPassword, devHash, devUnlocked } from "./devlock.ts";
import type { Outcome } from "./content.ts";
import { dial } from "./dial.ts";
import { icon } from "./icons.ts";
import { read, save, validate, key } from "./save.ts";
import { prefs, storePrefs, tone, ambient } from "./audio.ts";
import { newCode, remote } from "./cloud.ts";
import { watchUpdates } from "./updates.ts";
// Keep the interface and its responsive rules in the same cached release asset.
const stylesheet = document.createElement("style");
stylesheet.textContent = gameStyles;
document.head.append(stylesheet);

const app = document.querySelector<HTMLDivElement>("#app")!,
  panel = document.querySelector<HTMLDialogElement>("#panel")!,
  notice = document.querySelector<HTMLElement>("#notice")!;
let slot = Number(sessionStorage.getItem("fate-slot") ?? localStorage.getItem("fate-slot")) || 1,
  s: State = fresh(),
  busy = false,
  drawer = false,
  screen = "",
  timer: ReturnType<typeof setTimeout>,
  broken = false;
// Browser errors read as jargon; players get what happened and what is safe.
function problem(e: unknown) {
  if (!(e instanceof Error)) return String(e);
  if (e.name === "SyntaxError") return "That file is not a readable save.";
  if (e.name === "QuotaExceededError")
    return "Browser storage is full, so this action was not saved. Your earlier progress is safe.";
  if (e instanceof TypeError && /fetch|network/i.test(e.message))
    return "The cloud cannot be reached. Your progress is still saved on this device.";
  return e.message;
}
function flash(t: string) {
  if (panel.open) {
    let msg = panel.querySelector<HTMLElement>(".feedback");
    if (!msg) {
      msg = document.createElement("p");
      msg.className = "feedback";
      msg.setAttribute("role", "status");
      panel.prepend(msg);
    }
    msg.textContent = t;
  }
  notice.textContent = t;
  notice.classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => notice.classList.remove("show"), 4200);
}
let snapshot: string | null = null;
let acting = false;
let lastRarity = "";
let pendingConfirm: { label: string; back: string; run: () => void | Promise<void> } | null = null;
// An in-app confirmation replaces the browser's confirm() for destructive actions.
function askFirst(message: string, label: string, run: () => void | Promise<void>) {
  pendingConfirm = { label, back: screen, run };
  show("Are you sure?", message);
}
function rememberSlot() {
  snapshot = localStorage.getItem(key(slot));
  sessionStorage.setItem("fate-slot", String(slot));
}
async function lock<T>(name: string, work: () => T | Promise<T>): Promise<T> {
  return await navigator.locks.request("destiny-" + name, work);
}
function checkSnapshot() {
  if (localStorage.getItem(key(slot)) === snapshot) return;
  s = read(slot) ?? fresh();
  rememberSlot();
  broken = false;
  close();
  render();
  throw Error("Another tab updated this character. Its latest progress is ready. Choose your next action.");
}
const navGroups = [
  [
    "Journey",
    ["Adventure", "compass"],
    ["Wheel library", "wheel"],
    ["World map", "map"],
    ["Quest journal", "scroll"],
  ],
  [
    "Wayfarer",
    ["Character", "user"],
    ["Inventory", "bag"],
    ["Skill tree", "tree"],
  ],
  [
    "Archives",
    ["Ranking ladder", "trophy"],
    ["Achievements", "trophy"],
    ["Bestiary", "book"],
    ["Changelog", "scroll"],
  ],
] as const;
const navLabels: string[] = [...navGroups.flatMap(([, ...links]) => links.map(([label]) => label)), "Save slots", "Settings"];
function btn(label: string, act: string, cls = "quiet", extra = "") {
  return (
    '<button class="' +
    cls +
    '" data-act="' +
    act +
    '" ' +
    extra +
    ">" +
    label +
    "</button>"
  );
}
function nav(label: string, symbol: string) {
  const badge = label === "Skill tree" && s.skill ? '<b class="badge" aria-label="' + s.skill + ' unspent">' + s.skill + "</b>" : "";
  return btn(
    icon(symbol) + "<span>" + label + "</span>" + badge,
    "open:" + label,
    "navitem " + ((screen || "Adventure") === label ? "selected" : ""),
    (screen || "Adventure") === label ? 'aria-current="page"' : "",
  );
}
function persist() {
  if (broken)
    throw Error("Recover this slot or switch to another before playing.");
  try {
    save(slot, s);
  } catch (error) {
    const previous = read(slot);
    if (previous) s = previous;
    render();
    throw error;
  }
  localStorage.setItem("fate-slot", String(slot));
  rememberSlot();
  queueCloud();
}
let syncChain = Promise.resolve();
function queueCloud() {
  const id = slot,
    code = localStorage.getItem("sync-code-" + id);
  if (!code) return;
  const snapshot = structuredClone(s);
  localStorage.setItem("cloud-dirty-" + id, JSON.stringify(snapshot));
  syncChain = syncChain
    .then(() => lock("cloud-" + id, async () => {
      if (localStorage.getItem("sync-code-" + id) !== code ||
          localStorage.getItem("cloud-dirty-" + id) !== JSON.stringify(snapshot)) return;
      const k = "sync-rev-" + id;
      const result = await remote(
        code,
        id,
        snapshot,
        Number(localStorage.getItem(k)) || 0,
      );
      localStorage.setItem(k, String(result!.revision));
      if (
        localStorage.getItem("cloud-dirty-" + id) === JSON.stringify(snapshot)
      )
        localStorage.removeItem("cloud-dirty-" + id);
    }))
    .catch((e) => flash(problem(e)));
}
async function pullCloud() {
  const id = slot,
    code = localStorage.getItem("sync-code-" + id);
  if (!code || busy || broken) return;
  await syncChain;
  const result = await remote(code, id);
  if (
    slot === id &&
    result &&
    result.revision === Number(localStorage.getItem("sync-rev-" + id)) &&
    localStorage.getItem("cloud-dirty-" + id)
  ) {
    queueCloud();
    return;
  }
  if (
    slot === id &&
    !busy &&
    result &&
    result.revision > Number(localStorage.getItem("sync-rev-" + id) || 0)
  ) {
    if (localStorage.getItem("cloud-dirty-" + id))
      return flash("Cloud changes available. Open Save slots to resolve.");
    s = result.state;
    save(slot, s);
    rememberSlot();
    localStorage.setItem("sync-rev-" + id, String(result.revision));
    render();
    flash("Adventure restored from cloud.");
  }
}
function rematchProgress() {
  if (s.phase === "ending" || s.resume === "ending") return "The Sovereign of Ash is defeated.";
  if (rematchReady(s)) return "The Sovereign of Ash has returned for a rematch.";
  if (s.rematchWait) return "The Sovereign of Ash is gathering strength. It returns after " + s.rematchWait + (s.rematchWait === 1 ? " more road spin." : " more road spins.");
  return s.rematchFights + " / " + (s.rematchGoal || 10) + " fights until the Sovereign returns.";
}
const title = () =>
  (s.phase === "road" || s.phase === "enemy") && rematchReady(s) ? "Final Boss Rematch" :
  s.phase === "activity" ? activityTitle(s) : s.phase === "thread"
    ? (s.event === "Evolution" ? evolutionRace(s) + " Evolution" : s.event) + " Wheel"
    : s.phase === "creation"
      ? (s.origin
          ? stageTitle(steps(s.rolls)[s.rolls.length], s.rolls)
          : stages[s.stage][0]) + " Wheel"
      : s.phase === "loot"
        ? "The Treasure Wheel"
        : s.phase === "enemy"
          ? s.steps >= 4
            ? "The Boss Wheel"
            : "The Enemy Wheel"
          : "The Road Wheel";
function stat(
  label: string,
  n: number,
  max: number,
  cls: string,
  symbol: string,
) {
  return (
    '<div class="stat"><div>' +
    icon(symbol, 14) +
    " " +
    label +
    "<b>" +
    n +
    " <small>/ " +
    max +
    '</small></b></div><i><em class="' +
    cls +
    '" style="width:' +
    Math.min(100, (n / max) * 100) +
    '%"></em></i></div>'
  );
}
function strikeRange(attack: number) {
  const bonus = attack + damageBonus(s);
  return (bonus + 1) + "–" + (bonus + 6);
}
// Cast and power damage, so a caster can see what magic is worth next to a strike. Heroes with no powers cannot cast.
function spellRows() {
  if (s.origin && !s.traits[9]) return "";
  const stats = attributes(s);
  const cast = stats.magic + damageBonus(s);
  return row("Cast damage", (cast + 1) + "–" + (cast + 10) + " · never misses · " + castCost(s) + " mana") +
    powers(s.rolls).map(p => {
      const g = powerByName.get(p.name);
      if (!g) return "";
      const base = stats.magic + p.strength + (g.effect === "burst" ? g.amount : 0);
      const note = g.effect === "sunder" ? " (+" + g.amount + " vs bosses)" : g.effect === "drain" ? " (+" + g.amount + " below half health)" : "";
      return row(esc(p.name), (base + 1) + "–" + (base + 12) + " damage" + note + " · " + powerCost(s, p.control) + " mana");
    }).join("");
}
function combatSummary() {
  const stats = attributes(s);
  return row("Attack", String(stats.attack)) +
    row("Strike damage", strikeRange(stats.attack) + " on a hit") +
    spellRows() +
    '<details class="formula-help"><summary>How strikes work</summary><p>To hit, roll D20 + ' + Math.floor(stats.attack / 2) +
    " (half your Attack) and reach the enemy's defense. Damage is D6 + " + stats.attack + " Attack + " + gear(s) + " relic + " + s.upgrades +
    " temper + " + (s.enchanted ? 3 : 0) + " enchant. A critical hit deals ×" + stats.criticalDamage +
    " damage. Falling short of defense grazes for 1, and a natural 1 to 3 always misses. Spells never miss or graze: Cast deals D10 + Magic + relic + temper + enchant, a power deals D12 + Magic + its strength, and enemy weaknesses apply to both. Casting is the answer to monsters that resist physical damage.</p></details>";
}
const originStats = ["strength", "intelligence", "speed", "durability", "combatMastery", "dexterity", "constitution"];
const combatOrder = ["magic", "armor", "resistance", "dodge", "critical", "criticalDamage", "luck"];
const statOrder = (k: string) => (combatOrder.includes(k) ? combatOrder.indexOf(k) : combatOrder.length);
const weaponStages = ["Weapon", "Weapon type", "Weapon mastery", "Fist mastery"];
// One weapon line: the weapon and the mastery that actually applies to it.
function weaponRow() {
  const weapon = s.traits[7] || "Unarmed";
  if (weapon === "Unarmed") {
    const rolled = Number(record(s.rolls)["Fist mastery"] || 0);
    const fist = rolled ? rankAdjustment(record(s.rolls), "Fist mastery", rolled, s.weaknessCleared, s.prestige).value : 0;
    return row("Weapon", "Unarmed · Fist mastery " + (fist ? esc(rankNames("Fist mastery")[fist - 1]) + rankMeter(fist) : "untrained"));
  }
  return row("Weapon", esc(weapon) + " · " + (s.weaponMastery ? esc(rankNames("Weapon mastery")[s.weaponMastery - 1]) + rankMeter(s.weaponMastery) : "untrained"));
}
function guide() {
  const descriptions = Object.keys(attributeGuide).map(stage => [stage,attributeEffect(stage,s.origin)]);
  descriptions.push(
    ["Attack","Half of it adds to the D20 to hit; all of it adds to the D6 damage roll on a strike."],
    ["Magic","Adds to the damage roll for basic casts and learned powers. Spells never miss; the D20 only decides critical hits."],
    ["Critical","Each point adds one critical face to the D20 for strikes and basic casts. Critical Damage is the multiplier."],
    ["Armor and Resistance","Armor reduces incoming damage every turn. Resistance reduces heavy blows further."],
    ["Dodge","Adds to your D20 when you take the Dodge action. A successful dodge avoids the blow and makes your next Strike or Cast a critical hit."],
    ["Luck","Improves vault checks and the odds of rarer relics."],
    ["Wisdom","Every 2 Wisdom above 10 add 1 to your vault check."],
    ["Charisma","Every 2 Charisma above 10 earn 1 extra XP for guiding a pilgrim."],
    ["Dexterity and Constitution",s.origin ? "These show your Speed and Durability respectively." :
      "Dexterity helps Dodge, Speed and critical chance. Every 4 Constitution above 10 grant 1 Armor."],
  );
  return '<details class="attribute-guide"><summary>How attributes work</summary><dl>' +
    descriptions.filter(([,detail]) => detail).map(([label,detail]) =>
      "<dt>" + label + "</dt><dd>" + detail + "</dd>").join("") + "</dl></details>";
}
function rankMeter(rank: number, effective = false) {
  if (!rank && !effective) return "";
  const outside = rank < 1 || rank > 15;
  const description = outside ? "Rank " + rank + " · modifiers move it " + (rank < 1 ? "below" : "above") + " the 1–15 scale" : rank + " / 15";
  return '<div class="rank-meter" role="meter" aria-label="Attribute rank" aria-valuemin="0" aria-valuemax="15" aria-valuenow="' +
    Math.min(15,rank) + '" aria-valuetext="' + description + '"><strong>' + description + '</strong><div aria-hidden="true">' +
    Array.from({length:15}, (_,i) => '<i class="' + (i < rank ? "lit" : "") + '"></i>').join("") + '</div></div>';
}
function rankTitle(stage: string, value: number) {
  return rankNames(stage)?.[value - 1] ?? (value < 1 ? "Unranked" : "Past the top rank");
}
function lastAdjustment() {
  return rankAdjustment(record(s.rolls), s.lastStage, s.lastRank, s.weaknessCleared, s.prestige);
}
function signed(amount: number) {
  return amount > 0 ? "+" + amount : String(amount);
}
function rankBreakdown(adjustment: ReturnType<typeof rankAdjustment>) {
  return '<p class="rank-breakdown">Rolled ' + adjustment.base + ' · ' +
    adjustment.changes.map(c => esc(c.source) + ' ' + signed(c.amount)).join(' · ') +
    ' → ' + adjustment.value + '</p>';
}
// Log lines end with "(roll: …)"; show that formula small so the outcome reads first.
function prose(text: string) {
  return esc(text).replace(/ ?\((roll: [^)]*)\)/g, ' <small class="formula">$1</small>');
}
const row = (l: string, r: string) =>
    '<div class="row"><span>' + l + "</span><strong>" + r + "</strong></div>";
function characterRollRow(stage: string, value: string, hero: State) {
  const rolls = hero.rolls;
  if (stage === "Weakness")
    return row(stage, esc(value === "None" ? "No weakness" : value) + '<small>' + esc(hero.weaknessCleared ? "Starting penalty cleared by training." : weaknessDescription(value)) + '</small>');
  if (/^Power \d+$/.test(stage) && powerByName.has(value)) return row(esc(stage),esc(value) + "<small>" + esc(powerByName.get(value)!.detail) + "</small>");
  const base = Number(value.match(/\((\d+)\/15\)$/)?.[1] || 0);
  const adjusted = rankAdjustment(record(rolls), stage, base, hero.weaknessCleared, hero.prestige);
  if (base && adjusted.changes.length)
    return row(esc(stage), esc(rankTitle(stage, adjusted.value)) + rankMeter(adjusted.value,true) + rankBreakdown(adjusted));
  // The meter already shows "n / 15", so name the rank without repeating the number.
  return row(esc(stage), esc(base ? rankTitle(stage, base) : value) + rankMeter(base));
}
function plural(n: number, word: string) {
  return n + " " + word + (n === 1 ? "" : "s");
}
function trainingTrack() {
  const floor = rankOf(s, s.training);
  const effective = rankAdjustment(record(s.rolls), s.training, floor, s.weaknessCleared, s.prestige);
  return '<details class="training-track" open><summary>Current rank ' + effective.value + ' / 15' +
    (effective.changes.length ? " · " + esc(rankTitle(s.training, effective.value)) + "</summary>" + rankBreakdown(effective) +
      "<p>The wheel shows rolled ranks. Your modifiers apply after it lands.</p><ol>" : "</summary><ol>") +
    rankNames(s.training).map((name,i) => '<li>' + (i+1 < floor ? '<del>' + esc(name) + '</del>' : esc(name)) +
      (i+1 === floor ? ' · current' : '') + '</li>').join("") + '</ol></details>';
}
function rail() {
  return (
    '<aside class="rail"><section class="card charcard"><div class="sectionhead"><span>' +
    icon("user", 15) +
    " WAYFARER</span>" +
    btn("↗", "open:Character", "mini", 'aria-label="Open character profile"') +
    '</div><div class="identity"><div class="portrait"></div><div><h3>' +
    esc(s.name) +
    "</h3><p>" +
    esc(s.rolls[0] || s.traits[0] || "Unknown") +
    " " +
    esc(s.traits[2] || "traveler") +
    "</p><small>Level " +
    s.level +
    (s.prestige ? ' · <span class="prestige" aria-label="Prestige ' + s.prestige + '">★ ' + s.prestige + "</span>" : "") +
    "</small></div></div>" +
    // During creation the card is a running sheet of every roll so far.
    (s.phase === "creation" && s.origin && s.rolls.length
      ? '<dl class="sheet">' + characterRolls(s.rolls).map(([k, v]) => "<dt>" + esc(k) + "</dt><dd>" + esc(v) + "</dd>").join("") + "</dl>"
      : "") +
    stat("Health", s.hp, s.maxHp, "red", "heart") +
    stat("Mana", s.mana, 12, "blue", "drop") +
    stat("Experience", s.xp, s.level * 20, "gold", "spark") +
    '</section><section class="card quest"><div class="sectionhead"><span>' +
    icon("scroll", 15) +
    " ACTIVE QUEST</span></div><h3>The Hollow Gate</h3><p>" +
    (s.campaignWon
      ? rematchProgress()
      : s.bossesDefeated >= 5
        ? "Land on Final Boss and defeat the Sovereign of Ash."
        : "Defeat five bosses to reveal the Sovereign of Ash.") +
    '</p><div class="trail">' +
    Array.from(
      { length: 5 },
      (_, i) => '<i class="' + (i < s.bossesDefeated ? "done" : "") + '"></i>',
    ).join("") +
    "</div><small>" +
    Math.min(5, s.bossesDefeated) +
    ' / 5 bosses defeated</small></section><section class="card journal"><div class="sectionhead"><span>' +
    icon("book", 15) +
    " CHRONICLE</span>" +
    btn("↗", "open:Quest journal", "mini", 'aria-label="Open chronicle"') +
    "</div>" +
    s.log
      .slice(0, 1)
      .map((l) => "<p><b>✦</b><span>" + prose(l) + "</span></p>")
      .join("") +
    "</section></aside>"
  );
}
// One label per kind of wheel, so the eyebrow says what the spin is for.
function wheelCategory() {
  if (s.phase === "creation") return "CREATION";
  if (s.phase === "road") return "ROAD";
  if (s.phase === "enemy" || s.phase === "thread") return "ENCOUNTER";
  if (s.activity === "Training" || s.activity === "Practice") return "TRAINING";
  return "REWARD";
}
const stanceEffects: Record<string, string> = {
  Balanced: "standard odds",
  Cautious: "fewer battles, advantage in vaults",
  Bold: "more battles, +4 victory gold, disadvantage in vaults",
};
// Every effect currently bending the odds, shown where the player spins.
function modifiers() {
  const list: string[] = [];
  if (s.phase === "road" && s.route !== "Balanced") list.push("Stance · " + s.route + ": " + stanceEffects[s.route]);
  if (s.weather) list.push(s.weather + " · " + (threadWheel("World Event").find((o) => o.name === s.weather)?.detail ?? ""));
  if (s.curse) list.push("Curse · Battle is more likely for " + s.curse + (s.curse === 1 ? " more spin" : " more spins"));
  if (s.friendRolls) list.push("Companion · favours you on " + s.friendRolls + (s.friendRolls === 1 ? " more eligible spin" : " more eligible spins"));
  return list.length
    ? '<ul class="modifiers" aria-label="Active effects">' + list.map((m) => "<li>" + esc(m) + "</li>").join("") + "</ul>"
    : "";
}
function wheelCard() {
  const items = wheel(s);
  return (
    '<section class="card wheelcard"><div class="wheelhead"><div class="eyebrow"><i></i> ' +
    wheelCategory() +
    " <i></i></div><h2>" +
    esc(title()) +
    "</h2><p>" +
    (s.phase === "activity" ? ({Training:"Spin to choose what to practice.", Practice:"Only your current rank or higher can land.", Prize:"Spin to claim your reward.", Armory:"Spin to find a weapon.", "Weapon mastery":"Roll your proficiency with this weapon."} as Record<string,string>)[s.activity] : s.phase === "road"
      ? "Spin to discover what waits beyond the mist."
      : s.phase === "creation"
        ? s.origin
          ? s.rolls.length
            ? "Roll " +
              (s.rolls.length + 1) +
              " · " +
              stageTitle(steps(s.rolls)[s.rolls.length], s.rolls)
            : "Roll your ancestry. Each race grants its own attribute bonuses."
          : "Weave thread " + (s.stage + 1) + " of 13 into your character."
        : s.phase === "thread"
          ? threadIntro(s.event)
          : "Let the wheel reveal your " +
            (s.phase === "loot" ? "reward." : "opponent.")) +
    '</p></div><div class="instrument"><span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span><div class="orbit"></div>' +
    dial(items, s.angle) +
    '</div><div class="controls">' +
    btn(icon("wheel", 19) + " Spin the wheel", "spin", "primary") +
    btn(
      icon("compass", 15) + " Stance: " + s.route + " ▾",
      "open:Travel stance",
      "stance",
      s.phase === "road" ? "" : "hidden",
    ) +
    '</div>' + (s.activity === 'Practice' ? trainingTrack() : '') + modifiers() + '<div class="wheelfoot"><span>' +
    icon("spark", 13) +
    " " +
    plural(items.length, "outcome") +
    "</span>" +
    btn("View probabilities ↗", "open:Probabilities", "link") +
    "</div></section>"
  );
}
function diceTray() {
  if (s.phase !== "fight" || !s.turn) return "";
  const recent = s.log.slice(0, 2).join(" ");
  const dice = Array.from(
    recent.matchAll(/D(4|6|8|10|12|20|100) \[([0-9, ]+)\]/g),
  );
  if (!dice.length) return "";
  return (
    '<div class="dice-tray" aria-label="Recent dice">' +
    dice
      .map(
        ([, sides, roll]) =>
          '<div class="die"><span>' +
          roll +
          "</span><small>D" +
          sides +
          "</small></div>",
      )
      .join("") +
    "</div>"
  );
}
function exchangePanel(showHealth = true) {
  function tile(label:string, damage:number, healthLabel:string, hp:number, max:number) {
    const health = showHealth ? '<small>' + healthLabel + '<strong>' + hp + ' / ' + max +
      '</strong></small><i aria-hidden="true"><em style="width:' + (100 * hp / max) + '%"></em></i>' : "";
    return '<div class="damage-tile"><span>' + label + '</span><b>' +
      (s.hasExchange ? damage : "—") + '</b>' + health + '</div>';
  }
  return '<section class="exchange" aria-label="Last exchange" aria-live="polite"><div class="eyebrow">LAST EXCHANGE</div><div class="damage-pair">' +
    tile("You dealt",s.lastDealt,"Enemy HP",s.enemyHp,s.enemyMax) +
    tile("You took",s.lastTaken,"Your HP",s.hp,s.maxHp) + '</div></section>';
}
function encounterCard() {
  let head = "",
    story = "",
    actions = "",
    art = "";
  if (s.phase === "fight") {
    const gifts = powers(s.rolls);
    head = s.foe;
    art = isBoss(s.foe) ? "boss" : "monster";
    story =
      heavyTurn(s)
        ? "The enemy draws back for a heavy blow. Guard to brace and counter."
        : enraged(s) ? "Your foe is enraged and presses the attack." : "Your foe advances. Choose your next move.";
    if (s.edge) story += " You have the edge: your next Strike or Cast is a critical hit.";
    story += " " + affinityText(s.foe);
    const matchup = (type: "physical" | "magic") => {
      const pct = enemyDamage(s.foe, type, 100) - 100;
      return pct ? ' <em class="chip ' + (pct > 0 ? "weak" : "resist") + '">' + (pct > 0 ? "+" : "−") + Math.abs(pct) + "%</em>" : "";
    };
    // Damage each attack deals if it lands, against this foe (a critical hit doubles it).
    const stats = attributes(s);
    const span = ([a, b]: [number, number]) => " · " + (a === b ? a : a + "–" + b);
    const powerSpan = (name: string, strength: number) => {
      const g = powerByName.get(name);
      if (!g) return "";
      const extra = g.effect === "burst" || (g.effect === "sunder" && isBoss(s.foe)) || (g.effect === "drain" && s.hp * 2 <= s.maxHp) ? g.amount : 0;
      const base = stats.magic + strength + extra;
      return span(foeDamageRange(s, "magic", base + 1, base + 12));
    };
    const cost = (control?: number) => (s.cooldown ? " · " + plural(s.cooldown, "turn") : " · " + powerCost(s, control) + " mana");
    actions =
      [
        ["strike", "Strike · physical" + span(foeDamageRange(s, "physical", stats.attack + damageBonus(s) + 1, stats.attack + damageBonus(s) + 6)), matchup("physical")],
        ...(!s.origin || s.traits[9] ? [["magic", "Cast · magic · " + castCost(s) + " mana" + span(foeDamageRange(s, "magic", stats.magic + damageBonus(s) + 1, stats.magic + damageBonus(s) + 10)), matchup("magic")]] : []),
        ...gifts.map((p, i) => ["gift-" + i, p.name + cost(p.control) + powerSpan(p.name, p.strength)]),
        ...(s.traits[9] && !gifts.some((p) => p.name === s.traits[9])
          ? [["skill", s.traits[9] + cost() + powerSpan(s.traits[9], 0)]]
          : []),
        ["guard", heavyTurn(s) ? "Guard · brace and counter" : "Guard · +4 mana"],
        ["dodge", "Dodge · 3 stamina · next hit crits"],
        ["potion", "Heal " + potionHeal(s) + " · " + plural(s.potions, "potion")],
      ]
        .map(([id, l, chip = ""]) =>
          btn(
            esc(l) + chip,
            "fight:" + id,
            id === "strike" ? "primary" : "quiet",
            (id === "magic" && s.mana < castCost(s)) ||
              ((id === "skill" || id.startsWith("gift-")) &&
                (s.cooldown > 0 ||
                  s.mana <
                    powerCost(
                      s,
                      id.startsWith("gift-")
                        ? gifts[Number(id.slice(5))]?.control
                        : undefined,
                    ))) ||
              (id === "dodge" && s.stamina < 3) ||
              (id === "potion" && !s.potions)
              ? "disabled"
              : "",
          ),
        )
        .join("");
  } else if (s.phase === "choice") {
    head = s.event;
    story = (
      {
        Encounter:
          "A lantern pilgrim waits beside a broken milepost. She offers supplies for the road.",
        Discovery: "A half-buried door carries the seal of the vanished court.",
        Merchant: "A road merchant unrolls a striped awning and lines up lamps, tonics and one relic under glass. Buy as much as your gold allows, then move on.",
        Sanctuary:
          "Warm light spills through the branches of an ancient shrine.",
        Omen:
          "A wandering star comes to rest above your palm. Luck improves vault checks and treasure odds. Challenging fate rolls D100 plus your luck and needs 45. The Curse Wheel trades mana, gold or health for moon shards, and battles grow more likely while the curse lasts.",
      } as Record<string, string>
    )[s.event];
    actions = choices(s)
      .map(([id, l]) =>
        btn(
          l,
          "choice:" + id,
          "quiet",
          (shopPrice(s, id) ?? 0) > s.gold
            ? "disabled"
            : "",
        ),
      )
      .join("");
  } else {
    head = s.phase === "dead" ? "Your chronicle ends" : "The beacon burns";
    story =
      s.phase === "dead"
        ? "The March remembers your name. Begin a new chronicle in another slot."
        : s.rematchGoal
          ? "The Sovereign of Ash falls once more at " + region(s).landmark.replace(/^The /, "the ") + ". Its embers scatter, but they will gather again."
          : s.rep >= 3
            ? "The pilgrims carry your flame to every village. The road is safe again."
            : "From " + region(s).landmark.replace(/^The /, "the ") + ", your flame lights the sleeping kingdom.";
    actions =
      s.phase === "dead"
        ? btn("Open save slots", "open:Save slots")
        : btn("Continue the journey", "continue-journey", "primary") + btn("Begin a prestige journey", "prestige", "quiet");
  }
  return (
    '<section class="card encounter' + (s.phase === "fight" ? " combat" : "") + '"><div class="eyebrow">' +
    (s.phase === "fight" ? "TURN " + (s.turn + 1) : "THE CHRONICLE") +
    "</div>" + (art ? '<div class="scene ' + art + '"></div>' : "") + "<h2>" +
    esc(head) +
    "</h2><p>" +
    esc(story) +
    '</p>' + (s.phase === "fight" ? exchangePanel() + '<div class="resources">' + stat("Mana", s.mana, 12, "blue", "drop") +
      stat("Stamina", s.stamina, 10, "gold", "leaf") + "</div>" : "") + '<div class="actions">' +
    actions +
    "</div>" +
    diceTray() +
    (s.phase === "fight" && s.turn ? '<p class="roll">' + s.log.slice(0, 2).map(prose).join("<br>") + "</p>" : "") +
    "</section>"
  );
}
function render() {
  document.body.classList.toggle("reduced", prefs.reduced);
  const prior = (document.activeElement as HTMLElement | null)?.dataset?.act;
  draw();
  // Re-rendering replaces every button, so put keyboard focus back where it was.
  if (prior && !panel.open)
    (
      app.querySelector<HTMLElement>('[data-act="' + CSS.escape(prior) + '"]:not(:disabled)') ??
      app.querySelector<HTMLElement>(".actions button:not(:disabled), [data-act=spin]")
    )?.focus();
}
function draw() {
  app.innerHTML =
    '<div class="shell"><aside class="sidebar ' +
    (drawer ? "open" : "") +
    '"><button class="brand" data-act="open:Main menu"><img src="./assets/icon.svg" alt=""><span>Wheel of<br><strong>Destiny</strong></span></button><div class="divider"></div>' +
    navGroups
      .map(
        ([group, ...links]) =>
          '<div class="navgroup"><h4>' +
          group +
          "</h4>" +
          links.map(([label, sym]) => nav(label, sym)).join("") +
          "</div>",
      )
      .join("") +
    '<div class="utilities">' +
    nav("Save slots", "save") +
    nav("Settings", "gear") +
    "</div></aside>" +
    (drawer ? btn("Close menu", "menu", "scrim") : "") +
    '<main><header class="top"><div>' +
    btn(icon("menu"), "menu", "mobile-menu", 'aria-label="Navigation"') +
    icon("compass", 15) +
    ' <span>Chronicle</span><b>›</b> <em class="here">' + (navLabels.includes(screen) ? screen : "Adventure") + '</em></div><aside><span class="money">' +
    icon("coin", 16) +
    " Gold " +
    s.gold +
    "</span><i></i>" +
    btn(
      icon(prefs.mute ? "mute" : "sound", 17),
      "mute",
      "mini",
      'aria-label="Toggle audio"',
    ) +
    btn(icon("gear", 17), "open:Settings", "mini", 'aria-label="Settings"') +
    '</aside></header><div class="content"><section class="hero"><div class="hero-text"><div class="eyebrow"><i></i> CHAPTER ' +
    region(s).roman +
    "</div><h1>" +
    region(s).name +
    "</h1><p>" +
    region(s).story +
    '</p></div><span class="maploc">' +
    icon("map", 14) +
    " " +
    region(s).landmark +
    '</span></section><div class="grid">' +
    (["creation", "road", "loot", "enemy", "thread", "activity"].includes(s.phase)
      ? wheelCard()
      : encounterCard()) +
    rail() +
    "</div></div></main></div>";
}
let catalogIndex = 0;
// Developer wheel tester: spins here never touch the save.
let devIndex = 0, devTotal = 0, devTally: Record<string, number> = {}, devLast: Outcome | undefined;
const wheelGroups = ["Character creation", "Adventure", "Evolution", "Legacy character creation"];
function wheelOptions(list: ReturnType<typeof catalog>, selected: number) {
  return wheelGroups.map((group) => '<optgroup label="' + group + '">' +
    list.map((e, i) => e.group === group ? '<option value="' + i + '" ' + (selected === i ? "selected" : "") + ">" + esc(e.name) + "</option>" : "").join("") +
    "</optgroup>").join("");
}
let referenceWheels: ReturnType<typeof catalog> | undefined;
const selectedSales = new Set<string>();
function saleTotal() {
  const items = saleItems(s).filter(item => selectedSales.has(item.name));
  return items.length + " selected · " + items.reduce((sum,item) => sum + item.price,0) + " gold";
}
let ladderPage = 0;
async function loadGlobalLadder() {
  const target = panel.querySelector<HTMLElement>("#global-standings");
  if (!target) return;
  const page=ladderPage;
  try {
    const {entries,more}=await globalRankings(page);
    target.innerHTML = (entries.map((entry,i)=>'<details><summary>' +
      (entry.portrait ? '<img class="champion-thumb" loading="lazy" src="' + esc(entry.portrait) + '" alt="Champion portrait of ' + esc(entry.name) + '">' : "") +
      row("#"+(page*25+i+1)+" · "+esc(entry.name),entry.score+" pts") + "</summary>" +
      row("Race",esc(entry.race)) + row("Level",String(entry.level)) + row("Victories",String(entry.wins)) +
      "</details>").join("") || "<p>No characters on this page yet.</p>") +
      (page ? btn("Previous","ladder-prev") : "") + (more ? btn("Next","ladder-next") : "");
  } catch { target.innerHTML = "<p>Couldn't reach the leaderboard. Your snapshots on this device are below.</p>" + btn("Try again","ladder-refresh"); }
}
function show(page: string, detail?: string, combatResult = false) {
  if (page !== "Review sale" && !(page === "Bulk sell" && screen === "Review sale")) selectedSales.clear();
  const drawerWasOpen = drawer;
  screen = page;
  drawer = false;
  if (page === "Adventure") {
    close();
    render();
    return;
  }
  // Redraw so the sidebar and breadcrumb mark this page and a phone drawer closes behind it.
  // Results skip this so the landed wheel stays visible behind them.
  if (drawerWasOpen || navLabels.includes(page)) render();
  let body = "";

  if (page === "Bulk sell" || page === "Review sale") {
    const review = page === "Review sale";
    const list = saleItems(s).filter(item => !review || selectedSales.has(item.name));
    const rows = list.map(item => {
      const label = "<span>" + esc(item.name) + "<small>" + esc(item.detail) + "</small></span><strong>" + item.price + " gold</strong>";
      return review ? '<div class="row">' + label + '</div>' :
        '<label class="row sale-item"><input type="checkbox" data-sale="' + esc(item.name) + '"' +
        (selectedSales.has(item.name) ? " checked" : "") + ">" + label + "</label>";
    }).join("");
    body = (rows || "<p>No items available to sell.</p>") + '<p id="sale-total" aria-live="polite">' + saleTotal() + "</p>" +
      (review ? btn("Confirm sale","bulk-confirm","primary") + btn("Edit selection","open:Bulk sell") :
        btn("Review sale","open:Review sale","primary",selectedSales.size ? "" : "disabled")) +
      btn("Cancel","open:Inventory");
  } else if (page === "Sell relic?" && detail && s.bag.includes(detail)) {
    body = "<p>Sell " + esc(detail) + " (" + tiers[relics.indexOf(detail)] + ") for " +
      relicSalePrice(detail) + " gold?" + (s.equipped === detail ? " Its equipped bonus will be removed." : "") + "</p>" +
      btn("Keep relic","open:Inventory","primary") + btn("Confirm sale","confirm-sale:" + detail,"quiet");
  } else if (page === "Are you sure?" && pendingConfirm) {
    body = '<p>' + esc(detail || "") + "</p>" +
      btn("Cancel", pendingConfirm.back ? "open:" + pendingConfirm.back : "close", "primary") +
      btn(esc(pendingConfirm.label), "confirm-yes", "quiet danger");
  } else if (page === "Your hero") {
    heroNext = false;
    const r = record(s.rolls);
    body =
      '<div class="reveal"><div class="eyebrow">' + esc(r.Race || s.traits[0]) + " · " + esc(r.Fate || "") + "</div><h2>" +
      esc(s.name) + "</h2><p>Your wayfarer is ready for the March.</p></div>" +
      row("Health", String(s.maxHp)) +
      row("Powers", esc(powers(s.rolls).map((p) => p.name).join(", ") || "None")) +
      weaponRow() +
      row("Weakness", esc(r.Weakness || "None")) +
      btn("Begin the March", "close", "primary") +
      btn("Add to ranking ladder", "open:Ranking ladder");
  } else if (page === "A foe appears" || page === "A guardian blocks the road") {
    body =
      '<div class="reveal"><div class="scene ' + (isBoss(s.foe) ? "boss" : "monster") + '"></div><h2>' + esc(s.foe) + "</h2><p>" +
      esc(affinityText(s.foe) || detail || s.log[0]) + "</p></div>" +
      btn("Face " + (isBoss(s.foe) ? "the guardian" : "the foe"), "close", "primary");
  } else if (detail && page !== "Wheel result") {
    body = (combatResult ? exchangePanel(false) : "") + '<p class="entry">' + prose(detail) + "</p>" + btn("Continue","close","primary");
  } else if (page === "Changelog") {
    const releases = changelog.split(/^## /m).filter(section => section.startsWith("Version ")).reverse();
    body = releases.map((section, index) => {
      const [heading, ...lines] = section.trim().split(/\r?\n/);
      const items = lines.filter(line => line.startsWith("- ")).map(line =>
        "<li>" + esc(line.slice(2)).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>") + "</li>");
      return '<details class="release-notes"' + (index === 0 ? " open" : "") + "><summary>" +
        esc(heading) + "</summary><ul>" + items.join("") + "</ul></details>";
    }).join("");
  } else if (page === "Main menu") {
    body =
      '<div class="menuland"></div><p>The Ashen Chronicle</p>' +
      btn("Continue adventure", "close", "primary") +
      btn("Characters and new journeys", "open:Save slots") +
      btn("Install or share game", "open:Install or share");
  } else if (page === "Install or share") {
    body =
      "<p>On iPhone, open the game in Safari and choose Share → Add to Home Screen. On Android, use Install app or Add to Home screen in the browser menu. Visit once online before playing offline.</p>" +
      btn("Share game link", "share");
  } else if (page === "Character") {
    body =
      '<div class="identity"><div class="portrait"></div><h2>' +
      esc(s.name) +
      "</h2></div><h3>Identity</h3>" +
      row("Title", esc(s.title)) +
      (s.prestige ? row("Prestige", "★ " + s.prestige + "<small>+" + s.prestige + " to Strength, Intelligence, Speed, Durability and Combat mastery (up to rank 15)</small>") : "") +
      (s.campaignWon && s.phase === "road" ? btn("Begin a prestige journey","prestige") : "") +
      (s.title === "Wayfarer" ? "" : row("Evolution", esc(s.title) + "<small>" +
        esc((Object.hasOwn(lineages,evolutionRace(s)) && evolutionWheel(evolutionRace(s)).find(f => f.name === s.title)?.detail) ||
        "This character has completed its evolution.") + "</small>")) +
      row("Level", String(s.level)) +
      "<h3>Combat</h3>" + weaponRow() + combatSummary() +
      Object.entries(attributes(s))
        // Created heroes show their core attributes as ranks under Origin; Attack is in the summary.
        .filter(([k]) => k !== "attack" && !(s.origin && originStats.includes(k)))
        .sort(([a], [b]) => statOrder(a) - statOrder(b))
        .map(([k, v]) => row(k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, " $1"), String(v)))
        .join("") +
      row("Stamina", s.stamina + " / 10") +
      "<h3>Origin</h3>" +
      (s.origin
        ? characterRolls(s.rolls)
            .filter(([k]) => !weaponStages.includes(k))
            .map(([k, v]) => characterRollRow(k, v, s))
            .join("") +
          (s.rolls[0] ? row("Racial advantages", racialBonus(s.rolls[0])) : "")
        : s.traits.map((t, i) => row(stages[i][0], esc(t))).join("")) +
      guide() +
      btn("Ranking ladder", "open:Ranking ladder");
  } else if (page === "Publish to the leaderboard?") {
    const entry = detail ? rankings().find((e) => e.characterId === detail) : s;
    body = entry
      ? "<p>Everyone who plays can see this entry. Publishing again updates it.</p>" +
        row("Name", esc(entry.name)) + row("Race", esc(entry.rolls[0] || entry.traits[0])) +
        row("Level", String(entry.level)) + row("Victories", String(entry.wins)) + row("Score", score(entry) + " pts") +
        (entry.campaignWon ? "<p>A champion portrait showing this hero's race, powers and weapon is published too.</p>" : "") +
        btn("Publish", "publish" + (detail ? ":" + detail : ""), "primary") + btn("Cancel", "open:Ranking ladder")
      : "<p>This snapshot is no longer on this device.</p>" + btn("Back", "open:Ranking ladder");
  } else if (page === "Ranking ladder") {
    const list = rankings();
    body =
      "<p>Induct a character to share its name, race, level, victories and score with every player. Final-boss victors also publish a champion portrait showing their race, powers and equipped weapon.</p>" +
      btn(
        list.some((x) => x.characterId === s.characterId)
          ? "Publish updated ranking"
          : "Induct into global leaderboard",
        "rank",
        "primary",
        s.phase === "creation" ? "disabled" : "",
      ) +
      "<h3>Global standings</h3>" + btn("Refresh","ladder-refresh") +
      '<div id="global-standings" aria-live="polite">Loading standings…</div><h3>Snapshots on this device</h3>' +
      (list.length
        ? list
            .map(
              (entry, i) =>
                "<details><summary>" +
                row(
                  "#" + (i + 1) + " · " + esc(entry.name),
                  score(entry) + " pts",
                ) +
                "</summary>" +
                btn("Publish this snapshot","publish-snapshot:"+entry.characterId) +
                row("Race", esc(entry.rolls[0] || entry.traits[0])) +
                row("Level", String(entry.level)) +
                (entry.origin
                  ? characterRolls(entry.rolls)
                      .map(([k, v]) => characterRollRow(k,v,entry))
                      .join("")
                  : row("Class", esc(entry.traits[2]))) +
                "</details>",
            )
            .join("")
        : "<p>No characters ranked yet.</p>");
  } else if (page === "Inventory" || page === "Equipment") {
    body =
      btn(
        page === "Inventory" ? "View equipment" : "View inventory",
        "open:" + (page === "Inventory" ? "Equipment" : "Inventory"),
      ) +
      btn("Bulk sell","open:Bulk sell","quiet",saleItems(s).length ? "" : "disabled") +
      combatSummary() + '<h3>Weapons</h3>' +
      (s.traits[7] ? [{name:s.traits[7],mastery:s.weaponMastery}, ...s.reserveWeapons].map(w => {
        const active = w.name === s.traits[7];
        const mastery = w.name === "Unarmed" ? Number(record(s.rolls)["Fist mastery"] || 0) : w.mastery;
        const scale = w.name === "Unarmed" ? "Fist mastery" : "Weapon mastery";
        const weapon = weaponByName.get(w.name);
        const traits = [...s.traits];
        traits[7] = w.name;
        const preview = attributes({...s,traits,weaponMastery:w.mastery});
        return '<div class="row weapon-row"><span>' + esc(w.name) + '<small>' + scale + ' · ' +
          (mastery ? esc(rankNames(scale)[mastery-1]) + ' · ' : '') + mastery + '/15</small><small>' +
          (weapon ? '+' + weapon.bonus + ' ' + weapon.stat + ' · ' : '') +
          'Attack ' + preview.attack + ' · Strike ' + strikeRange(preview.attack) + '</small></span>' +
          (active ? '<strong>Equipped</strong>' : btn("Equip","wield:" + w.name,"quiet",
            s.activity === "Weapon mastery" || s.training === "Weapon mastery" ? "disabled" : "")) +
          (weapon ? btn("Sell · " + weaponSalePrice(mastery) + " gold","sell-weapon:" + w.name,"quiet",
            active && (s.training === "Weapon mastery" || s.activity === "Weapon mastery") ? "disabled" : "") : "") + "</div>";
      }).join("") : "<p>No weapon acquired yet.</p>") +
      row("Armor", esc(s.traits[8] || "Unbound")) +
      row("Gold", String(s.gold)) +
      row("Healing potions", String(s.potions)) +
      row("Moon shards", String(s.shards)) +
      btn(
        "Craft potion · 2 shards",
        "craft",
        "quiet",
        s.shards < 2 ? "disabled" : "",
      ) +
      btn(
        s.enchanted ? "Weapon enchanted" : "Enchant weapon · +3 damage · 4 shards",
        "enchant",
        "quiet",
        s.enchanted || s.shards < 4 ? "disabled" : "",
      ) +
      (s.origin ? "" : row("Matched arms", setBonus(s) ? "+1 attack" : "Inactive")) +
      row("Equipped relic", esc(s.equipped || "None")) +
      s.bag
        .map(
          (n) =>
            '<div class="row"><span>' +
            esc(n) +
            "<small>" +
            esc(relicDescription(n,s)) +
            "</small></span>" +
            btn(
              s.equipped === n ? "Equipped" : "Equip",
              "equip:" + n,
              "quiet",
              s.equipped === n || s.level < requiredLevel(n) ? "disabled" : "",
            ) +
            btn("Sell · " + relicSalePrice(n), "sell:" + n) +
            "</div>",
        )
        .join("") +
      btn(
        "Temper weapon · +1 damage · " + temperCost(s) + " gold",
        "upgrade",
        "quiet",
        s.gold < temperCost(s) ? "disabled" : "",
      ) +
      "<p>Tempering adds 1 damage each time and costs 5 gold more than the last. Enchanting adds 3 damage once. Both apply to strikes and basic casts and carry over when you switch weapons. Current temper bonus +" +
      s.upgrades +
      ".</p>";
  } else if (page === "Travel stance") {
    body =
      "<p>Your stance changes battle odds and vault checks.</p>" +
      routeNames
        .map((r) =>
          btn(
            r + " · " + stanceEffects[r],
            "route:" + r,
            s.route === r ? "primary" : "quiet",
          ),
        )
        .join("");
  } else if (page === "Wheel library") {
    const list = referenceWheels ??= catalog(),
      entry = list[catalogIndex];
    body =
      '<label>Browse wheels<select id="wheel-list">' + wheelOptions(list, catalogIndex) + "</select></label><p>" +
      entry.choices.length +
      " choices · Reference odds. Your fate, equipment and progress can change live odds.</p>" +
      spans(entry.choices)
        .map((x) =>
          row(
            esc(x.item.label || x.item.name) +
              "<small>" +
              esc(x.item.detail) +
              "</small>",
            Number(x.percent.toFixed(2)) + "%",
          ),
        )
        .join("");
  } else if (page === "Developer tools") {
    if (!devUnlocked()) body = "<p>Developer options are locked. Unlock them in Settings.</p>";
    else {
      const list = referenceWheels ??= catalog(), items = spans(list[devIndex].choices);
      const count = (name: string) => devTally[name] || 0;
      body = '<label>Wheel<select id="dev-wheel">' + wheelOptions(list, devIndex) + "</select></label>" +
        "<p>Spins here never change your save. " + devTotal + " spins on this wheel.</p>" +
        btn("Spin", "dev-spin:1", "primary") + btn("Spin ×10", "dev-spin:10", "quiet") + btn("Spin ×100", "dev-spin:100", "quiet") + btn("Clear tally", "dev-clear", "quiet") +
        (devLast ? '<div class="reveal ' + (devLast.rarity === "Common" ? "" : devLast.rarity.toLowerCase()) + '">' +
          (weaponPicture(devLast.name) || '<div class="resultstar">' + icon("star", 48) + "</div>") +
          "<h2>" + esc(devLast.label || devLast.name) + "</h2><p>" + prose(devLast.detail) + "</p></div>" : "") +
        items.map((x) => row(esc(x.item.label || x.item.name) + "<small>expected " + Number(x.percent.toFixed(2)) + "%</small>",
          count(x.item.name) + (devTotal ? " · " + ((100 * count(x.item.name)) / devTotal).toFixed(1) + "%" : ""))).join("");
    }
  } else if (page === "Probabilities") {
    body = spans(wheel(s))
      .map((x) =>
        row(
          icon(x.item.icon, 15) +
            " " +
            esc(x.item.label || x.item.name) +
            "<small>" +
            esc(x.item.detail) +
            "</small>",
          Number(x.percent.toFixed(2)) + "%",
        ),
      )
      .join("");
  } else if (page === "Choose a boon") {
    body = "<p>Take one permanent boon into prestige " + (s.prestige + 1) + ". It stays with every later prestige journey.</p>" +
      (s.boons.length ? "<p>Your boons so far: " + s.boons.join(", ") + ".</p>" : "") +
      boonOffer(s).map(([name, text]) => '<div class="row"><span>' + name + "<small>" + text + "</small></span>" + btn("Take it", "prestige-boon:" + name, "quiet") + "</div>").join("") +
      btn("Cancel", "close");
  } else if (page === "Skill tree") {
    body =
      "<p>" +
      (s.skill === 1 ? "1 skill point" : s.skill + " skill points") +
      " available. You gain one point each level.</p>" +
      ([
        ["power", "Blademastery", "+1 Attack and Magic per level"],
        ["luck", "Star reading", "+1 luck per level for vaults and rarer relics"],
        ["wards", "Iron ward", "+1 armor per level against every blow"],
      ] as const)
        .map(
          ([k, n, desc]) =>
            '<div class="row"><span>' +
            n + " · level " + s[k] +
            "<small>" +
            desc +
            "</small></span>" +
            btn("Train +1", "train:" + k, "quiet", s.skill ? "" : "disabled") +
            "</div>",
        )
        .join("") +
      "<h3>Perks</h3>" +
      perks.map((p) => row(p.name + " · " + (s[p.skill] >= p.at ? "unlocked" : "at " + p.at + " points") + "<small>" + p.text + "</small>", "")).join("");
  } else if (page === "World map") {
    body =
      regions
        .map((r, i) =>
          row(
            "Chapter " +
              r.roman +
              " · " +
              r.name +
              "<small>" +
              r.landmark +
              "</small>",
            i < s.region ? "Cleared" : i === s.region ? "Here" : "Unexplored",
          ),
        )
        .join("");
  } else if (page === "Quest journal") {
    body =
      "<h3>The Ember Seals</h3><p>" +
      region(s).clue +
      (s.campaignWon ? " " + rematchProgress() + "</p>" : s.bossesDefeated>=5?" The Sovereign of Ash awaits on the road wheel.</p>":" Explore four paths to reach its guardian.</p>") +
      row("Bosses defeated", String(Math.min(5, s.bossesDefeated)) + " / 5") +
      row(
        "Final Boss",
        s.campaignWon
          ? rematchProgress()
          : s.bossesDefeated >= 5
            ? "On the road wheel"
            : "Locked",
      ) +
      row("World event", esc(s.weather || "Quiet skies")) +
      row("Side contract", esc(s.quest || "None accepted")) +
      row("Contracts fulfilled", String(s.questsDone)) +
      row("Pilgrims aided", String(s.rep)) +
      "<h3>Chronicle</h3>" +
      s.log.map((l) => '<p class="entry">' + prose(l) + "</p>").join("");
  } else if (page === "Achievements") {
    body = achievements(s)
      .map((a) => row(a.name + "<small>" + esc(a.how) + "</small>", a.earned ? "Earned" : "Locked"))
      .join("");
  } else if (page === "Bestiary") {
    const known = new Set([...regions.flatMap((r) => [...roadEnemies(r.enemy), r.boss]), "Keeper of Teeth", finalBoss]);
    body = "<p>" + s.visited.length + " of " + known.size + " creatures recorded.</p>" + (s.visited.length
      ? s.visited
          .map((n) => '<div class="row beast"><span>' + icon(isBoss(n) ? "shield" : "swords", 18) + esc(n) + "<small>" +
            esc(n === finalBoss ? "Final boss" : isBoss(n) ? "Guardian" : affinityText(n) || "Road foe") + "</small></span></div>")
          .join("")
      : "<p>Face a creature in combat to record it here.</p>");
  } else if (page === "Settings") {
    body =
      "<h3>Combat difficulty</h3>" + row("Current mode",s.difficulty) +
      "<p>Easy uses the original enemy scaling. Hard gives enemies more health and stronger attacks. Brutal increases both further as you adventure.</p>" +
      modes.map(mode=>btn(mode,"difficulty:"+mode,mode===s.difficulty?"primary":"quiet",
        'aria-pressed="' + (mode===s.difficulty) + '"' + (s.phase==="fight"?" disabled":""))).join("") +
      (s.phase==="fight"?"<p>You can switch modes between fights.</p>":"") +
      "<p>Audio starts after your first interaction.</p>" +
      (["music", "sfx", "ui", "duration"] as const)
        .map(
          (k, i) =>
            "<label>" +
            [
              "Ambient music",
              "Sound effects",
              "Interface sounds",
              "Spin duration (seconds)",
            ][i] +
            '<input type="range" data-pref="' +
            k +
            '" min="' +
            (k === "duration" ? 0.3 : 0) +
            '" max="' +
            (k === "duration" ? 5 : 1) +
            '" step="0.05" value="' +
            prefs[k] +
            '"></label>',
        )
        .join("") +
      '<label><input type="checkbox" data-pref="reduced" ' +
      (prefs.reduced ? "checked" : "") +
      "> Reduce motion</label>" +
      '<label class="check"><input type="checkbox" data-pref="quick" ' +
      (prefs.quick ? "checked" : "") +
      "> Quick results<small>Ordinary results and road stops that open their own choices appear as a short message instead of a window. Rare finds, weapons, ranks, character creation and fights still open one. On by default.</small></label>" +
      '<details class="dev"><summary>Developer options</summary>' +
      (devUnlocked()
        ? "<p>Unlocked on this device.</p>" + btn("Open wheel tester", "open:Developer tools", "primary") + btn("Lock developer options", "dev-lock", "quiet")
        : '<label>Password<input id="dev-password" type="password" autocomplete="off"></label>' + btn("Unlock", "dev-unlock", "quiet")) +
      "</details>";
  } else if (page === "Save slots") {
    body =
      "<p>Progress saves after every action. Each slot holds one chronicle.</p>" +
      [1, 2, 3]
        .map((i) => {
          let n = "Empty slot";
          try {
            const a = read(i, localStorage, false);
            if (a) n = esc(a.name) + " · Level " + a.level;
          } catch {
            n = "Damaged snapshot";
          }
          return (
            '<div class="row"><span>Slot ' +
            i +
            "<small>" +
            n +
            "</small></span>" +
            btn(
              i === slot ? "Active" : n === "Empty slot" ? "Create" : "Load",
              "slot:" + i,
              "quiet",
              i === slot ? "disabled" : "",
            ) +
            "</div>"
          );
        })
        .join("") +
      btn("Save now", "manual") +
      btn("Export save", "export") +
      '<label class="file">Import save <input type="file" accept=".json,application/json" id="import"></label>' +
      (location.origin ===
      "https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site"
        ? "<p>Use Export and Import to move a character between devices.</p>"
        : '<h3>Cloud synchronization</h3><p>Link this slot on two devices using the same private sync code. Use the same slot number on each device.</p><input id="code" aria-label="Private sync code" placeholder="Private sync code" value="' +
          esc(localStorage.getItem("sync-code-" + slot) || "") +
          '">' +
          btn("Create cloud copy", "cloud:create") +
          btn("Load cloud copy", "cloud:load") +
          btn("Disconnect", "cloud:off")) +
      '<section class="danger-zone"><h3>Start over</h3><p>Erase ' +
      (broken ? "the damaged save" : esc(s.name)) + " in slot " + slot + " and create a new character.</p>" +
      btn("New journey in this slot", "restart", "quiet danger") +
      "</section>";
  } else if (page === "New character") {
    body =
      '<label>Character name<input id="name" maxlength="28" value="Rowan"></label><label class="check"><input id="hard" type="checkbox"> Permadeath<small>Defeat ends this chronicle for good. Without it, the lantern keeper revives you for half your gold.</small></label>' +
      btn("Begin the creation wheels", "create", "primary");
  } else if (page === "Wheel result") {
    const adjustment = lastAdjustment();
    const adjusted = s.lastRank > 0 && adjustment.changes.length > 0;
    const rank = adjusted ? adjustment.value : s.lastRank;
    const rarity = s.lastRank ? rankTier(rank) : "";
    const help = s.lastRank ? attributeEffect(s.lastStage,s.origin) : "";
    const tier = relics.includes(s.last) ? tiers[relics.indexOf(s.last)] : "";
    // Rare and better outcomes take their rarity colour; ordinary results stay plain.
    const accent = tier || (lastRarity === "Common" ? "" : lastRarity);
    body =
      '<div class="reveal ' +
      accent.toLowerCase() +
      '">' +
      (tier
        ? '<div class="eyebrow">' +
          tier.toUpperCase() +
          " RELIC</div>"
        : "") +
      (weaponPicture(s.last) || '<div class="resultstar">' + icon("star", 48) + '</div>') +
      (rarity ? '<div class="rank-label rank-' + rarity + '">' + rarity + '</div>' : '') +
      (rarity ? '<h2 class="rank-' + rarity + '">' : '<h2>') +
      esc(adjusted ? rankTitle(s.lastStage, adjustment.value) : s.last) +
      "</h2>" + (adjusted ? rankMeter(adjustment.value,true) + rankBreakdown(adjustment) : rankMeter(s.lastRank)) + "<p>" +
      (s.lastStage === "Weakness" ? esc(weaknessDescription(record(s.rolls).Weakness)) : prose(adjusted ? detail ?? "" : detail ?? s.log[0])) +
      "</p>" + (help ? "<p>" + esc(help) + "</p>" : "") + "</div>" +
      (heroNext ? btn("Meet your hero", "open:Your hero", "primary") : btn("Continue", "close", "primary"));
  }
  panel.innerHTML =
    '<div class="modalhead"><span class="eyebrow">THE ASHEN CHRONICLE</span>' +
    '<span class="wallet">Gold ' + s.gold + "</span>" +
    btn("×", "close", "mini", 'aria-label="Close dialog"') +
    '</div><h2 class="modaltitle">' +
    esc(page) +
    "</h2>" +
    body;
  // Name the dialog after the outcome so screen readers announce it, and start on the main action.
  const outcome = panel.querySelector(".reveal h2");
  outcome?.setAttribute("id", "outcome-title");
  panel.setAttribute("aria-labelledby", outcome ? "outcome-title" : "modal-title");
  panel.querySelector(".modaltitle")?.setAttribute("id", "modal-title");
  if (!panel.open) panel.showModal();
  if (outcome || pendingConfirm) panel.querySelector<HTMLElement>(".primary")?.focus();
  if (page === "Ranking ladder") void loadGlobalLadder();
  panel.scrollTop = 0;
}
// Space spins the wheel when no dialog or text field has the keyboard.
document.addEventListener("keydown", (e) => {
  if (e.key !== " " || panel.open || e.repeat) return;
  const t = e.target as HTMLElement;
  if (t.closest("input, textarea, select, button, [contenteditable]")) return;
  const spinButton = app.querySelector<HTMLButtonElement>("[data-act=spin]:not(:disabled)");
  if (!spinButton) return;
  e.preventDefault();
  spinButton.click();
});
function close() {
  panel.close();
  screen = "";
  drawer = false;
}
async function revealModifiers(items: ReturnType<typeof wheel>, rotor: SVGGElement, rotation: number) {
  const adjustment = lastAdjustment();
  if (!s.lastRank || !adjustment.changes.length) return;
  const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
  let wedges = spans(items);
  const bounded = (value: number) => Math.max(1, Math.min(15,value));
  // A training wheel excludes lower rolls, but a penalty may still reach those ranks.
  if (adjustment.changes.some(c => !items.some(item => +item.name === bounded(c.value)))) {
    const scale = originChoices(s.lastStage, s.rolls);
    wedges = spans(scale);
    const base = wedges[s.lastRank - 1];
    rotation = landing(base.start, base.end);
    rotor.closest("svg")!.outerHTML = dial(scale, rotation);
    rotor = document.querySelector<SVGGElement>("#rotor")!;
    rotor.getBoundingClientRect();
  }
  const mid = (value: number) => {
    const wedge = wedges.find(w => +w.item.name === bounded(value))!;
    return (wedge.start + wedge.end) / 2;
  };
  let previous = adjustment.base;
  const status = document.createElement("div");
  status.className = "modifier-reveal";
  status.setAttribute("role","status");
  rotor.closest(".instrument")!.append(status);
  const display = (source: string, value: number) => {
    status.innerHTML = '<small>' + esc(source) + '</small><strong class="rank-' + rankTier(value) + '">' + esc(rankTitle(s.lastStage,value)) +
      ' · ' + value + '</strong>';
  };
  display("Original roll", previous);
  if (!prefs.reduced) await pause(850);
  for (const change of adjustment.changes) {
    const label = change.source + " " + signed(change.amount) + " " + s.lastStage;
    display(label, previous);
    while (previous !== change.value) {
      const next = previous + Math.sign(change.value - previous);
      rotation += mid(previous) - mid(next);
      rotor.style.transition = prefs.reduced ? "none" : "transform 240ms ease-in-out";
      rotor.style.transform = "rotate(" + rotation + "deg)";
      display(label, next);
      previous = next;
      if (!prefs.reduced) await pause(290);
    }
    if (!prefs.reduced) await pause(420);
  }
  status.remove();
}
async function spin() {
  if (busy || broken) return;
  busy = true;
  const items = wheel(s),
    chosen = select(items),
    target = landing(chosen.start, chosen.end, Math.random),
    prev = s.angle;
  const rotation = prev + 1080 + ((target - (prev % 360) + 360) % 360);
  const duration = prefs.reduced ? 0 : prefs.duration;
  try {
    const phaseBefore = s.phase,
      wasCreating = phaseBefore === "creation";
    const description = resolve(s, chosen.item.name);
    lastRarity = chosen.item.rarity;
    s.angle = target;
    persist();
    const rotor = document.querySelector<SVGGElement>("#rotor")!;
    app
      .querySelectorAll<HTMLButtonElement>("button")
      .forEach((b) => (b.disabled = true));
    const action = app.querySelector<HTMLButtonElement>("[data-act=spin]")!;
    action.textContent = "The wheel turns…";
    rotor.style.transition =
      "transform " + duration + "s cubic-bezier(.32,.02,.12,1)";
    rotor.style.transform = "rotate(" + rotation + "deg)";
    document.body.classList.add("spinning");
    let tick = 0;
    const ticker = setInterval(() => tone(340 + (tick++ % 3) * 70, 0.035), 130);
    await new Promise((r) => setTimeout(r, duration * 1000 + 30));
    clearInterval(ticker);
    tone(660, 0.35);
    if (["Legendary", "Mythic", "Divine"].includes(chosen.item.rarity)) {
      tone(880, 0.7);
      tone(1108, 0.9);
    }
    // Hold on the landed wedge so the player sees where the pointer stopped.
    const won = rotor.children[items.indexOf(chosen.item)];
    won?.classList.add("won");
    rotor.classList.add("landed");
    if (!prefs.reduced) await new Promise((r) => setTimeout(r, 750));
    won?.classList.remove("won");
    rotor.classList.remove("landed");
    await revealModifiers(items, rotor, rotation);
    // The last creation roll gets its own result first; its button then opens the hero summary.
    heroNext = wasCreating && s.phase !== "creation";
    const page = phaseBefore !== "fight" && s.phase === "fight"
        ? isBoss(s.foe) ? "A guardian blocks the road" : "A foe appears"
        : "Wheel result";
    // Battle only leads to the enemy wheel, so turn that wheel straight away.
    if (phaseBefore === "road" && s.phase === "enemy") battleChain = true;
    else if (page === "Wheel result" && prefs.quick && !heroNext && phaseBefore !== "creation" && (plainResult() || (phaseBefore === "road" && s.phase === "choice"))) {
      render();
      flash(s.last + (description ? " · " + description : ""));
    } else {
      // Keep the gold in the top bar current behind the popup (a full render would rebuild the wheel that just landed).
      const money = app.querySelector(".money");
      if (money?.lastChild) money.lastChild.textContent = " Gold " + s.gold;
      show(page, description);
    }
  } finally {
    busy = false;
    document.body.classList.remove("spinning");
  }
  if (battleChain) {
    battleChain = false;
    render();
    flash("Battle! The enemy wheel turns.");
    if (!prefs.reduced) await new Promise((r) => setTimeout(r, 500));
    await spin();
  }
}
let battleChain = false,
  heroNext = false;
// A result with no rarity, relic or rank to celebrate; the quick setting shows it as a toast. Weapons always get their picture, and creation rolls always open their window. A road stop that opens its own choice card skips the popup too, since the card says the same thing.
function plainResult() {
  return !s.lastRank && !relics.includes(s.last) && !weaponPicture(s.last) && (!lastRarity || lastRarity === "Common");
}
let targetSlot = 1,
  replacing = false;
async function act(a: string) {
  if (busy) return;
  const [cmd, arg] = a.split(":");
  let feedback: AdventureNotice | void = undefined;
  let shortMessage = "";
  if (cmd === "share") {
    const url =
      location.hostname === "localhost" || location.hostname === "127.0.0.1"
        ? "https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site/"
        : new URL("./", location.href).href;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Wheel of Destiny", url });
      } catch (e) {
        if (!(e instanceof Error && e.name === "AbortError")) throw e;
      }
    } else {
      await navigator.clipboard.writeText(url);
      flash("Game link copied.");
    }
    return;
  }
  if (cmd === "ladder-refresh" || cmd === "ladder-next" || cmd === "ladder-prev") {
    ladderPage=Math.max(0,ladderPage+(cmd==="ladder-next"?1:cmd==="ladder-prev"?-1:0));
    show("Ranking ladder");
    return;
  }
  // Publishing is public, so the player sees the exact entry first.
  if (cmd === "rank" || cmd === "publish-snapshot") {
    show("Publish to the leaderboard?", cmd === "rank" ? "" : arg);
    return;
  }
  if (cmd === "publish") {
    const entry=!arg ? s : rankings().find(e=>e.characterId===arg);
    if (!entry) throw Error("Snapshot unavailable.");
    if (!arg) await lock("ladder", () => register(entry));
    try { await publishCharacter(entry); }
    catch { show("Ranking ladder"); flash("Couldn't reach the leaderboard. The character is saved on this device; publish its snapshot later."); return; }
    ladderPage=0;
    show("Ranking ladder");
    flash("Character inducted into the global leaderboard.");
    return;
  }
  if (cmd === "spin") {
    await spin();
    return;
  }
  tone(285, 0.045, "ui");
  if (cmd === "open") {
    show(arg);
    return;
  }
  if (cmd === "close") {
    close();
    render();
    return;
  }
  if (cmd === "confirm-yes") {
    const pending = pendingConfirm;
    pendingConfirm = null;
    if (!pending) return;
    screen = pending.back;
    await pending.run();
    return;
  }
  if (cmd === "menu") {
    drawer = !drawer;
    render();
    return;
  }
  if (cmd === "mute") {
    prefs.mute = !prefs.mute;
    storePrefs();
    render();
    return;
  }
  if (cmd === "restart") {
    askFirst(
      "This erases " + s.name + " (level " + s.level + ") from slot " + slot +
        ". Export the save first if you want to keep a copy.",
      "Erase and start over",
      () => {
        targetSlot = slot;
        replacing = true;
        show("New character");
      },
    );
    return;
  }
  if (cmd === "slot") {
    replacing = false;
    targetSlot = Number(arg);
    const other = read(targetSlot);
    if (!other) {
      show("New character");
      return;
    }
    slot = targetSlot;
    s = other;
    broken = false;
    rememberSlot();
    localStorage.setItem("fate-slot", arg);
    close();
    render();
    void refreshCloud();
    return;
  }
  if (cmd === "create") {
    const name = panel.querySelector<HTMLInputElement>("#name")!.value.trim();
    if (!name) throw Error("Enter a character name.");
    if (!replacing && read(targetSlot)) throw Error("This slot is occupied.");
    slot = targetSlot;
    replacing = false;
    s = fresh(name, true);
    s.permadeath = panel.querySelector<HTMLInputElement>("#hard")!.checked;
    broken = false;
    close();
  } else if (cmd === "export") {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(s, null, 2)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "destiny-slot-" + slot + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  } else if (cmd === "cloud") {
    const k = "sync-code-" + slot,
      r = "sync-rev-" + slot;
    if (arg === "off") {
      localStorage.removeItem(k);
      localStorage.removeItem(r);
      localStorage.removeItem("cloud-dirty-" + slot);
      show(screen);
      return;
    }
    await syncChain;
    const code =
      arg === "create"
        ? newCode()
        : panel.querySelector<HTMLInputElement>("#code")!.value.trim();
    const link = async () => {
      const record =
        arg === "create"
          ? await remote(code, slot, s, 0)
          : await remote(code, slot);
      if (!record) throw Error("No cloud save found for this code and slot.");
      s = record.state;
      broken = false;
      save(slot, s);
      rememberSlot();
      localStorage.setItem(k, code);
      localStorage.setItem(r, String(record.revision));
      localStorage.removeItem("cloud-dirty-" + slot);
      show(screen);
      render();
      flash("Cloud slot linked. Keep the private sync code safe.");
    };
    if (arg === "load")
      askFirst(
        "Replace " + s.name + " in slot " + slot + " with the cloud copy?",
        "Replace with cloud copy",
        link,
      );
    else await link();
    return;
  } else if (broken)
    throw Error("Recover this slot by importing a valid save.");
  else if (cmd === "route") {
    s.route = arg as Route;
    close();
  } else if (cmd === "fight") {
    feedback = fight(s, arg);
    if (!feedback && arg === "dodge") shortMessage = s.log.find(line => line.startsWith("Dodge check ")) || "";
    tone(176, 0.05);
    tone(s.phase === "fight" ? 135 : 570, 0.24);
  } else if (cmd === "choice") {
    feedback = choose(s, arg);
  } else if (cmd === "bulk-confirm" && screen === "Review sale") {
    bulkSell(s,[...selectedSales]);
    selectedSales.clear();
    screen = "Inventory";
  } else if (cmd === "wield") {
    equipOwnedWeapon(s,arg);
  } else if (cmd === "sell" && confirmRelicSale(arg)) {
    show("Sell relic?",arg);
    return;
  } else if (cmd === "confirm-sale" && screen === "Sell relic?") {
    manage(s,"sell",arg);
    screen = "Inventory";
  } else if (["equip", "sell-weapon", "sell", "upgrade", "craft", "enchant"].includes(cmd)) {
    const before = damageBonus(s);
    manage(s, cmd, arg);
    // Say what a swap did, since a higher-tier relic can still lose damage by dropping an affix such as Bloodbound.
    if (cmd === "equip" && damageBonus(s) !== before)
      flash(arg + " equipped · bonus damage +" + before + " → +" + damageBonus(s) + (damageBonus(s) < before ? " (the old relic's affix or set bonus counted for more)" : ""));
  } else if (cmd === "train") {
    train(s, arg);
  } else if (cmd === "difficulty") {
    changeDifficulty(s,arg);
  } else if (cmd === "continue-journey") {
    continueJourney(s);
  } else if (cmd === "prestige") {
    if (s.phase !== "ending" && !(s.campaignWon && s.phase === "road")) return;
    show("Choose a boon");
    return;
  } else if (cmd === "prestige-boon") {
    if (s.phase !== "ending" && !(s.campaignWon && s.phase === "road")) return;
    askFirst(
      "A prestige journey starts " + s.name + " again at level 1 with a new character roll. Level, gold, items, relics and ranks reset. " +
        "Your name, difficulty, Permadeath choice, achievements and bestiary carry over. Prestige " + (s.prestige + 1) + " adds +" + (s.prestige + 1) +
          " to your five starting attributes (up to rank 15), unlocks the Celestial race and grants the boon " + arg + ".",
      "Begin prestige journey " + (s.prestige + 1),
      () => {
        s = prestigeHero(s, arg);
        screen = "";
        close();
        persist();
        render();
      },
    );
    return;
  } else if (cmd === "dev-unlock") {
    try {
      if (await checkDevPassword(panel.querySelector<HTMLInputElement>("#dev-password")?.value ?? "")) {
        localStorage.setItem("fate-dev", devHash);
        show("Settings");
        flash("Developer options unlocked.");
      } else flash("Wrong password.");
    } catch { flash("Unlocking needs a secure (https) address."); }
    return;
  } else if (cmd === "dev-lock") {
    localStorage.removeItem("fate-dev");
    show("Settings");
    return;
  } else if (cmd === "dev-spin" || cmd === "dev-clear") {
    if (!devUnlocked()) return;
    if (cmd === "dev-clear") { devTotal = 0; devTally = {}; devLast = undefined; }
    else for (let i = 0; i < Number(arg); i++) {
      devLast = select((referenceWheels ??= catalog())[devIndex].choices).item;
      devTally[devLast.name] = (devTally[devLast.name] || 0) + 1;
      devTotal++;
    }
    show("Developer tools");
    return;
  } else if (cmd === "manual") flash("Adventure saved in slot " + slot + ".");
  else return;
  persist();
  render();
  if (feedback?.brief) flash(feedback.title + ". " + feedback.detail);
  else if (feedback) show(feedback.title,feedback.detail,cmd === "fight");
  else if (screen) show(screen);
  else if (shortMessage) flash(shortMessage);
  if (cmd === "fight" && !prefs.reduced)
    document.querySelector(".roll")?.animate(
      [
        { opacity: 0.1, transform: "translateY(-8px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 340 },
    );
}
document.addEventListener("click", (e) => {
  const sector = (e.target as Element).closest("#rotor .slice");
  if (sector && !busy) {
    const caption = sector.querySelector("title")!.textContent!;
    const index = Array.from(sector.parentElement!.children).indexOf(sector);
    const detail = wheel(s)[index]?.detail;
    flash(detail ? caption + " · " + detail : caption);
    return;
  }
  const button = (e.target as Element).closest<HTMLElement>("[data-act]");
  if (!button || busy) return;
  const action = button.dataset.act!;
  if (acting) return;
  const cmd = action.split(":")[0];
  if (["open", "close", "menu", "mute", "share", "export", "restart"].includes(cmd)) {
    void act(action).catch((e) => flash(problem(e)));
    return;
  }
  const target = cmd === "create" ? targetSlot : cmd === "slot" ? Number(action.split(":")[1]) : slot;
  acting = true;
  app.setAttribute("aria-busy", "true");
  void lock("slot-" + target, async () => {
    if (target === slot && cmd !== "slot") checkSnapshot();
    await act(action);
  }).catch((e) => flash(problem(e))).finally(() => { acting = false; app.removeAttribute("aria-busy"); });
});
panel.addEventListener("close", () => {
  screen = "";
  pendingConfirm = null;
  render();
  // The button that opened the dialog was re-rendered, so hand focus to the next action.
  if (document.activeElement === document.body)
    app.querySelector<HTMLElement>(".actions button:not(:disabled), [data-act=spin]")?.focus();
});
document.addEventListener("change", async (e) => {
  const el = e.target as HTMLInputElement;
  try {
    if (screen === "Bulk sell" && el.dataset.sale) {
      if (el.checked) selectedSales.add(el.dataset.sale);
      else selectedSales.delete(el.dataset.sale);
      panel.querySelector("#sale-total")!.textContent = saleTotal();
      panel.querySelector<HTMLButtonElement>('[data-act="open:Review sale"]')!.disabled = !selectedSales.size;
      return;
    }
    if (el.id === "dev-wheel") {
      devIndex = Number(el.value); devTotal = 0; devTally = {}; devLast = undefined;
      show("Developer tools");
      return;
    }
    if (el.id === "wheel-list") {
      catalogIndex = Number(el.value);
      show("Wheel library");
      return;
    }
    if (el.dataset.pref) {
      const k = el.dataset.pref as keyof typeof prefs;
      Object.assign(prefs, {
        [k]: el.type === "checkbox" ? el.checked : Number(el.value),
      });
      storePrefs();
      render();
    }
    if (el.id === "import" && el.files?.[0]) {
      if (el.files[0].size > 60000) throw Error("Save file too large.");
      if (acting || busy) return;
      const file = el.files[0];
      acting = true;
      try {
        await lock("slot-" + slot, async () => {
          const next = validate(JSON.parse(await file.text()));
          checkSnapshot();
          askFirst(
            "Replace " + (broken ? "the damaged save" : s.name) + " in slot " + slot +
              " with the imported " + next.name + " (level " + next.level + ")?",
            "Replace with import",
            () => {
              s = next;
              broken = false;
              persist();
              close();
              render();
              flash("Save imported.");
            },
          );
        });
      } finally {
        acting = false;
      }
    }
  } catch (e) {
    flash(problem(e));
  }
});
async function refreshCloud() {
  const id = slot;
  if (!localStorage.getItem("sync-code-" + id)) return;
  await lock("slot-" + id, async () => {
    if (slot !== id) return;
    checkSnapshot();
    await pullCloud();
  }).catch((e) => flash(problem(e)));
}
async function start() {
  await lock("slot-" + slot, () => {
    try {
      const loaded = read(slot);
      s = loaded ?? fresh();
      if (!loaded) save(slot, s);
      rememberSlot();
    } catch (e) {
      broken = true;
      flash(problem(e));
    }
    snapshot = localStorage.getItem(key(slot));
  });

  render();
  if (new URLSearchParams(location.search).get("view") === "race") {
    if (broken || !s.origin || s.phase !== "creation" || s.rolls.length) {
      const empty = [1, 2, 3].find(
        (id) => localStorage.getItem(key(id)) === null,
      );
      if (empty) {
        targetSlot = empty;
        replacing = false;
        show("New character");
      } else {
        show("Save slots");
        flash(
          "All three slots are occupied. Choose a chronicle to continue or export.",
        );
      }
    }
    const cleanUrl = new URL(location.href);
    cleanUrl.searchParams.delete("view");
    history.replaceState(null, "", cleanUrl);
  }
  document.addEventListener("pointerdown", ambient, { once: true });
  void refreshCloud();
  window.addEventListener("online", refreshCloud);
  if ("serviceWorker" in navigator && import.meta.env.PROD)
    // Some hosts (such as embedded previews) refuse service workers; play still works, so say so plainly.
    void watchUpdates().catch(() => flash("Offline play isn't available here. Your progress still saves on this device."));
}
void start().catch((error) => {
  app.textContent = window.isSecureContext ? String(error) : "Open the HTTPS game link to play and save securely.";
});
