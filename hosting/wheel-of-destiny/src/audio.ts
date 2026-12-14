export const prefs = {
  music: 0,
  sfx: 0.35,
  ui: 0.25,
  mute: false,
  reduced: matchMedia("(prefers-reduced-motion:reduce)").matches,
  duration: 2.4,
  quick: false,
};
try {
  const saved = JSON.parse(localStorage.getItem("fate-settings") || "{}");
  for (const key of ["music", "sfx", "ui", "duration"] as const) {
    const value = saved?.[key];
    if (typeof value === "number" && Number.isFinite(value))
      prefs[key] = Math.max(key === "duration" ? 0.3 : 0, Math.min(key === "duration" ? 5 : 1, value));
  }
  for (const key of ["mute", "reduced", "quick"] as const)
    if (typeof saved?.[key] === "boolean") prefs[key] = saved[key];
} catch {
  /* Restore defaults after a damaged preference file. */
}
let ctx: AudioContext | undefined;
let tune: ReturnType<typeof setInterval> | undefined;
export function tone(
  hz: number,
  length = 0.12,
  channel: "music" | "sfx" | "ui" = "sfx",
) {
  if (prefs.mute || !prefs[channel] || typeof AudioContext === "undefined")
    return;
  ctx ??= new AudioContext();
  void ctx.resume();
  const oscillator = ctx.createOscillator(),
    gain = ctx.createGain();
  oscillator.frequency.value = hz;
  oscillator.type = channel === "music" ? "sine" : "triangle";
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    Math.max(0.0002, prefs[channel] * 0.1),
    ctx.currentTime + 0.015,
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + length);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + length + 0.03);
}
export function ambient() {
  if (tune) clearInterval(tune);
  if (prefs.music && !prefs.mute) {
    let n = 0;
    const notes = [146.83, 220, 293.66, 174.61, 261.63, 196, 246.94, 220];
    const play = () => tone(notes[n++ % notes.length], 2.7, "music");
    play();
    tune = setInterval(play, 2200);
  }
}
export function storePrefs() {
  localStorage.setItem("fate-settings", JSON.stringify(prefs));
  ambient();
}
