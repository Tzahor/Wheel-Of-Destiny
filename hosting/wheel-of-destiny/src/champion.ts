import type { State } from "./engine.ts";
import { powers } from "./origin.ts";
import { powerByName } from "./armory.ts";
import { weaponPicture } from "./weapon-art.ts";
import { icon } from "./icons.ts";

// Positions in the six-column painted race atlas.
const races = ["Human","Elf","Dwarf","Dragon","Goblin","Orc","Halfling","Gnome","Troll","Ogre","Fae","Tiefling","Centaur","Minotaur","Merfolk","Harpy","Kobold","Golem","Wraith","Dryad","Giant","Naga","Sylph","Phoenix"];
const sigils: Record<string,[string,string]> = {
  burn:["spark","#ff934a"],guard:["shield","#9cb8ea"],summon:["leaf","#a0db85"],
  burst:["star","#dba4ff"],heal:["heart","#efb5b4"],mana:["drop","#7bdbf4"],
  stamina:["leaf","#aee8ba"],sunder:["swords","#ffd784"],drain:["drop","#e68cae"],ward:["shield","#66e1cc"],
};
async function loadImage(src:string) {
  const image=new Image();
  image.src=src;
  await image.decode();
  return image;
}
async function drawSvg(ctx:CanvasRenderingContext2D,markup:string,x:number,y:number,w:number,h:number) {
  const svg=markup.replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" ');
  const image=await loadImage("data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg));
  ctx.drawImage(image,x,y,w,h);
}
export async function championPortrait(s:State) {
  const race=s.rolls[0] || s.traits[0];
  const slot=Math.max(0,races.indexOf(race==="Dragonkin"?"Dragon":race));
  const face=await loadImage("./assets/champions.jpg");
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=224;
  const ctx=canvas.getContext("2d");
  if(!ctx) throw Error("Portrait rendering unavailable.");
  const w=face.width/6,h=face.height/4;
  ctx.drawImage(face,(slot%6)*w,Math.floor(slot/6)*h,w,h,0,0,224,224);
  const abilities=[...new Set([...powers(s.rolls).map(p=>p.name),s.traits[9]].filter(Boolean))];
  const shade=ctx.createLinearGradient(0,146,0,224);
  shade.addColorStop(0,"transparent");shade.addColorStop(1,"#111711");
  ctx.fillStyle=shade;ctx.fillRect(0,146,224,78);
  for(const [i,name] of abilities.entries()) {
    const [symbol,color]=sigils[powerByName.get(name)?.effect || "burst"];
    const x=18+i*26;
    ctx.fillStyle="#171916";ctx.strokeStyle=color;ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(x,204,12,0,2*Math.PI);ctx.fill();ctx.stroke();
    // Small notches distinguish individual powers within the same school.
    const code=[...name].reduce((value,ch)=>(value*31+ch.charCodeAt(0))>>>0,7);
    ctx.fillStyle=color;
    for(let j=0;j<5;j++) if(code & (1<<j)) ctx.fillRect(x-8+j*4,220,2,2);
    await drawSvg(ctx,icon(symbol,20).replace("currentColor",color),x-9,195,18,18);
  }
  const weapon=weaponPicture(s.traits[7]);
  ctx.fillStyle="#18201de8";ctx.strokeStyle="#e3ca89";ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(186,186,32,0,2*Math.PI);ctx.fill();ctx.stroke();
  if (weapon) await drawSvg(ctx,weapon,140,155,92,62);
  else {
    ctx.fillStyle="#ecd7a2";ctx.font="bold 12px Georgia";ctx.textAlign="center";
    ctx.fillText("Unarmed",186,191);
  }
  ctx.strokeStyle="#d5ba7b";ctx.lineWidth=3;ctx.strokeRect(2,2,220,220);
  return canvas.toDataURL("image/jpeg",0.86);
}
