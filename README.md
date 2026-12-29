<p align="center"><img src="docs/brand.svg" alt="VR Input Relay" width="100%"></p>

# VR Input Relay

[![Tests](https://github.com/aadxmxx/vr-input-relay/actions/workflows/test.yml/badge.svg)](https://github.com/aadxmxx/vr-input-relay/actions/workflows/test.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-2ea44f)](LICENSE) [![Protocol: v1](https://img.shields.io/badge/protocol-v1-287cbb)](docs/protocol.md)

A dependency-free JavaScript library for exchanging headset and controller input in multiplayer VR games. It packs a frame into **58 bytes**, tracks absent controllers explicitly, rejects stale or duplicate packets across sequence wraparound, and provides optional visual pose interpolation.

This is an early open-source prototype, not a complete networking stack. It runs in Node.js and modern browsers without external libraries, and provides a WebXR adapter and TypeScript types. It includes preview receive-side examples for Unity and Unreal and a two-tab browser playground. It has not been validated inside either game engine or on a physical VR headset.

## Why?

VR games often send tracked head and hand poses many times per second. Compact binary frames can reduce payload size compared with JSON, while explicit tracking flags prevent invalid controllers from being rendered as real poses. At 60 updates/second, the encoded payload is 3,480 bytes/second per actively sending peer before transport headers and other network traffic.

## Quick start

Use Node.js 20 or later. Install directly from GitHub with `npm install github:aadxmxx/vr-input-relay`, or clone this repository and run:

```sh
npm test
npm run demo
npm run demo:udp
npm run demo:browser
```

```js
import { encodeFrame, InputReceiver } from './src/index.js';

const packet = encodeFrame({
  sequence: 0,
  timestamp: 1000,
  head: { position: [0, 1.65, 0], rotation: [0, 0, 0, 1] },
  left: null,
  right: { position: [0.3, 1.2, -0.25], rotation: [0, 0, 0, 1] },
  rightTrigger: 0.75,
  buttons: 1
});

// Send packet through your own WebRTC data channel, WebSocket or game transport.
// At the receiver, keep one InputReceiver per authenticated remote player.
const receiver = new InputReceiver();
console.log(receiver.accept(packet));
console.log(receiver.accept(packet)); // null (duplicate)
```

## Live browser playground

Run `npm run demo:browser` and open [http://127.0.0.1:8787](http://127.0.0.1:8787) in two browser tabs. Each tab sends real **58-byte binary frames** to the loopback relay and sees the other tab’s simulated headset and hand poses. Toggle tracking loss, pause motion and observe measured local round-trip time. An experimental WebXR option samples supported headsets but is not hardware-tested. The relay is localhost-only and holds no persistent motion data. It is not production networking.

## Optional browser end-to-end smoke test

The browser playground has an optional Playwright test that launches two real Chromium pages
against an ephemeral loopback port. It checks peer discovery, increasing frame counters, and
that disabling right-controller tracking on one page is observed by the other page. The test
collects page errors and closes both browser pages and the relay even when an assertion fails.

This test is not part of the dependency-free runtime or the default `npm test` command. To run it:

```sh
corepack pnpm@12.31.0 install --frozen-lockfile
corepack pnpm@12.31.0 exec playwright install chromium
corepack pnpm@12.31.0 run test:e2e
```

`@playwright/test` is a development dependency only. The published library still has no runtime
dependencies; the normal `npm test` suite does not require Playwright or a browser.

## Native engine examples (preview)

| Target | Includes | Validation |
| --- | --- | --- |
| [Unity C#](examples/unity) | Native v1 decoder, per-peer sequence filter, WebXR-to-Unity conversion and avatar component | Standalone .NET fixture; Unity Editor and hardware untested |
| [Unreal C++](examples/unreal) | Native v1 decoder, per-peer sequence filter, centimeter/axis conversion and scene component adapter | C++17 fixture; Unreal Editor and hardware untested |

These are receive-side building blocks; bring your game's own authenticated transport and agreed tracking origin.

## Protocol v1

All integers are little endian. Positions are meters relative to an agreed shared tracking origin, rounded to signed millimeters (range +/-32.767 m). Quaternions are normalized [x,y,z,w] components scaled to signed integers by 32767. Analog controls use 0–255 quantization. Button meanings are game-defined.

| Offset | Bytes | Field |
| --- | ---: | --- |
| 0 | 2 | Magic ASCII VR |
| 2 | 1 | Protocol version (1) |
| 3 | 1 | Tracking flags, bits 0/1/2 = head/left/right |
| 4 | 2 | Sequence modulo 65536 |
| 6 | 4 | Sender timestamp in milliseconds modulo 2^32 |
| 10 | 14 | Head position + quaternion |
| 24 | 14 | Left controller position + quaternion |
| 38 | 14 | Right controller position + quaternion |
| 52 | 4 | Left trigger, left grip, right trigger, right grip |
| 56 | 2 | Game-defined button bitmask |

Untracked poses are null on decode. Receiver rejects unknown versions, wrong lengths, invalid masks/components and stale packets. Reset a receiver on reconnect or stream changes. Sequence comparisons are valid for distances below half the sequence range. The timestamp is sender-provided, not trusted server time.

## Integrating with your game

- Sample the current head and grip poses from WebXR, OpenXR or your engine, and translate them into an agreed tracking coordinate system.
- Set transport payloads to binary, maintain a sequence per stream and prefer latest-state delivery for high-rate pose updates.
- Use a separate reliable channel for one-shot events such as grabbing/releasing authoritative objects. Do not infer guaranteed events from lossy snapshots.
- Use `interpolatePose(a,b,alpha)` to smooth remote visuals between received snapshots. Return null when tracking is missing; hide/fade that device rather than moving a nonexistent controller.
- Authenticate peers, rate limit, check movement/object permissions on the server and respect user consent. Treat all remote input as untrusted. This library is not encryption, authentication, physics replication or anti-cheat. Do not retain raw motion data by default.

The repository includes unit tests, a simulated reordered-packet demo, and a two-peer UDP loopback demonstration. The WebXR adapter is tested with synthetic frames; native decoders and coordinate conversions are tested standalone; full engine and physical headset interoperability, congestion control and production transports remain future work. Feedback from Unreal, Unity, Godot and WebXR developers is welcome.

## Developer resources

- [Integration guide: WebXR, Unreal and Unity](docs/integration.md)
- [Protocol fixture for cross-language implementations](docs/protocol.md)
- [Roadmap and open contribution opportunities](docs/roadmap.md)
- [Security guidance](SECURITY.md)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports, real headset results, interoperability examples and protocol improvements are especially useful. Please avoid posting private recordings or identifiers.

MIT licensed.
