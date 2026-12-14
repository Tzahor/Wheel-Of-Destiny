import { colors, type Outcome } from "./content.ts";

const groups = {
  Durability: ["Frail", "Glass bones", "Paper skin", "Brittle scales", "Hollow shell", "Cracked carapace", "Thin hide", "Porcelain heart", "Splintered frame", "Ashen blood", "Fraying flesh", "Frost fissures", "Moon fever", "Sun blight"],
  Speed: ["Clumsy", "Leadfoot", "Stone joints", "Iron shackles", "Frozen ankles", "Heavy wings", "Tangled roots", "Sluggish pulse", "Broken stride", "Sleepwalker", "Tarbound", "Earthbound", "Gravel gait", "Gravity curse"],
  Mana: ["Arcane drain", "Leaking aura", "Mana thirst", "Hollow conduit", "Spell hunger", "Fading sigil", "Rune rot", "Broken focus", "Astral static", "Soul fissure", "Arcane fever", "Starved familiar", "Twilight debt", "Phantom toll"],
  Strength: ["Withered grip", "Wax muscles", "Borrowed might", "Feeble arms", "Silken sinew", "Waning vigor", "Rust touch", "Wilted marrow", "Shaking hands", "Spent fury", "Faltering pulse", "Faded giantblood", "Sapped spirit", "Cinder fatigue"],
  Intelligence: ["Clouded mind", "Dream haze", "Echo thoughts", "Fickle memory", "Mistbound sight", "Rune blindness", "Scattered focus", "Prophetic noise", "Mirror doubt", "Whisper curse", "Mind fog", "Fractured recall", "Oracle fatigue", "Labyrinth mind"],
} as const;
const effects = new Map<string, keyof typeof groups>();
for (const [group, names] of Object.entries(groups))
  for (const name of names) effects.set(name, group as keyof typeof groups);
export const weaknessEffect = (name: string) => effects.get(name);
export function weaknessDescription(name: string): string {
  const recovery = " Training this attribute replaces its starting penalty.";
  switch (weaknessEffect(name)) {
    case "Speed": return (name === "Heavy wings" ? "Your wings weigh you down." : "Your movements are slower.") + " Subtract 2 from your Speed roll, reducing your dodging ability." + recovery;
    case "Durability": return "Your body struggles to absorb blows. Subtract 2 from your Durability roll, reducing starting health and potentially armor." + recovery;
    case "Strength": return "You struggle to put force behind a blow. Subtract 2 from your Strength roll, reducing physical attack." + recovery;
    case "Intelligence": return "Concentration takes extra effort. Subtract 2 from your Intelligence roll, reducing magic strength." + recovery;
    case "Mana": return "You begin your adventure with 1 less mana. Normal regeneration restores it.";
    default: return "You have no weakness penalty.";
  }
}
export function weaknessWheel(): Outcome[] {
  return [...effects.keys(), "None"].map((name, i) => {
    const effect = effects.get(name);
    return {name, label: effect ? name : "No weakness", weight: effect ? 1 : 30,
      rarity: "Common", color: colors[i % colors.length], icon: "shield",
      detail: weaknessDescription(name)};
  });
}
