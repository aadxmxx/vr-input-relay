// Converts an active WebXR animation frame to a protocol input snapshot.
// See W3C WebXR Device API and WebXR Gamepads Module (xr-standard).
function poseFrom(transformPose) {
  if (!transformPose || transformPose.emulatedPosition) return null;
  const { position: p, orientation: q } = transformPose.transform;
  return {
    position: [p.x, p.y, p.z],
    rotation: [q.x, q.y, q.z, q.w]
  };
}

export function sampleWebXRFrame(frame, referenceSpace, sequence, timestampMs) {
  if (!Number.isInteger(sequence) || sequence < 0 || sequence > 65535)
    throw new RangeError("sequence is out of range");
  if (!Number.isFinite(timestampMs) || timestampMs < 0)
    throw new RangeError("timestampMs must be finite and nonnegative");
  const snapshot = {
    sequence,
    timestamp: Math.floor(timestampMs) % 4294967296,
    head: poseFrom(frame.getViewerPose(referenceSpace)),
    left: null, right: null,
    leftTrigger: 0, leftGrip: 0, rightTrigger: 0, rightGrip: 0,
    buttons: 0
  };
  for (const source of frame.session.inputSources) {
    const hand = source.handedness;
    if ((hand !== "left" && hand !== "right") ||
        source.targetRayMode !== "tracked-pointer" ||
        !source.gripSpace || snapshot[hand]) continue;
    const pose = poseFrom(frame.getPose(source.gripSpace, referenceSpace));
    if (!pose) continue;
    snapshot[hand] = pose;
    // Non-standard mappings are deliberately not guessed.
    if (source.gamepad?.mapping !== "xr-standard") continue;
    const buttons = source.gamepad.buttons;
    snapshot[hand + "Trigger"] = buttons[0]?.value ?? 0;
    snapshot[hand + "Grip"] = buttons[1]?.value ?? 0;
    const shift = hand === "left" ? 0 : 8;
    for (let i = 0; i < Math.min(8, buttons.length); i++)
      if (buttons[i]?.pressed) snapshot.buttons |= 1 << (shift + i);
  }
  return snapshot;
}
