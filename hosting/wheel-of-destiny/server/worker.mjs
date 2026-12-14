export default {
  async fetch(request,env) {
    const {pathname}=new URL(request.url);
    if(pathname==="/api/ladder") return leaderboard(request,env.DB);
    const asset=assets[pathname==="/" ? "/index.html" : pathname];
    if(!asset) return new Response("Not found",{status:404});
    if(!["GET","HEAD"].includes(request.method)) return new Response(null,{status:405});
    return new Response(request.method==="HEAD" ? null : Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0)),{
      headers:{"Content-Type":asset[0],"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"}
    });
  }
};
