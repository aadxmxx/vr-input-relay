import test from "node:test";
import assert from "node:assert/strict";
import { FRAME_BYTES, encodeFrame, decodeFrame, InputReceiver, isNewerSequence, interpolatePose } from "../src/index.js";
const pose = {position:[1.234,-0.456,2.001],rotation:[0,0,0,1]};
const frame = (sequence=17) => ({sequence,timestamp:1234,head:pose,left:pose,right:null,leftTrigger:0.5,rightGrip:1,buttons:17});
const near = (actual, expected, epsilon) => assert.ok(Math.abs(actual-expected)<=epsilon, String(actual));
test("fixed 58-byte frame round trips",()=>{
  const packet=encodeFrame(frame());
  assert.equal(packet.length,FRAME_BYTES);
  const decoded=decodeFrame(packet);
  assert.deepEqual(decoded.head,pose);
  assert.deepEqual(decoded.left,pose);
  assert.equal(decoded.right,null);
  assert.equal(decoded.timestamp,1234);
  assert.equal(decoded.buttons,17);
  near(decoded.leftTrigger,0.5,1/255);
  assert.equal(decoded.rightGrip,1);
});
test("view byte offsets and raw ArrayBuffer work",()=>{
  const padded=new Uint8Array(100); padded.set(encodeFrame(frame()),10);
  assert.equal(decodeFrame(padded.subarray(10,10+FRAME_BYTES)).sequence,17);
  assert.equal(decodeFrame(encodeFrame(frame()).buffer).sequence,17);
});
test("bounds, non-finite values and invalid rotation are rejected",()=>{
  for (const invalid of [
    {...frame(),sequence:-1},{...frame(),timestamp:2**32},{...frame(),leftGrip:1.1},
    {...frame(),head:{...pose,position:[33,0,0]}},
    {...frame(),head:{...pose,position:[0,NaN,0]}},
    {...frame(),head:{...pose,position:[0,,0]}},
    {...frame(),head:{...pose,rotation:[0,0,0,0]}}
  ]) assert.throws(()=>encodeFrame(invalid));
});
test("malformed or unsupported frames are rejected",()=>{
  assert.throws(()=>decodeFrame(new Uint8Array(57)));
  for (const [offset,value] of [[0,0],[2,2],[3,128]]) {
    const invalid=encodeFrame(frame()); invalid[offset]=value;
    assert.throws(()=>decodeFrame(invalid));
  }
  const invalid=encodeFrame(frame()); invalid.fill(0,16,24);
  assert.throws(()=>decodeFrame(invalid));
});
test("wraparound and half-range ordering",()=>{
  assert.equal(isNewerSequence(0,65535),true);
  assert.equal(isNewerSequence(65535,0),false);
  assert.equal(isNewerSequence(10,10),false);
  assert.equal(isNewerSequence(32768,0),false);
});
test("receiver drops stale, duplicate and malformed packets; resets on reconnect",()=>{
  const r=new InputReceiver();
  assert.equal(r.accept(encodeFrame(frame(65535))).sequence,65535);
  assert.equal(r.accept(encodeFrame(frame(0))).sequence,0);
  assert.equal(r.accept(encodeFrame(frame(65535))),null);
  assert.equal(r.accept(encodeFrame(frame(0))),null);
  assert.equal(r.accept(new Uint8Array(2)),null);
  r.reset();
  assert.equal(r.accept(encodeFrame(frame(10))).sequence,10);
});
test("interpolation handles antipodal quaternion signs and tracking loss",()=>{
  assert.deepEqual(interpolatePose({position:[0,0,0],rotation:[0,0,0,1]}, 
    {position:[2,4,6],rotation:[0,0,0,-1]},0.5),
    {position:[1,2,3],rotation:[0,0,0,1]});
  assert.equal(interpolatePose(pose,null,0.3),null);
  assert.throws(()=>interpolatePose(pose,pose,1.1));
});
test("quantization stays within half a millimeter on seeded samples",()=>{
  let seed=42;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(let i=0;i<1000;i++){
    const p={position:Array.from({length:3},()=>rnd()*60-30),rotation:Array.from({length:4},()=>rnd()*2-1)};
    const decoded=decodeFrame(encodeFrame({...frame(),head:p})).head;
    decoded.position.forEach((x,j)=>near(x,p.position[j],0.00050000001));
    const n=Math.hypot(...p.rotation); const dot=decoded.rotation.reduce((v,x,j)=>v+x*p.rotation[j]/n,0);
    near(Math.abs(dot),1,0.00000001);
  }
});