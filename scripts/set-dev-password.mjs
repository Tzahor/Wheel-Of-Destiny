// Usage: node --experimental-strip-types scripts/set-dev-password.mjs "your password"
// Writes the password's hash into src/devlock.ts. Rebuild and push to publish the new password.
import { readFileSync, writeFileSync } from "node:fs";
import { hashPassword } from "../src/devlock.ts";
const password = process.argv[2];
// The hash is public, so a short password could be guessed offline.
if (!password || password.length < 12) {
  console.error('Usage: node --experimental-strip-types scripts/set-dev-password.mjs "password of 12 or more characters"');
  process.exit(1);
}
const file = new URL("../src/devlock.ts", import.meta.url);
const text = readFileSync(file, "utf8");
const line = 'export const devHash = "' + (await hashPassword(password)) + '";';
const next = text.replace(/export const devHash = "[0-9a-f]*";/, line);
if (!next.includes(line)) { console.error("Could not find devHash in src/devlock.ts; nothing was changed."); process.exit(1); }
writeFileSync(file, next);
console.log("Developer password updated. Rebuild and push to publish it.");
