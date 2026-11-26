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
