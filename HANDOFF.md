# Wheel of Destiny: handoff notes

Read this before changing anything. It records what was done, why, and how the project is set up, so nobody has to explain it again. Last updated 2026-12-15, after Version 27 (damage ranges on battle buttons), Version 26 (weapon popups fixed) and the Version 25 round (dodge, perks, boons, popups) and the Version 24 Merchant (live on GitHub Pages; the older ChatGPT-hosted copy is still on Version 22).

Other docs in this folder: `AGENTS.md` (house rules), `CHANGELOG.md` (what players see), `PROGRESS.md` (milestone log), `ARCHITECTURE.md`, `GAME_DESIGN.md`, `TESTING.md`.

## 1. Where things live

| What | Where |
|---|---|
| Project folder | `C:\Users\User\Desktop\Wheel Of Destiny` |
| GitHub | https://github.com/Tzahor/Wheel-Of-Destiny (remote `origin`, branch `main`) |
| Live game (GitHub Pages, updates on every push to `main`) | https://tzahor.github.io/Wheel-Of-Destiny/ |
| Older host (Codex-published, has the global ladder, stuck on Version 22 unless Codex republishes) | https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site/ |
| Private test copy (Claude artifact) | https://claude.ai/artifact/DPdsaitvWqt3DuCU879PbY (slug `6456c006-36d2-467d-b828-6274d1db682b`) |
| Upload packages for the live site | `hosting\*.tar.gz` (latest: `hosting\destiny-playtest-fixes.tar.gz`) |

The owner plays on a Galaxy S25 Ultra through the installed web app called **Destiny**. That app loads the live site, so **the phone only changes after the live site is republished**.

## 2. Publishing to the phone (important)

- The live site is ChatGPT "Sites" hosting. **Only ChatGPT/Codex can publish to it.** Claude cannot.
- Claude's part: build the upload package, then the owner asks Codex to publish it to the existing site (not a new one).
- Build the package (same layout as every earlier release):
  1. `npm run build:hosted` (builds `dist/` and `dist/server/index.js`).
  2. Copy `hosting\wheel-of-destiny\.openai\hosting.json` to `dist\.openai\hosting.json` and copy `drizzle\*` into `dist\.openai\drizzle\`.
  3. From the project folder (Git Bash): `tar --force-local -czf "/c/Users/User/Desktop/Wheel Of Destiny/hosting/destiny-<name>.tar.gz" dist`. Without `--force-local` and the `/c/...` path, tar treats `C:` as a remote host and fails.
- Check it went live: `curl -s https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site/ | grep -o 'assets/index-[^"]*\.js'` must show the new build's file name.
- After publishing, the phone app updates on the next launch or two.
- Version 22 is live (`index-CGzsLMjB.js`), published by Codex on 2026-12-14.

### GitHub Pages (set up in Version 24, replaces the Codex step once enabled)
- `.github/workflows/pages.yml` runs on every push to `main`: `npm ci`, `npm test`, then one build with `--base ./` (the game lives in the `/Wheel-Of-Destiny/` subfolder), then the browser suite (Chromium, Firefox, WebKit) against that same build, then publishes that `dist/` to Pages. A failing test stops the publish.
- One-time owner setup: repository Settings, Pages, Build and deployment, Source = **GitHub Actions**. The repository must be public on the free plan.
- Live address: `https://tzahor.github.io/Wheel-Of-Destiny/` (confirm after the first run).
- Every release afterwards: commit, ask the owner, `git push`. Watch the run under the repository's Actions tab (a few minutes, since it also runs the browser tests). Players get the existing in-game update flow (`src/updates.ts`: the service worker installs, a "Maintenance in progress" dialog shows, the page reloads).
- Pages serves files with a 10-minute cache, so a new release can take up to about 10 minutes after the run turns green to reach a phone. The update worker (`scripts/cache.mjs`) finds the game's own folder from its address, so the reload after an update works in a subfolder (checked in Edge with an old build that hung on the "Maintenance in progress" box and the fixed build that reloaded).
- Pages is static hosting: there is no server, so the global ranking ladder and cloud save restore (`/api/...`) do not work there; the game reports "Couldn't reach the leaderboard" and keeps saving on the device. A new address also has its own browser storage, so move heroes once with Export/Import in Save slots.

### Private phone test copy (Claude artifact)
For quick phone tests without Codex. It has no offline play and its saves are separate from the app (move a hero with Export/Import in Save slots).
1. `npx vite build --base ./ --outDir <scratch>/artifact --emptyOutDir` (the relative base is required).
2. Insert this line after `</title>` in the built `index.html`:
   `<meta name="claude:search" content="A fantasy role-playing game played by spinning illustrated fortune wheels. Players roll a hero, travel a road of encounters, fight turn-based battles and collect relics. Dark green and brass interface with painted landscapes, like a tabletop RPG wheel of fate.">`
3. Republish with `publish_files` to the slug above: `index.html` plus the new `assets/index-<hash>.js`, and `remove` the previous js file.

## 3. Git setup

- Branch `main` tracks `origin/main`. Everyday use: `git pull`, `git add -A`, `git commit -m "..."`, `git push`.
- `.git` was created by Codex's sandbox Windows user, so this folder was added to Git's global `safe.directory` list (approved by the owner). Without that, Git says "dubious ownership".
- GitHub sign-in is stored in Git Credential Manager (a test push worked without a prompt).
- **Ask the owner before every push.** Commit only when asked.
- `.claude/launch.json` (untracked) holds browser preview configs: `wheel-dev` (dev server, port 5179) and `artifact-build` (vite preview of the artifact build, port 5180).
- Old worktree branch `claude/graphify-skills-discussion-5d2ad0` is fully merged into `main`. Once its session is archived: `git worktree prune` then `git branch -D claude/graphify-skills-discussion-5d2ad0`.

## 4. Tech and checks

- Vite + TypeScript PWA, no framework. UI is HTML strings in `src/main.ts` (`btn()`, `row()`, `stat()`, `esc()`, `prose()`, dialogs via `show(page)`, actions via `data-act`). Pure game rules live in `src/engine.ts` and friends.
- Saves: localStorage `fatebound-v1-<slot>`, validated and migrated in `src/save.ts`. **Every new State field needs a default in `save.ts` for old saves** (see `earned`, `rematchWait`).
- Checks for any gameplay change (AGENTS.md): `npm test` (the engine tests), `npm run build`, `npm run test:e2e` (Edge + Firefox + WebKit via playwright-core). Record milestones in `PROGRESS.md` and player-facing changes in `CHANGELOG.md` (Version 27 section).
- Balance: `node --experimental-strip-types scripts/simulate.mjs [campaigns] [seed]` plays whole campaigns through the engine with several player policies (env `DIFF=Hard,Brutal` and `POL=naive,smart` filter). Read the GAP between `naive` (strike, drink under 40% HP) and `smart` (guard on the telegraph, heal on a safe turn): if it is near zero, defense does not matter.
- **Line endings:** most files are CRLF (`engine.ts`, `content.ts`, `origin.ts`, `style.css`, `tests/*.mjs`, `CHANGELOG.md`, ...); `src/main.ts` and `PROGRESS.md` are LF. Git Bash `sed -i` silently strips CRLF. Edit with the Edit tool or Python using `newline=''`.

## 5. Game rules as they stand (Version 25)

### Combat
- **Telegraph:** the enemy telegraphs a heavy blow every third turn (`heavyTurn(s)` in `engine.ts`, also used by the battle card). Hard/Brutal bosses (guardians and the Sovereign) are **enraged** below half health and telegraph every other turn.
- **Guard** on a heavy turn braces: that blow is cut by 70% (`braceKeeps` = 0.3) and you counter for half a strike. On other turns it only restores mana and stamina. **Dodge** (3 stamina, D20 vs 12) avoids any blow outright and, on success, sets `State.edge`: the next Strike or Cast is a guaranteed critical hit (the edge resets when a new fight starts). The simulator `dodger` policy now wins about 79% of Hard Sovereign attempts, up from roughly the plain-striking rate.
- **Skill perks** (`perks` in `attributes.ts`, unlocked by the raw `power`, `luck` and `wards` values at 5 and 10): Arcane focus (Cast and powers cost 1 less), Executioner (+2 critical faces), Lucky draught (potions heal 40%), Fortune's purse (+25% battle gold), Stalwart (+2 resistance), Iron brace (brace keeps 20%).
- **Prestige boons** (`boons`, `boonOffer`, `prestigeHero(s, boon)` in `engine.ts`): three offered per prestige, rotating through six; `State.boons` carries every boon taken and `prestigeHero` re-applies them all to the new hero. The UI page is "Choose a boon", then the usual confirmation.
- **Quick results** is on by default (`audio.ts`; saved settings still win). It also skips the popup for a road stop that opens its own choice card. `tests/browser.mjs` starts each browser context with quick results off so the popup flow stays under test.
- Heart lantern heals 12 and Aether current restores 6 mana (special amounts in `armory.ts`).
- Bosses on **Hard and Brutal only** (`toughBoss` in `engine.ts`; Easy bosses are plain fights with the ordinary telegraph): heavy blows x1.5 (`bossHeavyScale`), a brace lets 30% of a heavy blow through, and no single hit takes more than 30% of their health (`bossHitCap`). Road monsters are uncapped.
- **Spells never miss or graze** (Cast and powers skip the hit roll; the D20 only rolls crits). Cast is D10 + Magic + relic + temper + enchant for 3 mana; a power is D12 + Magic + its strength. Weaknesses apply, so Cast is the tool against physical-resistant monsters. `spellRows()` in `main.ts` shows these ranges.
- Hit roll: D20 + half Attack (spells: full Magic) against enemy defense = 13 + region + difficulty step (+1 for guardians). Damage uses full Attack.
- **A natural 1, 2 or 3 always misses** (about 15%). Below defense = graze for 1.
- Enemy base HP: road 24, guardians 30; scales with adventure spins and difficulty (`src/difficulty.ts`).
- Potions heal **30% of max HP** (`potionHeal`). Rest heals 12.
- Bloodbound relic costs 2 HP per strike, now counted in "You took".

### Road Wheel odds
- Indices: 0 Encounter, 1 Discovery, 2 Treasure, 3 Battle, 4 Sanctuary, 5 Omen, 6 Evolve, 7 Train.
- Train weight 18 (about 14% of spins).
- Fate tilt is halved and favors Treasure, Sanctuary and Train: `favor(fate / 2, i === 3 ? -1 : [2, 4, 7].includes(i) ? 1 : 0)`.
- Relic damage does **not** raise odds; only luck does (`fortune = attributes(s).luck`).

### Progression
- XP: 5 per road step ("travel XP"); messages include it (fight 19, ruins 13, pilgrim 11 + charisma).
- Heroes whose five rolled attributes (Strength, Intelligence, Speed, Durability, Combat mastery) add up to 20 or less (about 1 in 6) start with +2 skill points and +1 potion (`underdog()`).
- Training Wheel skips attributes already at base rank 15.
- Tempering: 15 gold, then +5 gold each time (`temperCost`).
- Merchant (road wedge before Train): weight 4 plus 1 per 10 gold carried (max +10); filtered out when gold is below a potion's price. Choices come from `choices()` in `engine.ts`; prices from `shopPrice()`. Potion 6 (3 in a Golden caravan), vigor tonic 14 (hidden when full), moon shard 12, one unowned relic (index `steps % unowned count`) at 20 + 10i + 5i² gold for relic index i, sold once per visit. Each repeat purchase of the same potion, tonic or shard costs 2 gold more. `State.shopBought` holds "item:times" entries for the current visit; it resets when you land on Merchant and when you leave, and older saves get `[]` in `save.ts`. Purchases do not advance the road; "Leave the stall" does.
- When every relic is owned, Treasure offers Royal purse (30 gold), Moon shard cache (3 shards) or Master smith (free temper).

### Campaign and post-game
- Five bosses (region guardians plus the Keeper of Teeth dungeon guardian) unlock the Sovereign of Ash. If the fifth kill is a region guardian, the region still advances.
- Between the fifth kill and the Sovereign, no region guardian blocks the road again. Ladder score counts at most five guardian kills.
- Beating the Sovereign, and "Continue the journey", restore HP and mana.
- Rematches come after 10, 15, 20, 20 fights. **After losing a rematch, the Sovereign returns after 3 Road Wheel spins** (`rematchWait`), so the player can recover.
- After victory, road guardians rotate through all five chapters.
- Curse counts down on every Road Wheel spin.

### Prestige
- Confirmation dialog lists what resets and what carries over.
- Carries over: name, difficulty, Permadeath, achievements (`earned`), bestiary (`visited`).
- Each prestige adds +1 per prestige to the five attributes (capped at 15), applied in `rankAdjustment` so sheet, training and combat agree. Badge "★ N" beside the level and a Prestige row on the Character page.
- Prestige heroes can roll the **Celestial** race (`prestigeRaces` in `origin.ts`; cannot evolve). The legacy Starseer class exists only for old-style saves.

### Look and feel
- Ranked wheels shade brass to ember (`rankColor`/`rankInk` in `ranks.ts`), owner-approved "Option B".
- Final creation roll shows its own result, then "Meet your hero".
- Quick results setting (off by default). Battle goes straight to the enemy wheel.

## 6. Owner preferences and decisions

- Keep everything player-facing in English.
- Show a mockup before big visual changes; the owner picks.
- For design problems, give a few options and let the owner choose.
- The owner often works from the phone over Remote Control; keep replies short and plain.
- Don't change global Git config without asking (the `safe.directory` entry was approved).

## 7. Open items

- Real-phone testing of Version 22 on the live site.
- Balance after Version 23 (150 simulated campaigns per cell, seed 7), Sovereign win per attempt, plain striking vs telegraph-aware: Easy 75% vs 100%, Hard 49% vs 86%, Brutal 12% vs 14% (deaths per campaign 22.8 vs 8.4). Tuning knobs: `bossHeavyScale`, `braceKeeps`, `bossHitCap` in `engine.ts`. Open calls for the owner: Brutal is rough for everyone, and Hard may punish players who ignore the telegraph.
- Magic audit (Version 23 round): all 100 powers work in combat and the Cast and power buttons, costs and cooldown show correctly. But about half of all heroes (205 of 400 sampled) roll no powers, so they have no Cast at all and fight with Strike only (they still beat physical-resistant monsters, which just take about twice as long: about 3.3 turns against 1.8). Basic Cast averaged 13 damage against 34 for Strike before spells were made to always land (Version 23). A caster who spends powers sensibly matches a Strike-only player on Hard (89% vs 88% Sovereign wins) and does worse on Brutal (6% vs 11%). Cast and power damage is now shown on Character and Inventory. After the change, casters kill physical-resistant monsters in about 2.0 turns instead of 3.4 (simulator, `arcane` policy), but Strike is still better against bosses and neutral monsters, so Sovereign win rates did not move. Simulator flags: `CASTERS=1`, `NOPOWER=1`, `FOES=1`, policies `mage` and `magecast`.
- Battle buttons show the damage each attack deals if it lands (`foeDamageRange` in `engine.ts` applies weakness, the boss hit cap and remaining health the same way `fight()` does; a test checks Cast against it).
- **Developer wheel tester:** Settings, Developer options, password. Unlocked, it opens "Developer tools": pick any wheel from the catalog (creation, adventure, evolution, legacy), spin it once, 10 or 100 times, and see the rolled result (weapon picture included) plus a tally against the expected odds. It never touches saves. The gate is client-side (`src/devlock.ts` stores a PBKDF2 hash, `scripts/set-dev-password.mjs "new password"` replaces it; rebuild and push to publish), so it only keeps casual players out. Unlock state is the `fate-dev` key in localStorage. The password is not written in the repo; the owner has it.
- Pending, owner will say when: wrap the game as an Android app. Recommended route: a Trusted Web Activity (looks like an app, loads the Pages site, so updates stay automatic); Capacitor if offline-first or a Play Store build is wanted. Needs Android Studio and the Android SDK on this PC; Play Store needs a $25 developer account. Not started.
- Playtest round status: gold sinks (Merchant, Version 24), Dodge, skill perks, prestige boons, quick results and the two weak utility powers are done (Version 25). Still open: magic is not clearly better than Strike against bosses, and Brutal is hard for everyone (owner call). More gold sinks could follow: reroll, repair, buff items.
- Not playtested by the agents: phone layouts, crafting and selling, permadeath.
- Small known oddities left as-is: effective ranks can exceed 15 through racial bonuses (the meter caps the display).
