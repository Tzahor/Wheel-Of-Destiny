import { weaponByName } from "./armory.ts";
import { escapeText } from "./markup.ts";

// Illustrations use a shared metal, leather and brass palette like the wheel.
const steel = "url(#weapon-steel)", gold = "url(#weapon-gold)", wood = "#936341";
const path = (d:string, fill = steel) => '<path d="' + d + '" fill="' + fill + '"/>';
const line = (d:string, color="#f3d99d", width=1.6) =>
  '<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="' + width + '"/>';
const circle = (x:number,y:number,r:number,fill:string) => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const grip = path("M-4 26H4L3 55H-3Z",wood) + line("M-3 32l6-3m-6 9l6-3m-6 9l6-3m-6 9l6-3","#d4af72") + circle(0,56,4,gold);
const staff = path("M-2.4-49H2.4L2 56H-2Z",wood) + line("M0-40V46","#c9a778",1);
const guard = path("M-19 28l4-6 13 1 2-3 2 3 13-1 4 6-17-2Z",gold);
const blade = (d:string) => grip + guard + path(d) + line("M0 19V-29","#f4f1d7",1);
const pole = (d:string) => staff + path(d) + path("M-4-22h8v7h-8Z",gold);
const bow = (d:string) => path(d,wood) + line("M0-55L-9 0 0 55","#e3dabd",1) + line("M-15-2H21m-3-3 4 3-4 3","#dfcb9a");
const shield = (d:string) => path(d,gold) + '<g transform="scale(.83)">'+path(d,"#42616a")+'</g>' +
  path("M0-34 4-8 15 0 4 5 0 30-4 5-15 0-4-8Z",gold);
const gem = path("M0-53 12-38 7-20-6-20-12-38Z","#71bec6") + line("M0-52 4-37 0-22-5-37Z");
const ring = (r:number) => circle(0,0,r,gold)+circle(0,0,r-5,"#24333a");
const fan = path("M0 32-36-12Q-20-43 0-45Q25-42 37-12Z",steel) + line("M0 30-28-18m28 18v-39m0 39 27-18M0 30-13-32m13 62 14-61", "#9d773b") + circle(0,32,3,gold);
const art: Record<string,string> = {
  sword:blade("M-5 22V-39L0-57 5-39V22Z"), greatsword:blade("M-8 22V-39L0-60 8-39V22Z"),
  saber:blade("M-4 22Q6-13 17-56Q19-25 5 22Z"), rapier:blade("M-2 22 3-59 2 22Z")+line("M-15 24Q-23 45 1 49","#d5ae6d",3),
  dagger:blade("M-6 22-5-10 0-34 7-9 6 22Z"), kris:blade("M-5 22Q-12 8-4-4T1-30L4-45Q9-32 5-20T6-2Q11 9 5 22Z"),
  spear:pole("M0-59 8-37 2-24-3-24-8-37Z"), glaive:pole("M-4-18Q-17-38 9-60Q6-43 11-36L4-19Z"),
  scythe:pole("M-4-26-5-40Q18-53 39-17Q22-35 0-31Z"), fork:pole("M-14-54-8-36-2-30-2-55 1-61 4-30 10-37 14-54 15-35 4-22-4-22-15-35Z"),
  axe:pole("M-3-40Q11-41 23-54Q36-35 21-17Q14-29-4-28Z"), pick:pole("M-22-28Q-8-50 4-39L24-32 24-25 2-31Z"),
  hammer:pole("M-22-44H20L24-38V-25H-21L-24-30Z"), mace:pole("M-4-19-14-30-10-49-3-42 0-57 5-43 11-48 15-33 5-19Z"),
  club:staff+path("M-4 23Q-18-16-12-44Q-10-58 3-52Q18-47 10-23L4 23Z",wood),
  bow:bow("M0-56Q43-6 0 56Q56 0 0-56Z"), recurve:bow("M0-56Q-2-48 10-40Q39-3 10 38Q-2 48 0 56Q8 46 17 39Q41 0 17-41Z"),
  crossbow:staff+path("M-34-11Q0-46 34-11Q0-34-34-11Z",wood)+line("M-34-11 0 6 34-11M0-45V5"),
  sling:line("M-11 45Q-30 9-12-31Q1-44 8-28Q25 7 18 44",wood,4)+path("M-12-28Q0-43 11-27Q1-11-12-28Z",wood),
  staff, tonfa:staff+path("M0 12H23V19H0Z",wood), chain:line("M0 32Q-25 5-2-10T12-47","#c7b77c",4)+grip+circle(12,-48,8,steel),
  flail:staff+line("M0-48Q20-52 24-22","#c7b77c",3)+circle(24,-16,9,steel),
  rope:line("M-15 39Q-37 18-13 1T12-29Q22-52 31-41",wood,3)+path("M26-36 35-48 37-34 29-27Z"),
  sickle:grip+path("M-3 27V-8Q-27-37 5-48Q27-53 30-30Q16-46 3-32Q-5-22 5-11L4 27Z"),
  chakram:ring(33), boomerang:path("M-36-21Q-33-30-24-22L6 0 31-20Q40-23 35-13L10 20Q7 24 1 21Z",wood),
  hook:blade("M-4 22-4-38Q-4-57 10-54Q21-50 12-36Q14-50 6-47L4 22Z"),
  claws:path("M-17 33-22 0-15-42-9-12-2-54 2-14 14-46 11-5 20-20 18 12 9 31Z"),
  sai:grip+path("M-3 26-17 8-15-9-10 7-3 11 0-46 3 11 10 7 15-9 17 8 3 26Z"),
  katar:path("M0-53 12-4 5 7 3 0-3 0-5 7-12-4Z")+path("M-11-3h4v39h-4zm18 0h4v39H7zM-7 15H7v5H-7Z",gold),
  fan, tube:staff+path("M-4-55h8v100h-8Z",wood)+line("M0-45v79"),
  oar:staff+path("M-3-13-13-33-10-54H8L13-34 3-13Z",wood),
  crook:staff+line("M0-42Q0-68 17-55Q25-46 15-40",wood,5),
  wand:staff+gem, scepter:staff+circle(0,-37,13,gold)+circle(0,-37,8,"#82ccd1"),
  chalk:path("M-7 34-6-31 0-39 7-30 8 34Z","#e8dfcc")+line("M-3-24v49","#aea68f"),
  bell:path("M-23 12Q-14 3-13-13Q-12-26 0-26Q14-26 15-12Q15 4 23 12Z",gold)+circle(0,15,4,gold)+path("M-3-26v-14h6v14Z",wood),
  orb:circle(0,-5,24,"#86afdc")+line("M-17-8Q-13-23 1-24","#e2f0ff",3)+path("M-20 26-12 13 0 20 12 13 20 26Z",gold),
  book:path("M-30-30Q-14-38 0-27Q13-36 30-29V26Q15 20 0 31Q-16 21-30 27Z","#dec99f")+line("M0-26v55m-24-47 16 2m14-1 16-3m-46 12 15 2m15 0 16-3","#836344"),
  dream:ring(22)+line("M-17-12 17 12 0-21-13 16 20-5-20-5 13 16ZM-11 21l-4 21m15-20v28m11-29 4 21"),
  lantern:path("M-15-20H15L19 20 10 29H-10l-9-9Z",gold)+path("M-10-13H10l2 27H-12Z","#ffda80")+line("M-10-22Q-10-47 0-46Q12-45 10-22M0-12v27"),
  censer:line("M0-44-22 4m22-48L21 4m-21-45V4")+path("M-23 4H23Q17 27 0 28Q-18 26-23 4Z",gold),
  drum:path("M-25-15Q0-26 25-15V19Q0 32-25 19Z",wood)+line("M-24-14Q0-3 24-14m-46 2 7 29 10-25 9 27 12-30"),
  harp:path("M-23 28-24-33Q-7-20 23-30Q33-7-14 32Z",gold)+line("M-14-23v47m8-45v36m8-35v26m8-27v17"),
  mirror:grip+circle(0,-4,26,gold)+circle(0,-4,21,"#9cbbc3")+line("M-14 0 3-17m-9 22L12-13"),
  compass:ring(27)+path("M0-23 6-3 22 0 4 5 0 23-5 5-22 0-5-3Z",gold),
  conch:path("M-31 17Q-35-14-8-30Q15-44 25-21Q32-1 9 7L34 17 33 23 0 16Q-14 33-31 17Z","#e3ba97")+line("M-20 13Q-25-7-9-16Q8-25 12-13Q13-5 2-2"),
  brush:staff+path("M-4-24Q-14-36 2-58Q1-49 7-41Q12-30 4-24Z","#dbd1ba"),
  tuning:staff+path("M-14-55h5v26Q0-21 9-29v-26h5v30Q0-11-14-25Z"),
  tower:shield("M-24-44H24V23L0 43-24 23Z"), kite:shield("M-30-31Q0-48 30-31Q26 9 0 46Q-26 13-30-31Z"),
  buckler:circle(0,0,30,gold)+circle(0,0,25,"#455d68")+circle(0,0,12,steel),
  fist:path("M-19 16-23-8-17-17-12-13-9-24-2-25 1-18 4-26 11-24 13-18 19-18 23-9 18 16 9 31-10 31Z"),
  ram:path("M-9 42-9-41 0-50 10-42 10 42Z",wood)+path("M-12-30v-15l13-9 12 10v14Z")+line("M-9 8h19m-19 20h19","#d9b573",4),
  saw:grip+path("M-6 27-9-42 3-55 7-42 2-40 8-33 2-29 9-22 3-18 9-11 3-6 9 0 4 5 10 14 5 25Z"),
};
art.twins = '<g transform="translate(-12 0) rotate(-15) scale(.8)">'+art.saber+'</g><g transform="translate(13 0) rotate(15) scale(.8)">'+art.saber+'</g>';
const groups: Record<string,string> = {
  glaive:"Iron glaive|Guisarme|Billhook|Halberd", spear:"Partisan|Boar spear|Pike|Throwing spear|Harpoon|Shield lance",
  scythe:"War scythe",fork:"Trident|Ranseur|Guardian fork|Antler fork",greatsword:"Claymore|Greatsword",
  axe:"Battle axe|Poleaxe|Anchor axe",hammer:"Maul|War hammer|Shell mallet",mace:"Flanged mace|Morning star",
  sword:"Longsword|Moonblade|Bamboo blade",saber:"Falchion|Cavalry saber|Talon cleaver",rapier:"Rapier|Estoc",
  dagger:"Stiletto|Tanto|Parrying dagger|Kukri|Crescent knife|Hex needle",kris:"Kris",katar:"Katar",sai:"Sai",
  chain:"Meteor chain|Whip sword",rope:"Rope dart|Ribbon blade",sickle:"Chain sickle",chakram:"Chakram",
  hook:"Hook sword",twins:"Twin sabers",claws:"Claw gauntlets",fan:"Needle fan|Steel fan",bow:"Ash bow|Longbow|Flatbow",
  recurve:"Recurve bow|Horn bow",sling:"Sling",tube:"Blowpipe|Glass flute|Bone whistle",boomerang:"Boomerang",crossbow:"Wrist crossbow",
  staff:"Quarterstaff|Threefold staff|Dueling cane",tonfa:"Tonfa",oar:"River oar",crook:"Shepherd crook",flail:"Wicker flail",
  wand:"Star wand|Crystal rod",scepter:"Moon scepter",chalk:"Rune chalk",bell:"Oracle bell",orb:"Prism orb",book:"Spellbook",
  dream:"Dreamcatcher",lantern:"Spirit lantern",censer:"Ember censer",drum:"Thunder drum",harp:"Echo harp",mirror:"Sun mirror",
  compass:"Astral compass",conch:"Tide conch",brush:"Seal brush",tuning:"Storm tuning fork",tower:"Tower shield|Pavise",
  kite:"Kite shield",buckler:"Buckler|Spiked targe",fist:"Iron knuckles|Stone gauntlet",pick:"Siege pick|Dwarven mattock",
  ram:"Breaching ram",club:"Stone club",saw:"Obsidian saw",
};
const designs = new Map(Object.entries(groups).flatMap(([key,names]) => names.split("|").map(name => [name,art[key]] as const)));
export function weaponPicture(name:string) {
  const drawing = designs.get(name);
  if (!drawing || !weaponByName.has(name)) return "";
  return '<svg class="weapon-picture" role="img" aria-label="' + escapeText(name) +
    '" viewBox="-100 -68 200 136"><defs><linearGradient id="weapon-steel"><stop stop-color="#6c808e"/><stop offset=".45" stop-color="#ecf1e9"/><stop offset=".52" stop-color="#a8c1c8"/><stop offset="1" stop-color="#637880"/></linearGradient><linearGradient id="weapon-gold"><stop stop-color="#95703b"/><stop offset=".5" stop-color="#ead297"/><stop offset="1" stop-color="#bc985b"/></linearGradient></defs><g fill="none" stroke="#88774e" opacity=".35"><circle r="49"/><circle r="53" stroke-dasharray="1 6"/></g><g transform="rotate(32)" stroke="#392f26" stroke-width="1.4" stroke-linejoin="round">' + drawing + '</g></svg>';
}
