export interface Pose {
  position: [number, number, number];
  rotation: [number, number, number, number];
}
export interface InputFrame {
  sequence: number;
  timestamp: number;
  head?: Pose | null;
  left?: Pose | null;
  right?: Pose | null;
  leftTrigger?: number;
  leftGrip?: number;
  rightTrigger?: number;
  rightGrip?: number;
  buttons?: number;
}
export interface DecodedFrame extends Required<InputFrame> {}
export const FRAME_BYTES: 58;
export function encodeFrame(frame: InputFrame): Uint8Array;
export function decodeFrame(packet: ArrayBuffer | ArrayBufferView): DecodedFrame;
export function isNewerSequence(candidate: number, previous: number): boolean;
export class InputReceiver {
  accept(packet: ArrayBuffer | ArrayBufferView): DecodedFrame | null;
  reset(): void;
}
export function interpolatePose(a: Pose | null, b: Pose | null, alpha: number): Pose | null;
