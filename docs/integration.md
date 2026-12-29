# Integration guide

## Install from GitHub

```sh
npm install github:aadxmxx/vr-input-relay
```

Pin a reviewed commit in production. Nothing is published to npm at this stage. The package has zero runtime dependencies and includes TypeScript declarations.

## WebXR

Import the adapter in your active XR animation callback. Reference spaces are local to each player unless your game aligns them; agree on an origin or apply your avatar's world transform before transmission.

```js
import { encodeFrame } from 'vr-input-relay';
import { sampleWebXRFrame } from 'vr-input-relay/webxr';
let sequence = 0;

// Called by your already running XRSession animation loop.
// dataChannel is your own authenticated peer connection.
function sendInput(time, xrFrame, referenceSpace, dataChannel) {
  if (dataChannel.readyState !== 'open' || dataChannel.bufferedAmount > 16_384) return;
  const input = sampleWebXRFrame(xrFrame, referenceSpace, sequence, time);
  sequence = (sequence + 1) & 0xffff;
  dataChannel.send(encodeFrame(input));
}
```

The adapter follows the [WebXR Device API](https://www.w3.org/TR/webxr/) and [WebXR Gamepads Module](https://www.w3.org/TR/webxr-gamepads-module-1/). It uses viewer and controller grip transforms, marks tracking loss explicitly, and samples trigger/squeeze only for `xr-standard` controllers. The button mask uses bits 0–7 for the first eight left buttons and bits 8–15 for right buttons. Unknown mappings are not guessed. Emulated positions are treated as untracked. Optical finger joints, thumbstick axes, haptics and input events are out of scope for v1. No permission requests or telemetry are performed by the library.

## Unity and Unreal

The wire format in the README is independent of engine. Use little-endian integer readers and convert from your engine's units/handedness to the shared reference space. For Unreal's centimeter convention, convert positions into meters before encoding. For both engines, align axis and rotation conventions explicitly: do not simply swap quaternion components without verifying the coordinate transform. Preview receive-side implementations are now available: [Unity C#](../examples/unity) and [Unreal C++](../examples/unreal). Both preserve absent tracking, reject malformed/stale frames, and convert WebXR coordinates to the respective engine basis. The standalone fixtures do not prove the Unity or Unreal integration works inside an engine; test your engine's scene-origin and tracking lifecycle before shipping.

## Transport decisions

Pose updates are latest-state snapshots. Unreliable or unordered delivery with a small jitter buffer can suit poses, but select a transport based on your game. The receiver handles duplicates and stale sequences, not packet loss recovery. Use reliable, server-authoritative messages for grabs, inventory, score and other discrete events. Reset the receiver on reconnect; a sender may restart its sequence counter. Do not send raw headset data outside the game session without the player's knowledge.

## Try locally

```sh
npm test
npm run demo
npm run demo:udp
npm run demo:browser
```

The UDP example creates two peers on the local computer and exchanges real encoded datagrams, including deliberate duplicates and stale packets. This is not an internet or headset test.

The browser playground sends binary snapshots between tabs on a loopback server. It measures local transport round-trip latency, not headset motion-to-photon latency or internet latency.
