import type { DecodedFrame } from "./index.js";

interface TransformLike {
  position: { x: number; y: number; z: number };
  orientation: { x: number; y: number; z: number; w: number };
}
interface PoseLike {
  transform: TransformLike;
  emulatedPosition?: boolean;
}
interface InputSourceLike<Space> {
  handedness: string;
  targetRayMode: string;
  gripSpace: Space | null;
  gamepad?: {
    mapping: string;
    buttons: ReadonlyArray<{value: number; pressed: boolean}>;
  } | null;
}
export interface XRFrameLike<Space> {
  session: { inputSources: Iterable<InputSourceLike<Space>> };
  getViewerPose(referenceSpace: Space): PoseLike | null;
  getPose(space: Space, referenceSpace: Space): PoseLike | null;
}
/** Call from the active XR animation-frame callback, using a shared reference space. */
export function sampleWebXRFrame<Space>(
  frame: XRFrameLike<Space>, referenceSpace: Space, sequence: number, timestampMs: number
): DecodedFrame;
