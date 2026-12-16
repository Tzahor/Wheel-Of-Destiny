# Verification
## Reproduce
Use Node.js 24+ and run `npm ci`, `npm test`, `npm run build`, then `npm run test:e2e`. On Windows PowerShell, use `npm.cmd` if script execution policy prevents npm.ps1. The browser suite launches installed Microsoft Edge by default. To use a Chromium executable elsewhere, set BROWSER_PATH. Install the additional test engines with `npx playwright-core install firefox webkit`. QA starts a temporary local production server on port 4381, configurable with QA_PORT, and writes its cloud fixtures to the OS temp directory.

## Executed on Windows
- TypeScript strict checking and Vite production build passed.
- The Node tests in tests/engine.test.mjs pass (run `npm test` for the current count). Coverage includes seven die types, advantage/disadvantage, normalized wedges and boundary landings, 100,000 seeded draws, a three-second sampling budget, conditional odds, character creation, guardians, progression, side wheels, crafting, selling, affixes, save validation and backup recovery.
- Two hundred seeded campaigns reached the ending with validated state after each transition. This checks state consistency under one simple training and combat policy. It does not measure player enjoyment or difficulty across all builds.
- Playwright drove Edge at 1440 × 960 and a 390 × 844 touch viewport. It inspected the actual SVG wedge under the pointer, attempted duplicate spins, reloaded during animation, exported and reimported JSON, and verified persistence.
- A separate browser context restored a cloud snapshot. The server rejected a stale remote write with HTTP 409.
- A mobile context completed the branching creation sequence, saved the character to the local ranking ladder, and spun again after reloading the production PWA offline.
- Browser controls completed all three chapters and began prestige. Firefox and WebKit each passed a spin, viewport-fit and save-reload smoke test. No unexpected errors were captured by the configured browser error checks.
- Desktop and mobile screenshots are in qa/desktop.png and qa/mobile.png. Visual review led to more readable lower-wheel labels. The decorative ring no longer intercepts input. Missing Web Audio support no longer breaks the reveal.

Creation coverage includes every power count from zero to four on both weapon branches, distinct power selection, racial bonuses, opposed fate probabilities, legacy save migration, ladder identity and per-power combat effects.

## Coverage still open
Physical Android and iOS installation, device audio output, screen-reader navigation, real network handoff between devices, production hosting and sustained performance on low-end phones require separate verification. The desktop/mobile screenshots are browser-emulated viewports. Firefox and WebKit received smoke coverage. The full campaign UI test ran in Edge.

The public edition was checked with a fresh persistent browser profile at phone dimensions. The browser reported zero installability errors and played a spin after an offline reload. Library checks verified 100 choices in each expanded pool and no change to the spin count while browsing. Power-count weights were checked across all 24 ancestries and six fates.
