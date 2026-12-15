# Progress

## Discovery
An empty game workspace contained one local recording. CLI-Hub reported 8 of 10 game-development capabilities covered. Selected a TypeScript PWA with no runtime framework. Details of implementation and verified QA follow below.

## Playable core
Implemented thirteen creation stages, weighted road and linked outcome wheels, turn-based combat, a hidden dungeon foe, three chapter guardians, loot, resource management, faction reputation, contracts, a branching ending and prestige. The default character enters play immediately. Optional permadeath applies to custom characters.

## Presentation and persistence
Original castle landscape and four-panel character, enemy and treasure atlas are bundled locally. Created a responsive instrument, map and management dialogs, animated dice feedback, sound controls, versioned local slots and authenticated remote snapshots. Added a one-click Windows launcher. The full production build is present in dist/.

## Quality milestone
Strict build, twelve automated engine/integration tests, 200 seeded campaign simulations and the cross-browser suite passed. Tested real DOM input, wheel alignment, double-click protection, interrupted spins, mobile layout, offline play, save transfer and remote conflict detection. Fixed an ornamental ring intercepting clicks and a missing Web Audio constructor blocking WebKit. Test details appear in TESTING.md.

## Remaining scope and next milestones
1. Perform physical iPhone and Android PWA installation and real-network sync QA. A public HTTPS deployment and persistent server volume still require a hosting destination.
2. Extend the three-region campaign with additional distinct regional art, named NPC dialogue, region-specific quests, additional factions and guardian-specific attack patterns. The current bosses share the telegraphed heavy-attack rhythm.
3. Expand build variety beyond the current five base ancestries, four base classes, two prestige unlocks and three training tracks. Add multi-tier skill prerequisites, more spells, scroll consumables, additional status interactions and further endgame challenges.
4. Extend the local single-process cloud server for larger deployments if needed. Sync uses private recovery codes. Account sign-in, multi-instance database storage and unattended conflict merging are outside this release.
5. Add dedicated screen-reader and low-end device performance runs. The included sampler benchmark measures engine throughput only.

## Reference and tooling
CLI-Hub's game-development matrix preflight reported eight covered capabilities out of ten. CLI-Anything Shotcut identified the supplied 33,508,768-byte MP4 but lacked ffprobe on PATH. Playwright and Edge decoded the 171.6-second recording and captured four frames. The samples showed a fixed pointer, differently weighted wheels, narrative questions and successive outcome reveals. Instagram was unavailable. Browser automation, the strict TypeScript compiler, Vite, original image generation and native Web Audio supplied the remaining production tools.

## Race-first character update
Added 24 playable races and radial wheel labels. New builds roll fate, power count, unique powers with individual strength and control, weakness, five core ratings, and weapon ownership. The final roll grants a weapon type or fist mastery. A persistent local ranking ladder holds independent snapshots across slots and prestige runs. Existing played characters retain their progress. Fourteen engine tests and browser checks cover creation, combat, local ranking, save transfer and offline play.

## Offline cache update
Online navigation checks the server for the current game. A replacement service worker refreshes open legacy game pages after caching the complete build. The direct /?view=race link opens the Race Wheel or offers character creation in an empty slot. A two-tab upgrade regression passed against the local game on port 4173 and verified that starting in slot two preserved slot one.

## Public PWA and wheel expansion
Published version 2 at https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site/ with public access. A fresh Edge profile reported no installability errors and completed an offline reload and spin on the hosted URL. The service worker handles the production host’s index redirect. The Wheel library lists creation, adventure and legacy wheels. Added 100 powers, 100 weapons, six weighted fates, decreasing power-count probabilities and a larger responsive dial. Fifteen unit and integration tests and cross-engine browser QA passed. Cloud saves remain available on the Node deployment; the static public edition supports local saves and JSON transfer.

## Named attribute ranks and the final battle
The public game now has 15 named ranks on eight attribute wheels. Existing numeric saves retain their rolled values. Power strength and control wheels use the selected power name. Defeating five bosses unlocks a 20% Final Boss wedge; beating the Sovereign of Ash wins the campaign. Two additional regions provide five regional guardians on the main route. Sixteen engine tests, the production build and the browser suite passed, including a complete five-boss campaign, final victory, prestige and offline reload. Physical-device coverage remains open.

## Release notices and simultaneous play
Published the maintenance dialog and automatic refresh to the existing public URL. Online sessions check every minute and when returning to the foreground or reconnecting. Each tab remembers its selected slot. Web Locks serialize changes to a shared slot and ranking ladder, and a stale action reloads the latest character before the player chooses again.

All 16 engine tests, the production build and the browser suite passed. Edge verified a two-tab maintenance notice and automatic reload, independent browser profiles playing concurrently, separate slots rolling concurrently, stale same-slot roll rejection and offline play after upgrading. Firefox and WebKit passed wheel and save smoke tests. Physical-device update behavior and production load capacity remain unmeasured.

## Sideways labels, release review and mobile save isolation
Published version 5 after the production build, all 16 engine tests and the browser suite passed. Confirmed 1,410 label orientations across all 50 catalog wheels at three rest angles. The wheel fits sideways labels to their slices and reveals the full name and odds on tap. Consolidated 120 tick marks into two paths, reused the wheel library and removed repeated stat and power calculations. Browser testing caught and verified fixes for first-install maintenance in WebKit and duplicate update navigation.

The release build rejects unexpected assets and source maps. The app restricts script and connection origins, suppresses referrers and validates stored settings. npm audit reported zero known dependency vulnerabilities. Compared all ten game files in the hosting checkout byte-for-byte with the tested build and inspected the packaged archive before publishing. Browser-delivered game logic remains inspectable. This review covers the game and its artifacts, rather than a platform-wide audit.

Three independent touch-enabled Edge profiles (360, 390 and 430 px) played concurrently in slot one on both the local production build and the live public site. Reloads restored each character, an offline roll changed only its own save, and ordinary play made no save API requests. The suite also verified same-slot contention across tabs, separate private sync codes on the optional Node server, offline upgrades, Firefox and WebKit smoke tests, and a full campaign. Physical iPhone and Android device coverage remains open.

## Radial label preview
Prepared a local Fate Wheel screenshot for player approval. Labels read from the hub toward the rim and turn with each slice. The production build, 16 engine tests and full browser suite passed. Browser checks covered all 50 catalog wheels at three rotations. Physical-device review and publication are pending.
After player approval, published version 6. All ten game assets matched the tested build byte for byte. A fresh Edge session spun the Race Wheel on the public site and verified that all six Fate Wheel labels read outward from the hub. Physical-device review remains open.

## Training, weaknesses and adventure prizes
Published version 7 after all 19 engine tests, the production build and the browser suite passed. The live game showed exactly seventy 1% weakness labels, one 30% No weakness label and one illuminated cell for Featherweight. Tested saved training at the rank cap, concurrent player isolation, queued battle and quest prizes, armory weapon and mastery selection, companion duration, final victory, and offline updates. The release files matched the tested build. Browser checks covered 59 catalog wheels and 200 seeded campaigns ran to completion. Physical iPhone and Android checks remain open.

## Weakness descriptions and animated stat adjustments
Published version 8. Weakness results and character records explain their gameplay effects. Attribute reveals show the original roll, advance or retreat one rank at a time, and display the effective combat stat. Reduced motion shows the arithmetic immediately. The public site showed Heavy wings reducing Speed by two and Dragon turning a Strength roll of one into four. The production build, 20 engine tests and the browser suite passed, including the animated stacked Speed effects and character reload. Physical-device coverage remains open.

## Adventure feedback and relic descriptions
Published version 9. Defeating enemies, opening or failing vault checks, resolving fate challenges, and completing contracts now show explicit outcomes. Adventure wheel results and the journal describe rewards, including relic rarity, base damage, rolled affix and equip status. Twenty-one engine tests, the production build and browser suite passed. Browser coverage included both vault results, guardian and final victories, Lantern grace and an Ember crown whose description persisted in Inventory. A fresh browser profile verified the vault success popup on the public site. Physical-device coverage remains open.

## Adventure coverage, equipment and character progression
Published version 10 after 27 engine tests, the production build and the browser suite passed. Coverage iterates every reachable adventure wheel outcome and all encounter, discovery, sanctuary and omen choices. Trained attributes clear their starting weakness; mana weaknesses now cost one starting mana. World events return to the road and only the Evolve wedge starts evolution. Weapons retain independent mastery in inventory, with save migration for recoverable starting gear. All 100 powers describe their combat effect. Browser checks covered gold after a purchase, weapon switching across reloads and Wellspring's selection result. A fresh phone-sized browser verified the labeled gold counter and Wellspring on the live site. Physical-device coverage remains open.

## Mobile stylesheet delivery
Published version 11. Blocking the previous release's CSS reproduced the unstyled mobile sidebar. The responsive stylesheet now ships inside the game script and is applied before rendering. Verified the public 100-choice Power 1 Wheel, theme, drawer, saved stage and offline reload with iPhone 13 WebKit and Pixel 7 Chromium profiles while blocking external stylesheet requests. All 27 engine tests, the production build and the full browser suite passed. Physical phone testing remains open.

## Weapon illustrations and combat ratings
Published version 12. Selection popups illustrate all 100 weapons. Attribute results show six labeled color tiers and describe how each roll affects play. Character and Inventory show Attack and the normal strike damage range, including temper, enchant and relic bonuses. Inventory previews each owned weapon with its own mastery. All 29 engine tests, the production build and the browser suite passed. The public game showed the Iron glaive illustration and Mythic weapon mastery in an emulated Pixel 7. Physical iPhone and Android testing remains open.

## Once-per-character racial evolution
Published version 13. All 24 playable races have nine forms across five rarity tiers, with a permanent benefit stated in the wheel library, result and character sheet. Legacy Dragonkin use the Dragon wheel. Earlier evolution titles retain their bonuses and count as completed evolutions. All 30 engine tests, the build and browser suite passed, including all 216 outcomes, reload eligibility, and radial labels for all 82 catalog wheels. Verified Ancient Dragon on the public site with an emulated Pixel 7. Physical phone testing remains open.

## Relic and weapon sales, continued journeys and adventure difficulty
Published version 14. Epic and higher relics ask for confirmation. Weapons sell for 5 gold plus 2 per mastery rank; selling the equipped weapon returns the hero to unarmed. Continuing after the victory prize keeps the character and campaign achievement. Only road spins advance the hidden difficulty counter and record the previous outcome for the next wheel. Older saves start this counter at zero. All 33 engine tests, the production build and the browser suite passed, including cancel/confirm sales, postgame reload, isolated phone saves and campaign prestige. Verified the public continued journey across reload on an emulated Pixel 7. Physical phone coverage remains open.

## Enemy weaknesses and bulk sales
Published version 15. All five regional road enemy wheels offer six opponents with a three-to-three split between physical and magic vulnerabilities. Combat, bestiary and wheel descriptions expose the matchup. Inventory and Equipment support reviewing and confirming mixed sales with equipped items and relic rarity identified. All 35 engine tests, the production build and the browser suite passed, including a mixed sale across reload and a Nullweave Stalker battle. Physical iPhone and Android testing remains open.

## Combat damage above the controls
Published version 16 with the approved two-column damage panel. Each exchange records the HP the enemy lost and the damage its counterattack inflicted, including zero on a block or miss. Final exchanges appear in combat result dialogs. All 36 engine tests, the production build and the browser suite passed. Verified damage against actual HP changes on the public site and checked the panel remained above the fold after reload on an emulated Pixel 7. Physical phone coverage remains open.

## Global leaderboard and starting weapon mastery
Version 17 is live. The shared D1 ladder publishes only character name, race, level, victories and score, updates existing inductions, and keeps previous device-only snapshots local until explicitly published. Scores come from the game running on the player's device. New armed characters roll a named 1–15 mastery wheel after weapon selection; unarmed characters roll Fist mastery. Existing completed characters keep their saved weapon mastery. All 36 engine tests, the production build and the browser suite passed across 83 catalog wheels. Verified the entire flow on production with an emulated Pixel 7 and an independent desktop browser, then removed the verification entry. Physical phone testing remains open.
## Stronger enemy scaling
Version 18 is live. Adventure spins now increase monster difficulty at 3, 12, 27, 48 and beyond. Health gains scale with the enemy's base HP, and heavy attacks receive a larger bonus than ordinary attacks. All 36 engine tests passed, including 200 seeded campaign completions. The full browser suite passed with the campaign spending earned wards and upgrading equipment before the final boss. Verified the 32-spin road enemy had 22 HP on the public site in an emulated Pixel 7. Physical phone coverage remains open.


## Public champion portraits and Attack-based weapon rewards
Published version 19. Induction after final victory composes a 224-pixel portrait from painted race art, power sigils and the equipped weapon, then stores the image with the global entry. Armory rewards persist the pending weapon until its mastery is rolled; strict total Attack comparison keeps inferior and tied weapons in reserve. All 37 engine tests and the production build and browser suite passed. On the live site an emulated Pixel 7 retained its stronger bow, stored its new glaive and inducted a champion whose portrait decoded on an independent desktop. The test entry was removed. Physical device coverage remains open.

## In-game changelog
Published version 20. Archives now opens bundled release notes for versions 14–19, with the newest section expanded. All 37 engine tests, the production build and the browser suite passed. Verified offline reading on an emulated phone and opened the changelog on the live site in desktop and Pixel 7 browser profiles. Physical phone coverage remains open.

## Difficulty modes and recurring final boss
Published version 21. Continued journeys guarantee a final boss rematch after 10, 15 and then every 20 completed non-final fights. Prize wheels finish first; defeats against the Sovereign keep the rematch available. Prestige resets the cycle and retains the chosen difficulty. Settings offer Easy (previous scaling), Hard (default) and Brutal between fights. All 39 engine tests, the build and browser suite passed, including four consecutive rematch cycles, a campaign and prestige via UI, and 200 seeded Easy campaigns. Verified a guaranteed Brutal Sovereign rematch with 161 HP in a phone profile on the public site. Physical device coverage remains open.

## Design critique fixes
An Impeccable design critique of version 21 scored the UI 19/40. This update fixes eight of its nine top findings:
- The race result no longer shows a broken character. A test now rejects that character anywhere in the source.
- The Weapon and Power count wedges read as outcomes (Armed, Unarmed, No powers, 2 powers). Saved roll names are unchanged.
- Spin and Strike stay inside a 1440x900 screen. The dial sizes to the window height and fight paintings shrink on short screens without distortion.
- The landed wedge stays highlighted for 750 ms before the result opens. Reduced motion skips the wait. Rare and better results take their rarity colour. Enemies and guardians get their own reveal with their painting.
- Finishing creation opens a Your hero summary with health, powers, weapon and weakness.
- Erase, cloud load and import now confirm inside the game, naming the character affected. New journey moved to a separate Start over section.
- Keyboard focus returns to the next action after every re-render and dialog. Space spins the wheel. Result dialogs are named by their outcome.
- Phone text is at least 11 px and buttons are at least 44 px tall. The breadcrumb is hidden on phones.
The crowded-wheel finding was not changed: the caption test requires every wedge to carry an outward-reading label. All 41 engine tests, the production build and the browser suite passed. Physical-device and screen-reader coverage remain open.

## Exploratory playtest
Scripted play ran ten random sessions of 60 to 400 actions on desktop and phone sizes, reaching level 6 with six bosses defeated. No page errors, broken text, stuck screens, invalid saves or horizontal overflow appeared. Targeted checks passed for: defeat and revival; permadeath; five kinds of damaged save; bad, invalid and oversized imports; export and re-import; a full storage quota; saving before the spin animation ends; Space and Escape keys; phone character creation by touch; and offline play. One bug was fixed: error toasts showed raw browser text such as "SyntaxError: Unexpected token" or "Failed to fetch". Players now see plain messages for unreadable files, full storage and an unreachable cloud. The browser suite checks the unreadable-file message. On a 375x667 phone, the Spin button starts 1 px below the first screen.

## Combat balance and P2 critique fixes
The critique claim that road enemies could not survive was confirmed. Under the old rules on Hard, heroes hit road enemies 92 to 95% of the time and killed 82% of region 0 enemies in one blow. Hit rolls now use D20 plus half Attack (or full Magic) against a defense of 13 + region + difficulty step (+1 for guardians). Enemy base health went up: road 24, guardians 30. In seeded campaign simulations on Hard, every run still reached the ending. The road enemy hit rate fell to about 80 to 88%, one-blow kills at region 0 fell to about 45%, guardians are won about 92% of the time, and the final boss about 52 to 73%. Easy is unchanged at a 98% final-boss win rate. On Brutal, 85 of 100 runs reach the ending (83 before), but guardian wins fell from 67% to 48%. All sixteen P2 findings from the 2026-12-14 critique are addressed (see the Version 22 changelog). Battle now spins the enemy wheel automatically, and a new Quick results setting is off by default. Because a Battle roll now opens a fight, the three browser checks that expect one result window fix the roll to Treasure. 42 engine tests, the production build and the browser suite passed. A 300-action random playtest found no game errors. Physical-device and screen-reader coverage remain open.

## Omen and Evolve descriptions, phone test build
Omen now lists its stakes on the screen and on its buttons (+1 luck for good, a D100 plus luck roll needing 45 that wins 18 gold or costs 4 health, the Curse Wheel). Evolve names the four permanent bonus types and that a character evolves once. A real-device check on a Galaxy S25 Ultra was not possible: the phone was away from this computer, and adb (installed through winget) saw no device. Instead, a relative-path build was published as a private Claude artifact for the owner to open on the phone. The same files were played locally at 412x891 from creation through a guardian fight with no console errors or sideways overflow. The artifact frame refuses service workers, which exposed a raw browser error in the offline-cache toast; it now reads "Offline play isn't available here. Your progress still saves on this device." The artifact itself was not opened here, because the test browser is not signed in to claude.ai. Physical-device coverage stays open until the owner reports back.

## Phone feedback round
From the owner's phone test: the final creation roll (weapon or fist mastery) went straight to the hero summary without showing its result. It now opens the usual result window first, with a Meet your hero button, and the summary's Weapon row includes mastery. Ranked wheels now use a brass-to-ember colour ramp (Option B of a mockup the owner approved). It is built in originChoices, so creation, training practice and weapon mastery wheels all share it, and wedges carry their own caption ink for contrast. 43 engine tests, the build and the browser suite passed. The private artifact phone build was republished.

## Road Wheel odds
Train's base weight rose from 12 to 18 (about 14% of road spins for an ordinary fate). Relic damage no longer feeds the luck term that raises Discovery, Treasure, Omen and rarer-relic odds. Fate's road tilt is halved and now favors Treasure, Sanctuary and Train rather than Discovery. Chosen one road odds went from Discovery 28%, Treasure 22% and Battle 4% to Discovery 15%, Treasure 18%, Train 19% and Battle 9%. A test covers the fate and relic rules. 44 engine tests, the build and the browser suite passed.

## Playtest bug fixes
Two playtest agents played through the real UI on Hard. One won the campaign and prestiged three times. The other chose Continue the journey and played to level 12 through three Sovereign rematches. Neither found console errors, stuck states or broken text. They reported 15 bugs; all were confirmed in the source and fixed. The fifth-boss branch now advances the region when the kill was the region guardian. Enemy wheels stop serving region guardians between the fifth kill and the finale, and ladder score caps guardian kills at five. The Sovereign win and continueJourney restore health and mana. Prestige goes through askFirst and prestigeHero, which keeps permadeath, the bestiary and earned achievements (new `earned` save field, defaulted for old saves). Celestial is now a prestige-only origin race; the legacy Starseer class stays on legacy saves only. Battle, ruins and pilgrim XP texts include the 5 travel XP. The curse ticks per Road Wheel spin, lastTaken includes the Bloodbound cost, and the fight labels, plurals, journal and bestiary counts and rank rows were corrected. Three regression tests were added. 47 engine tests, the build and the browser suite passed. The owner then chose fixes for the design problems (see the next section).

## Playtest design changes
Owner's choices, all implemented:
- Prestige adds +N to the five attribute ranks inside rankAdjustment, capped at 15, so the sheet, training and combat agree. A star badge sits beside the level and on the Character page.
- A lost Sovereign rematch sets rematchWait to 3. It counts down per Road Wheel spin, and rematchReady waits for it. This is a new save field, defaulted for old saves.
- Temper cost is 15 + 5 per temper.
- Potions heal 30% of max health.
- With every relic owned, the Treasure Wheel offers a purse, a moon shard cache or a master smith.
- Hit rolls of 1 to 3 always miss.
- Heroes whose five rolled attributes sum to 20 or less (about 16% of ordinary-fate rolls) get 2 skill points and a potion.
- Training skips base rank 15.
- Post-victory guardians rotate by bossesDefeated.
- Rest is hidden at full health and mana.
- The Bestiary, World map and ending labels are fixed.

Four existing tests encoded the old rules and were updated: Rest always offered, retraining a rank-15 Strength, rematch due right after a loss, and the browser training-track check. One new test covers the design rules. 48 engine tests, the build and the browser suite passed. The prestige badge and confirmation text were checked in the dev preview. Balance after these changes has not been re-simulated, and physical-device coverage stays open.

## 2026-12-14 - Public playtest release
Published Sites version 22 to the existing public URL with the same D1 binding and migrations. All 48 engine tests, the hosted build and the browser suite passed. A fresh Edge session emulating Pixel 7 loaded the live wheel. The live index-CGzsLMjB.js and sw.js matched the supplied release byte for byte. The leaderboard returned HTTP 200 and valid JSON. Physical phone testing remains open.

## 2026-12-15 - Combat changes, bug fixes and balance simulation
Playtest round (a hand-played Golem plus three scripted agents on Easy/Hard/Brutal) found that fights were "press Strike until it ends" and bosses fell by about level 5. Changes: heavyTurn/enraged helpers shared by the engine and battle card; Guard braces on telegraphed heavy turns (70% less damage, half-strike counter); boss heavy blows x1.5, 30% per-hit cap and enrage below half health; damage reported after caps; top-bar gold kept current behind popups; relic equip toast. 51 engine tests (3 new), the build and the Edge/Firefox/WebKit browser suite passed. The new `scripts/simulate.mjs` (150 campaigns per cell, seed 7) shows Sovereign win per attempt, telegraph-aware vs plain striking: Easy 100% vs 75%, Hard 86% vs 49%, Brutal 14% vs 12% (deaths per campaign 8.4 vs 22.8). Open: Brutal is hard for everyone (owner call), and the Hard naive rate (about 50%) may be too punishing for players who ignore telegraphs. Physical-device coverage stays open.
Follow-up: owner asked to limit the boss toughening to Hard and Brutal; Easy bosses keep the old numbers (52 engine tests pass).
Second playtest pass: a Gnome caster (3 powers) played in the browser on Hard cleared three guardians with Starfall; all 12 menu screens opened with no console errors; a simulated audit of all 100 powers found each one deals damage and applies its effect. Findings are in HANDOFF section 7. 52 engine tests, the build and the Edge/Firefox/WebKit suite passed.
Owner chose options A + C for magic: spells never miss or graze, and Cast and power damage ranges show on Character and Inventory (a browser check confirmed both pages, and that a hero with no powers sees none). Simulator: casters clear physical-resistant monsters in about 2.0 turns instead of 3.4; Hard Sovereign wins unchanged (88%). 54 engine tests passed.
Owner chose a shop as the gold sink (Version 24): a Merchant road wedge selling potions, vigor tonics, moon shards and one relic, with prices in `shopPrice()`. A prize wheel spin was dropped because the save format does not allow resuming a prize wheel into a choice. Merchant weight grows with carried gold; a first flat weight diluted Train and Treasure and cost win rate. 55 engine tests, the build and the Edge/Firefox/WebKit suite pass, and a dev-server check bought a tonic (gold 120 to 106) with the shop staying open. Simulator (150 campaigns, seed 7): Hard telegraph-aware 89% (was 86%), Brutal 17% (was 14%); plain-striking players do worse (Hard 36%, was 49%) because the simulated policy drinks the extra potions instead of bracing. Shop spending is about 65 gold per campaign on Hard. Physical-device coverage stays open.
Merchant follow-up: repeat purchases of the same potion, tonic or shard cost 2 gold more within a visit, and only one relic is sold per visit (new `shopBought` visit record with a save migration). 57 engine tests pass.
Version 25: Dodge now sets a guaranteed critical hit for the next Strike or Cast (simulator `dodger` policy: Hard 79% Sovereign wins per attempt), skill perks at 5 and 10 points, prestige boons chosen from three, Quick results on by default and also skipping popups for road stops with their own choice card, Heart lantern heals 12 and Aether current restores 6 mana. New saves fields `edge` and `boons` migrate from older saves. 61 engine tests pass. Simulator (150 campaigns, seed 7): Hard telegraph-aware 92%, plain striking 50%; Brutal 19% vs 13%. A dev-server check showed the perk list, the boon page and its confirmation, and a road landing opening its choice card with no popup. Physical-device coverage stays open.
Version 26: Quick results swallowed the rolled weapon's picture and description (a Common weapon counted as a plain result). Weapons now always open their window and creation rolls are never turned into messages. A new browser check rolls a real weapon with quick results on and fails without the fix. Android app wrap is recorded as a pending task.
Developer wheel tester added behind a password in Settings: any catalog wheel can be spun once, 10 or 100 times with a result card and a tally against expected odds, without touching saves. A unit test covers the hash lock; a browser test checks it is hidden when locked, spins the Weapon type wheel ten times and verifies saves are unchanged. 62 engine tests and the Edge/Firefox/WebKit suite pass.
Version 27: Strike, Cast and power buttons show their damage range against the current foe (weakness or resistance, boss hit cap and remaining health included). A test compares the shown Cast range with real fights against a weak, a resistant and a neutral foe; a phone-width check showed no overflow. 63 engine tests pass.
