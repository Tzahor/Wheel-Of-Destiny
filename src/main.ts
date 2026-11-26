import { stageTitle, characterRolls } from "./origin.ts";
import { isBoss } from "./engine.ts";
import { catalog } from "./catalog.ts";
import { rankings, register, score } from "./ladder.ts";
import { steps, record, powers, racialBonus } from "./origin.ts";
import { powerCost } from "./engine.ts";
import { affix, requiredLevel, manage, setBonus } from "./inventory.ts";
import { attributes } from "./attributes.ts";
import "./style.css";
import {
  fresh,
  region,
  wheel,
  resolve,
  choices,
  choose,
  fight,
  train,
  log,
  type State,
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
import { dial } from "./dial.ts";
import { icon } from "./icons.ts";
import { read, save, validate, key } from "./save.ts";
import { prefs, storePrefs, tone, ambient } from "./audio.ts";
import { newCode, remote } from "./cloud.ts";
const app = document.querySelector<HTMLDivElement>("#app")!,
  panel = document.querySelector<HTMLDialogElement>("#panel")!,
  notice = document.querySelector<HTMLElement>("#notice")!;
let slot = Number(localStorage.getItem("fate-slot")) || 1,
  s: State = fresh(),
  busy = false,
  drawer = false,
  screen = "",
  timer: ReturnType<typeof setTimeout>,
  broken = false;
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
try {
  const loaded = read(slot);
  s = loaded ?? fresh();
  if (!loaded) save(slot, s);
} catch (e) {
  broken = true;
  flash(String(e));
}
const esc = (v: string) =>
  v.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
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
  ],
] as const;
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
  return btn(
    icon(symbol) + "<span>" + label + "</span>",
    "open:" + label,
    "navitem " + ((screen || "Adventure") === label ? "selected" : ""),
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
    .then(async () => {
      if (localStorage.getItem("sync-code-" + id) !== code) return;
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
    })
    .catch((e) => flash(e.message));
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
    localStorage.setItem("sync-rev-" + id, String(result.revision));
    render();
    flash("Adventure restored from cloud.");
  }
}
const title = () =>
  s.phase === "thread"
    ? s.event + " Wheel"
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
          : "The Fate Wheel";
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
    "</small></div></div>" +
    stat("Health", s.hp, s.maxHp, "red", "heart") +
    stat("Mana", s.mana, 12, "blue", "drop") +
    stat("Experience", s.xp, s.level * 20, "gold", "spark") +
    '</section><section class="card quest"><div class="sectionhead"><span>' +
    icon("scroll", 15) +
    " ACTIVE QUEST</span></div><h3>The Hollow Gate</h3><p>" +
    (s.phase === "ending"
      ? "The campaign is won."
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
      .slice(0, 2)
      .map((l, i) => "<p><b>✦</b><span>" + esc(l) + "</span></p>")
      .join("") +
    "</section></aside>"
  );
}
function wheelCard() {
  const items = wheel(s);
  return (
    '<section class="card wheelcard"><div class="wheelhead"><div class="eyebrow"><i></i> ' +
    (s.phase === "creation"
      ? "CHARACTER CREATION"
      : s.phase === "road"
        ? "EXPLORATION WHEEL"
        : "DESTINY WHEEL") +
    " <i></i></div><h2>" +
    title() +
    "</h2><p>" +
    (s.phase === "road"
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
          ? "Spin to discover how this thread unfolds."
          : "Let the wheel reveal your " +
            (s.phase === "loot" ? "reward." : "opponent.")) +
    '</p></div><div class="instrument"><span class="corner tl"></span><span class="corner tr"></span><span class="corner bl"></span><span class="corner br"></span><div class="orbit"></div>' +
    dial(items, s.angle) +
    '</div><div class="controls">' +
    btn(icon("wheel", 19) + " Spin the wheel", "spin", "primary") +
    btn(
      icon("compass", 15) + " " + s.route + " path ▾",
      "open:Travel stance",
      "stance",
      s.phase === "road" ? "" : "hidden",
    ) +
    '</div><div class="wheelfoot"><span>' +
    icon("spark", 13) +
    " " +
    items.length +
    " outcomes</span>" +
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
function encounterCard() {
  let head = "",
    story = "",
    actions = "",
    art = "";
  if (s.phase === "fight") {
    head = s.foe;
    art = isBoss(s.foe) ? "boss" : "monster";
    story =
      s.turn % 3 === 2
        ? "The enemy draws back for a heavy blow."
        : "Your foe advances. Choose your next move.";
    actions =
      stat("Enemy health", s.enemyHp, s.enemyMax, "red", "shield") +
      [
        ["strike", "Strike · D6"],
        ...(!s.origin || s.traits[9] ? [["magic", "Cast · 3 mana"]] : []),
        ...powers(s.rolls).map((p, i) => [
          "gift-" + i,
          p.name +
            (s.cooldown
              ? " · " + s.cooldown + " turns"
              : " · " + powerCost(s, p.control) + " mana"),
        ]),
        ...(s.traits[9] && !powers(s.rolls).some((p) => p.name === s.traits[9])
          ? [["skill", s.traits[9] + " · " + powerCost(s) + " mana"]]
          : []),
        ["guard", "Guard · +4 mana"],
        ["dodge", "Dodge · " + s.stamina + " stamina"],
        ["potion", "Heal · " + s.potions + " potions"],
      ]
        .map(([id, l]) =>
          btn(
            esc(l),
            "fight:" + id,
            "quiet",
            (id === "magic" && s.mana < 3) ||
              ((id === "skill" || id.startsWith("gift-")) &&
                (s.cooldown > 0 ||
                  s.mana <
                    powerCost(
                      s,
                      id.startsWith("gift-")
                        ? powers(s.rolls)[Number(id.slice(5))]?.control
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
        Sanctuary:
          "Warm light spills through the branches of an ancient shrine.",
        Omen: "A wandering star comes to rest above your palm.",
      } as Record<string, string>
    )[s.event];
    actions = choices(s)
      .map(([id, l]) =>
        btn(
          l,
          "choice:" + id,
          "quiet",
          id === "trade" && s.gold < (s.weather === "Golden caravan" ? 3 : 6)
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
        : s.rep >= 3
          ? "The pilgrims carry your flame to every village. The road is safe again."
          : "From the Last Beacon, your flame lights the sleeping kingdom.";
    actions =
      s.phase === "dead"
        ? btn("Open save slots", "open:Save slots")
        : btn("Begin a prestige journey", "prestige", "primary");
  }
  return (
    '<section class="card encounter"><div class="eyebrow">' +
    (s.phase === "fight" ? "TURN " + (s.turn + 1) : "THE CHRONICLE") +
    '</div><div class="scene ' +
    art +
    '"></div><h2>' +
    esc(head) +
    "</h2><p>" +
    esc(story) +
    '</p><div class="actions">' +
    actions +
    "</div>" +
    diceTray() +
    '<p class="roll">' +
    s.log
      .slice(0, s.phase === "fight" ? 2 : 1)
      .map(esc)
      .join("<br>") +
    "</p></section>"
  );
}
function render() {
  document.body.classList.toggle("reduced", prefs.reduced);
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
    ' <span>Chronicle</span><b>›</b> Adventure</div><aside><span class="money">' +
    icon("coin", 16) +
    " " +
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
    (["creation", "road", "loot", "enemy", "thread"].includes(s.phase)
      ? wheelCard()
      : encounterCard()) +
    rail() +
    "</div></div></main></div>";
}
let catalogIndex = 0;
function show(page: string) {
  screen = page;
  drawer = false;
  if (page === "Adventure") {
    close();
    render();
    return;
  }
  let body = "";
  const row = (l: string, r: string) =>
    '<div class="row"><span>' + l + "</span><strong>" + r + "</strong></div>";
  if (page === "Main menu") {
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
      "</h2></div>" +
      row("Title", esc(s.title)) +
      row("Level", String(s.level)) +
      Object.entries(attributes(s))
        .map(([k, v]) =>
          row(
            k.charAt(0).toUpperCase() + k.slice(1).replace(/([A-Z])/g, " $1"),
            String(v),
          ),
        )
        .join("") +
      row("Stamina", s.stamina + " / 10") +
      (s.origin
        ? characterRolls(s.rolls)
            .map(([k, v]) => row(esc(k), esc(v)))
            .join("") +
          (s.rolls[0] ? row("Racial advantages", racialBonus(s.rolls[0])) : "")
        : s.traits.map((t, i) => row(stages[i][0], esc(t))).join("")) +
      btn("Ranking ladder", "open:Ranking ladder");
  } else if (page === "Ranking ladder") {
    const list = rankings();
    body =
      "<p>Save a snapshot after creation. Rankings on this device count combat stats, health, power ratings, levels, victories, seals and prestige.</p>" +
      btn(
        list.some((x) => x.characterId === s.characterId)
          ? "Update character snapshot"
          : "Save character to ladder",
        "rank",
        "primary",
        s.phase === "creation" ? "disabled" : "",
      ) +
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
                row("Race", esc(entry.rolls[0] || entry.traits[0])) +
                row("Level", String(entry.level)) +
                (entry.origin
                  ? characterRolls(entry.rolls)
                      .map(([k, v]) => row(esc(k), esc(v)))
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
      row("Weapon", esc(s.traits[7] || "Unbound")) +
      row("Armor", esc(s.traits[8] || "Unbound")) +
      row("Healing potions", String(s.potions)) +
      row("Moon shards", String(s.shards)) +
      btn(
        "Craft potion · 2 shards",
        "craft",
        "quiet",
        s.shards < 2 ? "disabled" : "",
      ) +
      btn(
        s.enchanted ? "Weapon enchanted" : "Enchant weapon · 4 shards",
        "enchant",
        "quiet",
        s.enchanted || s.shards < 4 ? "disabled" : "",
      ) +
      row("Matched arms", setBonus(s) ? "+1 attack" : "Inactive") +
      row("Equipped relic", esc(s.equipped || "None")) +
      s.bag
        .map(
          (n) =>
            '<div class="row"><span>' +
            esc(n) +
            "<small>" +
            tiers[relics.indexOf(n)] +
            " · +" +
            (relics.indexOf(n) + 1) +
            " base damage · " +
            affix(s, n) +
            " · Level " +
            requiredLevel(n) +
            "</small></span>" +
            btn(
              s.equipped === n ? "Equipped" : "Equip",
              "equip:" + n,
              "quiet",
              s.equipped === n || s.level < requiredLevel(n) ? "disabled" : "",
            ) +
            btn("Sell · " + (5 + 3 * relics.indexOf(n)), "sell:" + n) +
            "</div>",
        )
        .join("") +
      btn(
        "Temper weapon · 15 gold",
        "upgrade",
        "quiet",
        s.gold < 15 ? "disabled" : "",
      ) +
      "<p>Tempering adds 1 weapon damage. Current bonus +" +
      s.upgrades +
      ".</p><p>Keen adds 2 damage. Warded adds 2 armor. Fortunate adds 2 luck. Bloodbound adds 4 damage but drains 2 health on attacks.</p>";
  } else if (page === "Travel stance") {
    body =
      "<p>Your approach changes battle odds and vault checks.</p>" +
      routeNames
        .map((r, i) =>
          btn(
            r +
              " · " +
              [
                "Standard odds",
                "Fewer battles, advantage in vaults",
                "More battles, +4 victory gold, disadvantage in vaults",
              ][i],
            "route:" + r,
            s.route === r ? "primary" : "quiet",
          ),
        )
        .join("");
  } else if (page === "Wheel library") {
    const list = catalog(),
      entry = list[catalogIndex];
    body =
      '<label>Browse wheels<select id="wheel-list">' +
      ["Character creation", "Adventure", "Legacy character creation"]
        .map(
          (group) =>
            '<optgroup label="' +
            group +
            '">' +
            list
              .map((e, i) =>
                e.group === group
                  ? '<option value="' +
                    i +
                    '" ' +
                    (catalogIndex === i ? "selected" : "") +
                    ">" +
                    esc(e.name) +
                    "</option>"
                  : "",
              )
              .join("") +
            "</optgroup>",
        )
        .join("") +
      "</select></label><p>" +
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
  } else if (page === "Probabilities") {
    body = spans(wheel(s))
      .map((x) =>
        row(
          icon(x.item.icon, 15) +
            " " +
            (x.item.label || x.item.name) +
            "<small>" +
            x.item.detail +
            "</small>",
          Number(x.percent.toFixed(2)) + "%",
        ),
      )
      .join("");
  } else if (page === "Skill tree") {
    body =
      "<p>" +
      s.skill +
      " skill points available. Gain one point each level.</p>" +
      [
        ["power", "Blademastery", "Attack and hit rolls"],
        ["luck", "Star reading", "Treasure and discovery odds"],
        ["wards", "Iron ward", "Incoming damage reduction"],
      ]
        .map(
          ([k, n, desc]) =>
            '<div class="row"><span>' +
            n +
            "<small>" +
            desc +
            "</small></span>" +
            btn("Train +1", "train:" + k, "quiet", s.skill ? "" : "disabled") +
            "</div>",
        )
        .join("");
  } else if (page === "World map") {
    body =
      '<div class="menuland"></div>' +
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
            i < s.region ? "Sealed" : i === s.region ? "Here" : "Unexplored",
          ),
        )
        .join("");
  } else if (page === "Quest journal") {
    body =
      "<h3>The Ember Seals</h3><p>" +
      region(s).clue +
      (s.bossesDefeated>=5?" Spin the adventure wheel for a 20% chance to face the Sovereign of Ash.</p>":" Explore four paths to reach its guardian.</p>") +
      row("Bosses defeated", String(s.bossesDefeated) + " / 5") +
      row(
        "Final Boss",
        s.phase === "ending"
          ? "Defeated"
          : s.bossesDefeated >= 5
            ? "On the adventure wheel"
            : "Locked",
      ) +
      row("World event", esc(s.weather || "Quiet skies")) +
      row("Side contract", esc(s.quest || "None accepted")) +
      row("Contracts fulfilled", String(s.questsDone)) +
      row("Pilgrims aided", String(s.rep)) +
      "<h3>Chronicle</h3>" +
      s.log.map((l) => '<p class="entry">' + esc(l) + "</p>").join("");
  } else if (page === "Achievements") {
    body = [
      ["First turning", s.spins >= 1],
      ["Blooded blade", s.wins >= 1],
      ["Friend of pilgrims", s.rep >= 3],
      ["Beacon bearer", s.phase === "ending" || s.prestige > 0],
    ]
      .map(([n, v]) => row(String(n), v ? "Earned" : "Locked"))
      .join("");
  } else if (page === "Bestiary") {
    body = s.visited.length
      ? s.visited
          .map((n) => row(esc(n), isBoss(n) ? "Guardian" : "Road foe"))
          .join("")
      : "<p>Face a creature in combat to record it here.</p>";
  } else if (page === "Settings") {
    body =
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
      "> Reduce motion</label>";
  } else if (page === "Save slots") {
    body =
      "<p>Progress saves after every action. Each slot holds one chronicle.</p>" +
      [1, 2, 3]
        .map((i) => {
          let n = "Empty slot";
          try {
            const a = read(i);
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
      btn("New journey in this slot", "restart") +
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
          btn("Disconnect", "cloud:off"));
  } else if (page === "New character") {
    body =
      '<label>Character name<input id="name" maxlength="28" value="Rowan"></label><label><input id="hard" type="checkbox"> Permadeath</label>' +
      btn("Begin the creation wheels", "create", "primary");
  } else if (page === "Wheel result") {
    const tier = relics.includes(s.last) ? tiers[relics.indexOf(s.last)] : "";
    body =
      '<div class="reveal ' +
      tier.toLowerCase() +
      '">' +
      (tier
        ? '<div class="lootart"></div><div class="eyebrow">' +
          tier.toUpperCase() +
          " RELIC</div>"
        : "") +
      '<div class="resultstar">' +
      icon("star", 48) +
      "</div><h2>" +
      esc(s.last) +
      "</h2><p>" +
      esc(s.log[0]) +
      "</p></div>" +
      btn("Continue", "close", "primary");
  }
  panel.innerHTML =
    '<div class="modalhead"><span class="eyebrow">THE ASHEN CHRONICLE</span>' +
    btn("×", "close", "mini", 'aria-label="Close dialog"') +
    '</div><h2 class="modaltitle">' +
    page +
    "</h2>" +
    body;
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}
function close() {
  panel.close();
  screen = "";
  drawer = false;
}
async function spin() {
  if (busy || broken) return;
  busy = true;
  const items = wheel(s),
    chosen = select(items),
    target = landing(chosen.start, chosen.end),
    prev = s.angle;
  const rotation = prev + 1080 + ((target - (prev % 360) + 360) % 360);
  const duration = prefs.reduced ? 0 : prefs.duration;
  try {
    resolve(s, chosen.item.name);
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
    show("Wheel result");
  } finally {
    busy = false;
    document.body.classList.remove("spinning");
  }
}
let targetSlot = 1,
  replacing = false;
async function act(a: string) {
  if (busy) return;
  const [cmd, arg] = a.split(":");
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
  if (cmd === "rank") {
    register(s);
    show("Ranking ladder");
    flash("Character snapshot saved.");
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
    if (
      !confirm(
        "Replace this chronicle with a new character? Export it first to keep a copy.",
      )
    )
      return;
    targetSlot = slot;
    replacing = true;
    show("New character");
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
    localStorage.setItem("fate-slot", arg);
    close();
    render();
    await pullCloud();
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
    if (arg === "load" && !confirm("Replace this slot with its cloud copy?"))
      return;
    const record =
      arg === "create"
        ? await remote(code, slot, s, 0)
        : await remote(code, slot);
    if (!record) throw Error("No cloud save found for this code and slot.");
    s = record.state;
    broken = false;
    save(slot, s);
    localStorage.setItem(k, code);
    localStorage.setItem(r, String(record.revision));
    localStorage.removeItem("cloud-dirty-" + slot);
    show(screen);
    render();
    flash("Cloud slot linked. Keep the private sync code safe.");
    return;
  } else if (broken)
    throw Error("Recover this slot by importing a valid save.");
  else if (cmd === "route") {
    s.route = arg as Route;
    close();
  } else if (cmd === "fight") {
    fight(s, arg);
    tone(176, 0.05);
    tone(s.phase === "fight" ? 135 : 570, 0.24);
  } else if (cmd === "choice") {
    choose(s, arg);
  } else if (["equip", "sell", "upgrade", "craft", "enchant"].includes(cmd)) {
    manage(s, cmd, arg);
  } else if (cmd === "train") {
    train(s, arg);
  } else if (cmd === "prestige") {
    if (s.phase !== "ending") return;
    s = fresh(s.name, true, s.prestige + 1);
  } else if (cmd === "manual") flash("Adventure saved in slot " + slot + ".");
  else return;
  persist();
  render();
  if (screen) show(screen);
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
  const button = (e.target as Element).closest<HTMLElement>("[data-act]");
  if (!button || busy) return;
  const action = button.dataset.act!;
  if (action.startsWith("cloud:")) {
    const task = act(action);
    busy = true;
    void task
      .catch((e) => flash(e.message))
      .finally(() => {
        busy = false;
      });
  } else void act(action).catch((e) => flash(e.message));
});
panel.addEventListener("close", () => {
  screen = "";
  render();
});
document.addEventListener("change", async (e) => {
  const el = e.target as HTMLInputElement;
  try {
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
      const next = validate(JSON.parse(await el.files[0].text()));
      if (!confirm("Replace the current slot with this imported chronicle?"))
        return;
      s = next;
      broken = false;
      persist();
      close();
      render();
      flash("Save imported.");
    }
  } catch (e) {
    flash(String(e));
  }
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
void pullCloud().catch((e) => flash(e.message));
window.addEventListener(
  "online",
  () => void pullCloud().catch((e) => flash(e.message)),
);
if ("serviceWorker" in navigator && import.meta.env.PROD)
  void navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then((registration) => {
      if (navigator.onLine && registration.active) return registration.update();
    })
    .catch((e) => flash("Offline cache unavailable: " + e.message));
