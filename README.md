# Wheel of Destiny

A fantasy role-playing game played by spinning illustrated fortune wheels. Roll a hero, walk the road, fight turn-based battles, collect relics and hunt five guardians to challenge the Sovereign of Ash. Every choice that matters starts with a wheel, and the odds on the wheel match the size of its wedges.

**Play it:** https://tzahor.github.io/Wheel-Of-Destiny/

Open it once online and the game caches itself, so it also works offline. On a phone, use your browser's **Install app** or **Add to Home screen**. When a new version is published, the game installs it by itself, shows a short "Maintenance in progress" box, reloads and reopens your saved hero.

## How the game works
- **Creation:** about ten wheels roll your race (24 ancestries), fate, powers, weakness, five attributes and starting weapon.
- **The road:** each step spins the Road Wheel: Encounter, Discovery, Treasure, Battle, Sanctuary, Omen, Evolve, Merchant or Train. A fuller purse makes merchants more likely.
- **Battles:** Strike, Cast, your powers, Guard, Dodge or a potion. Guardians and the Sovereign telegraph heavy blows; Guarding on the telegraph braces and counters. Spells never miss, and enemies can be weak or resistant to physical or magic damage. Choose Easy, Hard or Brutal.
- **After the Sovereign:** continue the journey for rematches, or prestige for a new Celestial hero with +1 to every attribute.
- **Saves:** three slots saved on your device. Export and Import in **Save slots** move a hero between devices or browsers.

## Develop
Use Node.js 24 or newer.

```
npm ci
npm run dev          # local game with hot reload
npm test             # engine tests
npm run build        # type check and production build in dist/
npm run test:e2e     # browser suite (Edge, Firefox, WebKit via playwright-core)
node --experimental-strip-types scripts/simulate.mjs 150 7   # balance simulator
```

Windows: double-click **Play Wheel of Destiny.cmd** to run the built game locally.

## Publishing
Pushing to `main` runs `.github/workflows/pages.yml`: it installs, runs the tests, builds with a relative base and publishes `dist/` to GitHub Pages. A failing test stops the publish. GitHub caches Pages for about 10 minutes, so phones can take a little longer to see a new version.

GitHub Pages is static hosting, so the global ranking ladder and cloud save restore (which need a server, see `scripts/server.mjs` and `server/`) are not available on this address; local saves and Export/Import work everywhere.

## More documentation
`HANDOFF.md` (setup, rules and owner preferences), `GAME_DESIGN.md` (mechanics), `ARCHITECTURE.md` (extension points), `TESTING.md` (checks), `CHANGELOG.md` (what players see) and `PROGRESS.md` (milestones).

## Licence
Copyright (c) 2026 Tzahor. All rights reserved. The source is visible so the game can be built and hosted; see `LICENSE`. No permission is granted to copy, modify, redistribute or reuse it.
