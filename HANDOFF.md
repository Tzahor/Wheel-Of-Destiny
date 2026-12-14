# Wheel of Destiny: handoff notes

Read this before changing anything. It records what was done, why, and how the project is set up, so nobody has to explain it again. Last updated 2026-12-14, after the Version 22 playtest round.

Other docs in this folder: `AGENTS.md` (house rules), `CHANGELOG.md` (what players see), `PROGRESS.md` (milestone log), `ARCHITECTURE.md`, `GAME_DESIGN.md`, `TESTING.md`.

## 1. Where things live

| What | Where |
|---|---|
| Project folder | `C:\Users\User\Desktop\Wheel Of Destiny` |
| GitHub | https://github.com/Tzahor/Wheel-Of-Destiny (remote `origin`, branch `main`) |
| Live game (the phone app) | https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site/ |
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
- Checks for any gameplay change (AGENTS.md): `npm test` (48 engine tests), `npm run build`, `npm run test:e2e` (Edge + Firefox + WebKit via playwright-core). Record milestones in `PROGRESS.md` and player-facing changes in `CHANGELOG.md` (Version 22 section).
- Balance: a simulation script that plays N full campaigns per difficulty and prints win rates per fight type was used (it lived in a temp folder; recreate if needed).
- **Line endings:** most files are CRLF (`engine.ts`, `content.ts`, `origin.ts`, `style.css`, `tests/*.mjs`, `CHANGELOG.md`, ...); `src/main.ts` and `PROGRESS.md` are LF. Git Bash `sed -i` silently strips CRLF. Edit with the Edit tool or Python using `newline=''`.

## 5. Game rules as they stand (Version 22)

### Combat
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
- Balance after the Version 22 changes (150 simulated campaigns each): Easy and Hard 100% reach the ending (Hard Sovereign about 79% per attempt). Brutal 149/150 reach it, but the Sovereign wins only about 17% of attempts, so Brutal players need several tries. Watch for feedback.
- Not playtested by the agents: phone layouts, crafting and selling, permadeath.
- Small known oddities left as-is: effective ranks can exceed 15 through racial bonuses (the meter caps the display); fight log "hits for 60" versus exchange panel "dealt 35" (panel shows HP actually removed).
