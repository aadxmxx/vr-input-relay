import { encodeFrame, InputReceiver, FRAME_BYTES } from "../src/index.js";
const receiver = new InputReceiver();
const p = { position:[0,1.65,0], rotation:[0,0,0,1] };
for (const sequence of [65534,65535,0,65535,1,1,3,2,4]) {
  const packet = encodeFrame({sequence,timestamp:sequence,head:p,right:p,left:null,rightTrigger:.75});
  const frame = receiver.accept(packet);
  console.log(sequence, frame ? "accepted" : "dropped stale/duplicate");
}
console.log(FRAME_BYTES + " bytes per frame; " + FRAME_BYTES*60 + " payload bytes/sec at 60 Hz");
