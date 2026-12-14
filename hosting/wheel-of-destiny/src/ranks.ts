const ranks: Record<string, string[]> = {
  Intelligence: [
    "Clueless",
    "Below Average",
    "Average",
    "Smart",
    "Very Smart",
    "Gifted",
    "Genius",
    "Super Genius",
    "Smartest Alive",
    "Superhuman Intellect",
    "Supercomputer Intellect",
    "Planetary Intellect",
    "Stellar Intellect",
    "Galactic Intellect",
    "Universal Intellect",
  ],
  Strength: [
    "Featherweight",
    "Lightweight",
    "Able Hand",
    "Sturdy",
    "Strongarm",
    "Iron Grip",
    "Boulder Lifter",
    "Gate Breaker",
    "Titan's Might",
    "Mountain Mover",
    "Continent Shifter",
    "World Bearer",
    "Star Forger",
    "Galaxy Bender",
    "Atlas Unbound",
  ],
  Speed: [
    "Slowfoot",
    "Steady Walker",
    "Fleet Walker",
    "Runner",
    "Sprinter",
    "Gazelle Stride",
    "Wind Rider",
    "Arrow Swift",
    "Thunder Runner",
    "Lightning Step",
    "Meteor Stride",
    "Light Chaser",
    "Warp Runner",
    "Time Skipper",
    "Omnipresent",
  ],
  Durability: [
    "Paper Thin",
    "Glass Jaw",
    "Hardy",
    "Leather Hide",
    "Oak Skin",
    "Ironclad",
    "Steel Bastion",
    "Diamond Shell",
    "Siegeproof",
    "Mountain Heart",
    "Meteorproof",
    "Planetary Aegis",
    "Star Core",
    "Cosmic Bulwark",
    "Indestructible",
  ],
  "Combat mastery": [
    "Greenhorn",
    "Drill Recruit",
    "Skirmisher",
    "Duelist",
    "Veteran",
    "Tactician",
    "Blade Captain",
    "Battle Master",
    "War Sage",
    "Arena Legend",
    "Army of One",
    "World Champion",
    "Celestial Marshal",
    "God of War",
    "Unrivaled",
  ],
  "Fist mastery": [
    "Loose Fist",
    "Bare Knuckle",
    "Brawler",
    "Boxer",
    "Counterpuncher",
    "Iron Palm",
    "Stone Knuckle",
    "Ring Master",
    "Dragon Fist",
    "Thunder Palm",
    "Mountain Splitter",
    "World Shaker",
    "Star Knuckle",
    "Void Fist",
    "Limitless Fist",
  ],
  "Weapon mastery": ["Novice Grip", "Apprentice", "Armsman", "Practiced Hand", "Weapon Adept", "Veteran", "Expert", "Arms Instructor", "Master at Arms", "Grandmaster", "Living Arsenal", "Mythic Wielder", "Star Champion", "Cosmic Duelist", "Peerless Master"],
  "Power strength": [
    "Faint Spark",
    "Flicker",
    "Kindled",
    "Steady Flame",
    "Surge",
    "Torrent",
    "Overcharged",
    "Tempest",
    "Cataclysm",
    "Titan Force",
    "Continental Force",
    "Planet Breaker",
    "Star Breaker",
    "Galactic Force",
    "Boundless Power",
  ],
  "Power control": [
    "Wild Surge",
    "Erratic",
    "Unsteady",
    "Focused",
    "Steady Hand",
    "Precise",
    "Fine Tuned",
    "Expert Weave",
    "Perfect Timing",
    "Flawless Flow",
    "Master Weaver",
    "Atomic Precision",
    "Quantum Precision",
    "Cosmic Harmony",
    "Absolute Control",
  ],
};
export function rankNames(stage: string) {
  return ranks[stage.replace(/^Power \d+ (strength|control)$/, "Power $1")];
}
export function displayRank(stage: string, value: string) {
  // Saved rolls keep the wedge names "Yes", "No" and "0"; players read outcomes.
  if (stage === "Weapon") return value === "Yes" ? "Armed" : value === "No" ? "Unarmed" : value;
  if (stage === "Power count") return value === "0" ? "No powers" : value === "1" ? "1 power" : value + " powers";
  const title = rankNames(stage)?.[Number(value) - 1];
  return title ? title + " (" + value + "/15)" : value;
}

// Reserve two percentage points per choice; distribute the remainder by merit.
export function rankedOdds(shape: number[]) {
  const total = shape.reduce((a, b) => a + b, 0);
  return shape.map((n) => 2 + ((100 - 2 * shape.length) * n) / total);
}

// Ranked wheels run from pale parchment (rank 1) through brass to deep ember (top rank).
const rampStops = ["#f3e6c2", "#d9b46a", "#b07436", "#7a2f24", "#2e0f12"].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
export function rankColor(index: number, count: number) {
  const x = (count > 1 ? index / (count - 1) : 0) * (rampStops.length - 1);
  const k = Math.min(rampStops.length - 2, Math.floor(x));
  return "#" + rampStops[k].map((v, i) => Math.round(v + (rampStops[k + 1][i] - v) * (x - k)).toString(16).padStart(2, "0")).join("");
}
// Dark ink on light wedges, cream on dark ones.
export function rankInk(color: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#1b1a14" : "#f7eacb";
}

export function rankTier(rank: number) {
  if (rank >= 15) return "Mythic";
  if (rank >= 13) return "Legendary";
  if (rank >= 10) return "Epic";
  if (rank >= 7) return "Rare";
  if (rank >= 4) return "Uncommon";
  return "Common";
}
