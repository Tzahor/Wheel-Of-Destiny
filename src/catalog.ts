import { originChoices } from "./origin.ts";
import { regions, relics, stages, type Outcome } from "./content.ts";
import { fresh, wheel } from "./engine.ts";
import { threadWheel, threadNames } from "./threads.ts";
export function catalog() {
  const result: { group: string; name: string; choices: Outcome[] }[] = [];
  const add = (group: string, name: string, choices: Outcome[]) =>
    result.push({ group, name, choices });
  for (const label of [
    "Race",
    "Fate",
    "Power count",
    "Power 1",
    "Power 1 strength",
    "Power 1 control",
    "Weakness",
    "Strength",
    "Intelligence",
    "Speed",
    "Durability",
    "Combat mastery",
    "Weapon",
    "Weapon type",
    "Fist mastery",
  ])
    add(
      "Character creation",
      label
        .replace("Power 1", "Power selection")
        .replace("selection strength", "strength")
        .replace("selection control", "control"),
      originChoices(label),
    );
  const s = fresh("Reference", false);
  s.luck = 0;
  add("Adventure", "Exploration", wheel(s));
  add(
    "Adventure",
    "Exploration · five bosses defeated",
    wheel({ ...s, bossesDefeated: 5 }),
  );
  add("Adventure", "Treasure", wheel({ ...s, phase: "loot" }));
  add(
    "Adventure",
    "Treasure · all relics owned",
    wheel({ ...s, phase: "loot", bag: [...relics] }),
  );
  regions.forEach((r, region) => {
    add(
      "Adventure",
      "Enemy · " + r.short,
      wheel({ ...s, phase: "enemy", region }),
    );
    add(
      "Adventure",
      "Boss · " + r.short,
      wheel({ ...s, phase: "enemy", steps: 4, region }),
    );
  });
  for (const name of threadNames) add("Adventure", name, threadWheel(name));
  stages.forEach(([name], stage) => {
    const reference = { ...s, phase: "creation" as const, stage, prestige: 1 };
    add("Legacy character creation", name, wheel(reference));
    if (name === "Subrace")
      add(
        "Legacy character creation",
        "Elf subrace",
        wheel({ ...reference, traits: ["Elf"] }),
      );
  });
  return result;
}
