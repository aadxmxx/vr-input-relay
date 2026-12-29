// Local two-peer transport demonstration. No external network or dependencies.
import { createSocket } from "node:dgram";
import { once } from "node:events";
import assert from "node:assert/strict";
import { encodeFrame, InputReceiver } from "../src/index.js";

const host = createSocket("udp4");
const client = createSocket("udp4");
const receiver = new InputReceiver();
const pose = {position:[0,1.7,0],rotation:[0,0,0,1]};
async function bind(socket) {
  const listening = once(socket, "listening");
  socket.bind(0,"127.0.0.1");
  await listening;
}
async function exchange(sequence) {
  const abort = new AbortController();
  const timer = setTimeout(()=>abort.abort(),2000);
  try {
    const reply = once(client,"message",{signal:abort.signal});
    client.send(encodeFrame({sequence,timestamp:sequence,head:pose}),host.address().port,"127.0.0.1");
    const [ack] = await reply;
    return ack[0] === 1;
  } finally { clearTimeout(timer); }
}
try {
  await bind(host);
  await bind(client);
  host.on("message",(packet,rinfo)=>{
    const accepted=receiver.accept(packet);
    host.send(Uint8Array.of(accepted ? 1 : 0),rinfo.port,rinfo.address);
  });
  for (const [seq, expected] of [[65535,true],[0,true],[65535,false],[1,true],[1,false]]) {
    const accepted=await exchange(seq);
    assert.equal(accepted,expected);
    console.log("UDP snapshot",seq,accepted ? "accepted" : "discarded");
  }
  console.log("Loopback multiplayer transport check passed.");
} finally {
  for (const socket of [host,client]) {
    try { socket.close(); } catch {}
  }
}
