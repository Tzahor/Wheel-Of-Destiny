# Wheel of Destiny
An English-language fantasy RPG about a wayfarer hunting five bosses to challenge the Sovereign of Ash. Every new character opens on the Race Wheel. Roll one of 24 ancestries, then build your character before entering the March.

## Public phone link
[Play Wheel of Destiny](https://ashen-chronicle-wheel-of-destiny.marinepine.chatgpt.site/). Anyone with the link can play. Open once online to install and cache the game. The hosted edition saves to your device. Use Save slots → Export / Import to move a character. Open Journey → Wheel library to inspect all wheels.

## Play on Windows
Double-click **Play Wheel of Destiny.cmd** in this folder. The launcher opens the local game in your default browser. Keep its terminal window open while playing. This workspace already contains the built game. A fresh source checkout requires Node.js 24 or newer and an internet connection for the first dependency install.

Spin the wheel, read the result, and continue. Open **Balanced path** to change your odds. Complete four paths per chapter to challenge its guardian. **Save slots** holds the character creator, import/export, and cloud controls. The navigation menu on phones opens from the top left.

## Develop and build
Use Node.js 24+ and npm. In PowerShell, run `npm.cmd ci` and `npm.cmd run dev`. Open the address Vite prints. Run `npm.cmd run build` for strict type checking and the production files in `dist/`. Start the production server with `node scripts/server.mjs` and visit `http://127.0.0.1:4173`. The production build includes the service worker.

## Install on a phone or tablet
Serve the production build over HTTPS at the root of a domain. Open that address on the device. Use the browser's install action, or **Share → Add to Home Screen** on iPhone. Finish one online visit before playing offline. Localhost on a phone refers to the phone itself.

## Deploy and synchronize
Static hosting needs only the contents of `dist/` and supports local saves and JSON transfer. For automatic cross-device saves, deploy this repository to a Node host with a persistent disk. Configure the build command `npm ci && npm run build` and start command `node scripts/server.mjs`. Set `HOST=0.0.0.0`, use the host-provided `PORT`, and set `SAVE_DIR` to the mounted persistent directory. Terminate HTTPS at the hosting service or reverse proxy. Use a single server process with this file-backed implementation. Back up the volume. No Supabase account or API credentials are needed.

1. Open the same deployed HTTPS address on both devices.
2. On the PC, open **Save slots → Create cloud copy**. Save the generated private code. Whoever holds this code can read and write the slot.
3. On the phone, select the same numbered slot. Paste the code and select **Load cloud copy**. Confirm replacement of that local slot.
4. Actions save locally first and queue a cloud upload. Reopening the game retrieves newer cloud progress. Offline changes retry after reconnection. If both devices changed independently, export the local copy before choosing the cloud version. A new cloud copy creates a separate branch with a new code.

Keep the same URL and browser profile for local play. Clearing site data erases the local slots. Exporting a save stores an independent JSON backup. For manual cross-device transfer, export on the PC, transfer the file, then import it on the phone.

## Project notes
See GAME_DESIGN.md for mechanics, ARCHITECTURE.md for extension points, TESTING.md for reproducible checks, and PROGRESS.md for remaining work. Original generated illustrations and hand-authored instrument graphics are bundled in public/assets. The local inspiration recording stays outside the release.


## Ranking ladder
Open **Archives → Ranking ladder → Save character to ladder** after creation. Saving again updates that character’s snapshot. The ladder is stored in this browser independently of the three playable slots. Expand an entry to inspect its rolls.
