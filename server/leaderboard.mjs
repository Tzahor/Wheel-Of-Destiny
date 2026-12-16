// Row cap for the public ladder.
const maxRows = 5000;
const json = (body,status=200) => Response.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function leaderboard(request, db) {
  const url = new URL(request.url);
  if (request.method === "GET") {
    const page = Number(url.searchParams.get("page") || 0);
    if (!Number.isSafeInteger(page) || page < 0 || page > 1000000) return json({},400);
    const result = await db.prepare("SELECT name,race,level,wins,score,portrait FROM character_ladder ORDER BY score DESC,name,owner LIMIT 26 OFFSET ?").bind(page*25).all();
    return json({entries:result.results.slice(0,25).map(({portrait,...entry})=>portrait?{...entry,portrait}:entry),more:result.results.length>25});
  }
  if (!["PUT","DELETE"].includes(request.method)) return json({},405);
  const secret=request.headers.get("Authorization")?.match(/^Bearer ([0-9a-f]{32})$/)?.[1];
  if (!secret) return json({},401);
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(secret));
  const owner=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,"0")).join("");
  if (request.method === "DELETE") {
    await db.prepare("DELETE FROM character_ladder WHERE owner=?").bind(owner).run();
    return json({removed:true});
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return json({},415);
  const reader=request.body?.getReader();
  if (!reader) return json({},400);
  const decoder=new TextDecoder();
  let raw="",size=0;
  for (;;) {
    const {done,value}=await reader.read();
    if(done) break;
    size+=value.byteLength;
    if(size>96000){await reader.cancel();return json({},413);}
    raw+=decoder.decode(value,{stream:true});
  }
  let entry;
  try {entry=JSON.parse(raw+decoder.decode());} catch {return json({},400);}
  if (!entry || ![entry.name,entry.race].every(v=>typeof v==="string" && v.trim() && v.length<=250) ||
      ![entry.level,entry.wins,entry.score].every(v=>Number.isSafeInteger(v) && v>=0 && v<=1000000000000) || entry.level<1) return json({},400);
  const portrait=entry.portrait ?? null;
  if (portrait !== null && (typeof portrait!=="string" || portrait.length>90000 ||
      !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(portrait))) return json({},400);
  // Scores come from the client, so keep the table bounded: a new hero is refused once the ladder is full.
  const known = (await db.prepare("SELECT 1 AS found FROM character_ladder WHERE owner=?").bind(owner).all()).results.length;
  if (!known && (await db.prepare("SELECT COUNT(*) AS n FROM character_ladder").bind().all()).results[0].n >= maxRows) return json({},507);
  await db.prepare("INSERT INTO character_ladder(owner,name,race,level,wins,score,portrait) VALUES(?,?,?,?,?,?,?) ON CONFLICT(owner) DO UPDATE SET name=excluded.name,race=excluded.race,level=excluded.level,wins=excluded.wins,score=excluded.score,portrait=COALESCE(excluded.portrait,character_ladder.portrait)")
    .bind(owner,entry.name.trim(),entry.race.trim(),entry.level,entry.wins,entry.score,portrait).run();
  return json({published:true});
}
