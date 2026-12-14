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
  const title = rankNames(stage)?.[Number(value) - 1];
  return title ? title + " (" + value + "/15)" : value;
}

// Reserve two percentage points per choice; distribute the remainder by merit.
export function rankedOdds(shape: number[]) {
  const total = shape.reduce((a, b) => a + b, 0);
  return shape.map((n) => 2 + ((100 - 2 * shape.length) * n) / total);
}

export function rankTier(rank: number) {
  if (rank >= 15) return "Mythic";
  if (rank >= 13) return "Legendary";
  if (rank >= 10) return "Epic";
  if (rank >= 7) return "Rare";
  if (rank >= 4) return "Uncommon";
  return "Common";
}
