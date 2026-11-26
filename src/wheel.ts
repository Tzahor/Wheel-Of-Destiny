import type { Outcome } from "./content.ts";
export function spans(items: Outcome[]) {
  const total = items.reduce((v, i) => v + i.weight, 0);
  if (
    !items.length ||
    items.some((i) => !Number.isFinite(i.weight) || i.weight <= 0)
  )
    throw Error("Invalid wheel weights");
  let end = 0;
  return items.map((item) => {
    const start = end;
    end += (360 * item.weight) / total;
    return { item, start, end, percent: (item.weight * 100) / total };
  });
}
export function select(items: Outcome[], random = Math.random) {
  const angle = random() * 360;
  return spans(items).find((s) => angle < s.end) ?? spans(items).at(-1)!;
}
export function landing(start: number, end: number) {
  return (360 - (start + end) / 2) % 360;
}
export function die(
  sides: number,
  mod = 0,
  advantage = 0,
  random = Math.random,
) {
  if (![4, 6, 8, 10, 12, 20, 100].includes(sides))
    throw Error("Unsupported die");
  const roll = () => 1 + Math.floor(random() * sides);
  const rolls = [roll()];
  if (advantage) rolls.push(roll());
  const raw = advantage < 0 ? Math.min(...rolls) : Math.max(...rolls);
  return {
    rolls,
    raw,
    total: raw + mod,
    text:
      "D" +
      sides +
      " [" +
      rolls.join(", ") +
      "] + " +
      mod +
      " = " +
      (raw + mod),
  };
}
