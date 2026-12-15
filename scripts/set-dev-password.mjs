// Usage: node --experimental-strip-types scripts/set-dev-password.mjs "your password"
// Writes the password's hash into src/devlock.ts. Rebuild and push to publish the new password.
import { readFileSync, writeFileSync } from "node:fs";
import { hashPassword } from "../src/devlock.ts";
const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: node --experimental-strip-types scripts/set-dev-password.mjs "password of 8 or more characters"');
  process.exit(1);
}
const file = new URL("../src/devlock.ts", import.meta.url);
const text = readFileSync(file, "utf8");
writeFileSync(file, text.replace(/export const devHash = "[0-9a-f]*";/, 'export const devHash = "' + (await hashPassword(password)) + '";'));
console.log("Developer password updated. Rebuild and push to publish it.");
