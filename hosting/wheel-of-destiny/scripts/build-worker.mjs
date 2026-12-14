// Inline only the cache builder's validated public assets in the portable Sites worker.
import {readFileSync,writeFileSync,mkdirSync,readdirSync} from "node:fs";
import path from "node:path";
const mime={".js":"application/javascript",".html":"text/html; charset=utf-8",".jpg":"image/jpeg",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json",".css":"text/css"};
const assets={};
for(const file of ["index.html","manifest.webmanifest","sw.js",...readdirSync("dist/assets").map(f=>"assets/"+f)]) {
  assets["/"+file]=[mime[path.extname(file)],readFileSync("dist/"+file).toString("base64")];
}
mkdirSync("dist/server",{recursive:true});
writeFileSync("dist/server/index.js",readFileSync("server/leaderboard.mjs","utf8")+
  "\nconst assets="+JSON.stringify(assets)+";\n"+readFileSync("server/worker.mjs","utf8"));
