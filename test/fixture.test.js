import test from "node:test";
import assert from "node:assert/strict";
import { encodeFrame, decodeFrame, FRAME_BYTES } from "../src/index.js";
test("v1 cross-language reference fixture",()=>{
  const expected=Uint8Array.from([
    0x56,0x52,1,1,1,0,0xe8,3,0,0,0,0,0xe8,3,0,0,0,0,0,0,0,0,0xff,0x7f,
    ...Array(34).fill(0)
  ]);
  const frame={sequence:1,timestamp:1000,head:{position:[0,1,0],rotation:[0,0,0,1]}};
  assert.equal(expected.length,FRAME_BYTES);
  assert.deepEqual(encodeFrame(frame),expected);
  assert.deepEqual(decodeFrame(expected).head,frame.head);
});