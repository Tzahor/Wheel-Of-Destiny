# Architecture
TypeScript and Vite build a static offline-first client. A single reducer owns game mutations. The wheel's geometry and probability sampling consume the same normalized spans. The UI freezes the wheel during a spin, commits the selected outcome and persists the state before the reveal. Dice and content have no browser dependencies. Native CSS, vector paths and Web Audio keep the runtime small. The browser stores three independent versioned snapshots with previous-good backups. Optional cloud storage uses authenticated per-user rows and revision checks. Static assets can be served by any HTTPS host.

## Source map
- src/content.ts defines the regions, ancestry and class pools, seven rarity levels, relics and basic road weights. Add an outcome with a positive weight, a known icon and player-facing text.
- src/wheel.ts calculates spans, selects a weighted result and derives its rotation under the pointer. It also provides injectable-randomness dice rolls. src/dial.ts renders the same spans.
- src/engine.ts owns campaign phases, legal transitions, combat resolution, creation, training and XP. src/threads.ts implements the secondary wheel chains, choices and contracts.
- src/inventory.ts controls item rolls, affixes, requirements, set matching and crafting costs. src/attributes.ts derives combat and exploration values from the saved build.
- src/main.ts renders screens, binds controls, sequences spin reveals and queues cloud writes. src/audio.ts creates sounds after interaction.
- src/save.ts validates the shared local and server-facing format. When adding persistent fields, introduce a save migration and cover it with a recovery test. Version 1 is the first public format.
- scripts/server.mjs serves the built client and stores one JSON snapshot per hashed bearer token and slot. Writes compare the expected revision and replace the file by rename. Deploy one process against persistent storage.
- scripts/cache.mjs fingerprints the production shell and assets. The service worker caches the shell and bypasses the save API. Static hosts should serve the service worker with revalidation enabled.

## Extending a wheel
Add its options in content.ts or threads.ts, make it reachable through an engine transition and define every outcome's effect. Include its phase in validation and add a test that reaches it through player choices. Keep all player-controlled values escaped at HTML boundaries. Run the production browser suite after changing spin geometry or save behavior.
