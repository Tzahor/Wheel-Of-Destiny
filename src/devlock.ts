// A client-side gate for the developer tools. The source is public, so this only keeps casual players
// out; the tools never touch saves or the server. Change the password with scripts/set-dev-password.mjs.
export const devHash = "ff306a1bccfb8cb5e602038a588868ee9f6cac01ffb66e2c5f5ab2be410d24de";
const salt = "wheel-of-destiny-developer";
export async function hashPassword(password: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt), iterations: 150000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export const checkDevPassword = async (password: string) => (await hashPassword(password)) === devHash;
export const devUnlocked = () => { try { return localStorage.getItem("fate-dev") === devHash; } catch { return false; } };
