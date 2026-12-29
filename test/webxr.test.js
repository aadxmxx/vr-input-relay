import test from "node:test";
import assert from "node:assert/strict";
import { sampleWebXRFrame } from "../src/webxr.js";
import { encodeFrame, decodeFrame } from "../src/index.js";

const transform = (x=0, emulatedPosition=false) => ({
  emulatedPosition,
  transform:{position:{x,y:1.65,z:0},orientation:{x:0,y:0,z:0,w:1}}
});
const source = (hand, gamepad, gripSpace=hand) => ({
  handedness:hand,targetRayMode:"tracked-pointer",gripSpace,gamepad
});
const standard = (...buttons) => ({ mapping:"xr-standard", buttons });
const button = (value,pressed) => ({value,pressed});
const frame = (sources, poses = {}) => ({
  session:{inputSources:sources},
  getViewerPose:()=>transform(),
  getPose:(space)=>Object.hasOwn(poses,space) ? poses[space] : transform(0.3)
});
test("maps heads, hands, trigger, squeeze and per-hand button bits",()=>{
  const x=sampleWebXRFrame(frame([
    source("left",standard(button(.2,false),button(1,true))),
    source("right",standard(button(.8,true),button(.5,false)))
  ]),"origin",65535,4294967300.75);
  assert.equal(x.timestamp,4);
  assert.equal(x.sequence,65535);
  assert.deepEqual(x.head.position,[0,1.65,0]);
  assert.equal(x.leftGrip,1);
  assert.equal(x.rightTrigger,.8);
  assert.equal(x.rightGrip,.5);
  assert.equal(x.buttons,258);
  assert.equal(decodeFrame(encodeFrame(x)).buttons,258);
});
test("does not invent tracked poses or input from emulated or missing devices",()=>{
  const x=sampleWebXRFrame(frame([
    source("left",standard(button(1,true)),null),
    source("right",standard(button(1,true)))
  ],{right:transform(0,true)}),"origin",0,0);
  assert.equal(x.left,null);
  assert.equal(x.right,null);
  assert.equal(x.buttons,0);
  assert.equal(x.rightTrigger,0);
});
test("unknown mappings preserve pose but do not assume button semantics",()=>{
  const x=sampleWebXRFrame(frame([source("left",{mapping:"",buttons:[button(1,true)]})]),"origin",1,2);
  assert.notEqual(x.left,null);
  assert.equal(x.leftTrigger,0);
  assert.equal(x.buttons,0);
});
test("no headset pose and non-hand sources remain absent",()=>{
  const f=frame([source("none",standard(button(1,true)))]);
  f.getViewerPose=()=>null;
  const x=sampleWebXRFrame(f,"origin",2,3);
  assert.equal(x.head,null);
  assert.equal(x.left,null);
  assert.equal(x.right,null);
});
test("rejects invalid timestamps and sequence numbers",()=>{
  assert.throws(()=>sampleWebXRFrame(frame([]),"origin",65536,1));
  assert.throws(()=>sampleWebXRFrame(frame([]),"origin",1,-1));
});
