import { spawn } from "node:child_process";
const port = 4173,
  url = "http://127.0.0.1:" + port;
async function gameRunning() {
  try {
    const r = await fetch(url + "/manifest.webmanifest", {
      signal: AbortSignal.timeout(1500),
    });
    return (await r.json()).name === "Wheel of Destiny";
  } catch {
    return false;
  }
}
function open() {
  spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url], {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  }).unref();
}
if (await gameRunning()) open();
else {
  const server = spawn(process.execPath, ["scripts/server.mjs"], {
    env: { ...process.env, PORT: String(port), HOST: "127.0.0.1" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  server.stdout.once("data", () => {
    console.log("Playing at " + url + ". Keep this window open while playing.");
    open();
  });
  server.on("exit", (code) => (process.exitCode = code ?? 0));
  process.on("SIGINT", () => server.kill());
}
