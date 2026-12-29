// Loopback-only two-tab demo. Deliberately not an internet multiplayer server.
import http from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { InputReceiver, FRAME_BYTES } from "../../src/index.js";

const staticFiles = new Map([
  ["/", [new URL("./index.html", import.meta.url), "text/html; charset=utf-8"]],
  ["/demo.js", [new URL("./demo.js", import.meta.url), "text/javascript; charset=utf-8"]],
  ["/src/index.js", [new URL("../../src/index.js", import.meta.url), "text/javascript; charset=utf-8"]],
  ["/src/webxr.js", [new URL("../../src/webxr.js", import.meta.url), "text/javascript; charset=utf-8"]]
]);
export function makeServer() {
  const peers = new Map();
  function json(res, code, body) {
    res.writeHead(code, {"Content-Type":"application/json", "Cache-Control":"no-store"});
    res.end(JSON.stringify(body));
  }
  return http.createServer(async (req, res) => {
    try {
      if (req.method === "GET" && staticFiles.has(req.url)) {
        const [file,type] = staticFiles.get(req.url);
        res.writeHead(200, {"Content-Type":type, "Cache-Control":"no-store",
          "X-Content-Type-Options":"nosniff", "Content-Security-Policy":"default-src 'self'; style-src 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'"});
        return res.end(readFileSync(file));
      }
      // Require exact same-origin POST and fixed length for the local demo.
      const origin = "http://127.0.0.1:" + req.socket.localPort;
      if (req.method !== "POST" || req.headers.origin !== origin) return json(res,403,{error:"Same-origin loopback only"});
      const now = Date.now();
      for (const [id,p] of peers) if(now-p.seen>10000) peers.delete(id);
      if (req.url === "/join") {
        if(peers.size >= 8) return json(res,429,{error:"Demo room full"});
        const token=randomUUID(), id=randomUUID().slice(0,8);
        peers.set(token,{id,seen:now,lastPost:0,receiver:new InputReceiver(),frame:null});
        return json(res,200,{token,id});
      }
      if(req.url !== "/frame") return json(res,404,{error:"Not found"});
      const peer=peers.get(req.headers["x-peer-token"]);
      if(!peer) return json(res,401,{error:"Session expired"});
      if(now-peer.lastPost<15) return json(res,429,{error:"Slow down"});
      peer.lastPost=now;
      if(req.headers["content-type"]!=="application/octet-stream" ||
         Number(req.headers["content-length"])!==FRAME_BYTES) return json(res,400,{error:"Expected 58 bytes"});
      const chunks=[]; let length=0;
      for await(const chunk of req) {
        length+=chunk.length;
        if(length>FRAME_BYTES) return json(res,400,{error:"Oversized"});
        chunks.push(chunk);
      }
      const frame=peer.receiver.accept(Buffer.concat(chunks));
      if(!frame) return json(res,422,{error:"Invalid or stale snapshot"});
      peer.frame=frame; peer.seen=Date.now();
      return json(res,200,{peers:[...peers.values()].filter(p=>p!==peer && p.frame).map(p=>({id:p.id,frame:p.frame}))});
    } catch {
      if(!res.headersSent) json(res,500,{error:"Demo request failed"});
    }
  });
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port=Number(process.env.PORT ?? 8787);
  makeServer().listen(port,"127.0.0.1",()=>console.log("Open http://127.0.0.1:"+port+" in two browser tabs."));
}
