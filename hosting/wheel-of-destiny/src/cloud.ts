import { validate } from "./save.ts";
import type { State } from "./engine.ts";
export function newCode() {
  return [...crypto.getRandomValues(new Uint8Array(24))]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export async function remote(
  code: string,
  slot: number,
  state?: State,
  revision?: number,
) {
  if (!/^[a-f0-9]{48}$/.test(code))
    throw Error("Enter the 48-character sync code.");
  const r = await fetch("./api/saves/" + slot, {
    method: state ? "PUT" : "GET",
    cache: "no-store",
    headers: {
      Authorization: "Bearer " + code,
      "Content-Type": "application/json",
    },
    body: state ? JSON.stringify({ revision, state }) : undefined,
  });
  if (r.status === 409)
    throw Error(
      "A newer cloud save exists. Download it or export your local copy first.",
    );
  if (r.status === 404 && !state) return null;
  if (!r.ok || !r.headers.get("content-type")?.includes("application/json"))
    throw Error("Cloud server unavailable. Your local adventure is saved.");
  const result = await r.json();
  return { state: validate(result.state), revision: Number(result.revision) };
}
