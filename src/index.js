// VR Input Relay: transport-independent, compact multiplayer XR input.
export const FRAME_BYTES = 58;
const MAGIC = 0x5256; // "VR" in little endian
const VERSION = 1;
const POSES = ["head", "left", "right"];

function integer(value, max, name) {
  if (!Number.isInteger(value) || value < 0 || value > max)
    throw new RangeError(name + " is out of range");
  return value;
}
function vector(value, count, name) {
  if (!Array.isArray(value) || value.length !== count ||
      !Array.from(value).every(x => typeof x === "number" && Number.isFinite(x)))
    throw new TypeError(name + " must be " + count + " finite numbers");
  return value;
}
function unitQuaternion(q) {
  vector(q, 4, "rotation");
  const max = Math.max(...q.map(Math.abs));
  if (max === 0) throw new RangeError("rotation must be nonzero");
  const scaled = q.map(x => x / max);
  const length = Math.hypot(...scaled);
  return scaled.map(x => x / length);
}
function analog(value, name) {
  if (!Number.isFinite(value) || value < 0 || value > 1)
    throw new RangeError(name + " must be between 0 and 1");
  return Math.round(value * 255);
}
function writePose(view, offset, pose) {
  const p = vector(pose.position, 3, "position");
  const q = unitQuaternion(pose.rotation);
  p.forEach((x, i) => {
    if (x < -32.767 || x > 32.767) throw new RangeError("position exceeds tracking range");
    view.setInt16(offset + 2 * i, Math.round(x * 1000), true);
  });
  q.forEach((x, i) => view.setInt16(offset + 6 + 2 * i, Math.round(x * 32767), true));
}
function readPose(view, offset) {
  const position = Array.from({length: 3}, (_, i) => view.getInt16(offset + 2 * i, true) / 1000);
  const rotation = Array.from({length: 4}, (_, i) => view.getInt16(offset + 6 + 2 * i, true) / 32767);
  if (position.some(x => x < -32.767) || rotation.some(x => x < -1))
    throw new RangeError("invalid pose component");
  const magnitude = Math.hypot(...rotation);
  if (Math.abs(magnitude - 1) > 0.0001) throw new RangeError("invalid quaternion magnitude");
  return {position, rotation: unitQuaternion(rotation)};
}

// Pose coordinates in meters relative to a shared origin; rotation [x,y,z,w].
// A null pose explicitly marks a device as untracked.
export function encodeFrame(frame) {
  const view = new DataView(new ArrayBuffer(FRAME_BYTES));
  view.setUint16(0, MAGIC, true);
  view.setUint8(2, VERSION);
  let mask = 0;
  POSES.forEach((name, i) => {
    if (frame[name] == null) return;
    mask |= 1 << i;
    writePose(view, 10 + 14 * i, frame[name]);
  });
  view.setUint8(3, mask);
  view.setUint16(4, integer(frame.sequence, 65535, "sequence"), true);
  view.setUint32(6, integer(frame.timestamp, 4294967295, "timestamp"), true);
  view.setUint8(52, analog(frame.leftTrigger ?? 0, "leftTrigger"));
  view.setUint8(53, analog(frame.leftGrip ?? 0, "leftGrip"));
  view.setUint8(54, analog(frame.rightTrigger ?? 0, "rightTrigger"));
  view.setUint8(55, analog(frame.rightGrip ?? 0, "rightGrip"));
  view.setUint16(56, integer(frame.buttons ?? 0, 65535, "buttons"), true);
  return new Uint8Array(view.buffer);
}

export function decodeFrame(packet) {
  const view = packet instanceof ArrayBuffer ? new DataView(packet) :
    ArrayBuffer.isView(packet) ? new DataView(packet.buffer, packet.byteOffset, packet.byteLength) : null;
  if (!view || view.byteLength !== FRAME_BYTES) throw new RangeError("invalid packet length");
  if (view.getUint16(0, true) !== MAGIC || view.getUint8(2) !== VERSION)
    throw new RangeError("unknown frame format");
  const mask = view.getUint8(3);
  if (mask & ~7) throw new RangeError("invalid tracking mask");
  const frame = {sequence: view.getUint16(4, true), timestamp: view.getUint32(6, true)};
  POSES.forEach((name, i) => {
    frame[name] = mask & (1 << i) ? readPose(view, 10 + 14 * i) : null;
  });
  for (const [name, offset] of [["leftTrigger",52],["leftGrip",53],["rightTrigger",54],["rightGrip",55]])
    frame[name] = view.getUint8(offset) / 255;
  frame.buttons = view.getUint16(56, true);
  return frame;
}

// Wrap-aware ordering; a half-range gap is ambiguous and treated as not newer.
export function isNewerSequence(candidate, previous) {
  integer(candidate, 65535, "candidate");
  integer(previous, 65535, "previous");
  const distance = (candidate - previous + 65536) % 65536;
  return distance > 0 && distance < 32768;
}

// One receiver per authenticated peer/stream. Reset on session changes.
export class InputReceiver {
  #last = null;
  accept(packet) {
    let frame;
    try { frame = decodeFrame(packet); } catch { return null; }
    if (this.#last !== null && !isNewerSequence(frame.sequence, this.#last)) return null;
    this.#last = frame.sequence;
    return frame;
  }
  reset() { this.#last = null; }
}

// Visual interpolation only: never use smoothed poses to authorize game actions.
// Missing tracking stays missing rather than creating phantom controller poses.
export function interpolatePose(a, b, alpha) {
  if (!Number.isFinite(alpha) || alpha < 0 || alpha > 1)
    throw new RangeError("alpha must be between 0 and 1");
  if (a == null || b == null) return null;
  const pa = vector(a.position, 3, "position");
  const pb = vector(b.position, 3, "position");
  const qa = unitQuaternion(a.rotation);
  let qb = unitQuaternion(b.rotation);
  if (qa.reduce((dot, x, i) => dot + x * qb[i], 0) < 0) qb = qb.map(x => -x);
  return {
    position: pa.map((x, i) => (1 - alpha) * x + alpha * pb[i]),
    rotation: unitQuaternion(qa.map((x, i) => (1 - alpha) * x + alpha * qb[i]))
  };
}
