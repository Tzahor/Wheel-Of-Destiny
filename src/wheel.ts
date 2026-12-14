import type { Outcome } from "./content.ts";
// Raise undersized wedges to the floor and divide the rest proportionally.
export function withMinimumOdds(items:Outcome[],floor=2):Outcome[]{
  const total=items.reduce((sum,item)=>sum+item.weight,0);
  if(items.every(item=>100*item.weight/total>=floor))return items;
  const fixed=new Set<Outcome>();let freeWeight=total;
  for(const item of [...items].sort((a,b)=>a.weight-b.weight)){
    if(item.weight/freeWeight*(100-floor*fixed.size)>=floor)break;
    fixed.add(item);freeWeight-=item.weight;
  }
  return items.map(item=>({...item,weight:fixed.has(item)?floor:item.weight/freeWeight*(100-floor*fixed.size)}));
}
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
  const wedges = spans(items);
  return wedges.find((s) => angle < s.end) ?? wedges.at(-1)!;
}
// Without random the pointer lands mid-wedge; with it, anywhere but the outer 8%, so some spins nearly tip over.
export function landing(start: number, end: number, random?: () => number) {
  const at = random ? 0.08 + 0.84 * random() : 0.5;
  return (360 - (start + (end - start) * at)) % 360;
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
