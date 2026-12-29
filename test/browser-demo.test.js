import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { makeServer } from "../examples/browser/server.js";
import { encodeFrame } from "../src/index.js";
test("local browser relay exchanges real binary frames and rejects malformed and stale packets",async()=>{
  const server=makeServer();server.listen(0,"127.0.0.1");await once(server,"listening");
  const origin="http://127.0.0.1:"+server.address().port;
  try{
    const join=async()=>await (await fetch(origin+"/join",{method:"POST",headers:{Origin:origin}})).json();
    const [a,b]=[await join(),await join()];
    assert.notEqual(a.id,b.id);
    const packet=(sequence,head)=>encodeFrame({sequence,timestamp:123,head});
    const post=(peer,bytes)=>fetch(origin+"/frame",{method:"POST",headers:{Origin:origin,"X-Peer-Token":peer.token,"Content-Type":"application/octet-stream"},body:bytes});
    let response=await post(a,packet(65535,{position:[0,1,0],rotation:[0,0,0,1]}));
    assert.equal(response.status,200);
    response=await post(b,packet(1,null));
    const peers=(await response.json()).peers;assert.equal(peers[0].id,a.id);
    assert.deepEqual(peers[0].frame.head.position,[0,1,0]);
    await new Promise(r=>setTimeout(r,20));
    response=await post(a,packet(0,null));assert.equal(response.status,200);
    await new Promise(r=>setTimeout(r,20));
    assert.equal((await post(a,packet(0,null))).status,422);
    await new Promise(r=>setTimeout(r,20));
    assert.equal((await post(a,new Uint8Array(57))).status,400);
    assert.equal((await fetch(origin+"/join",{method:"POST",headers:{Origin:"https://other.example"}})).status,403);
    assert.equal((await fetch(origin+"/")).status,200);
  }finally{await new Promise(r=>server.close(r));}
});
