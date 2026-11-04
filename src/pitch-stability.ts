import type { PitchFrame } from "./audio";

/** Brief octave estimates need confirmation; never fabricate the previous pitch. */
export class PitchStability {
  private last: PitchFrame | null = null;
  private candidate: { midi: number; since: number } | null = null;

  process(frame: PitchFrame, confirmationMs = 180): PitchFrame {
    const gap = this.last ? frame.time - this.last.time : Infinity;
    if (gap < 0 || gap > 0.3) {
      this.last = null;
      this.candidate = null;
    }
    if (frame.midi === null) {
      this.candidate = null;
      return frame;
    }
    const jump =
      this.last?.midi == null ? 0 : Math.abs(frame.midi - this.last.midi);
    if (Math.abs(jump - 12) < 0.6 || Math.abs(jump - 24) < 0.6) {
      if (!this.candidate || Math.abs(frame.midi - this.candidate.midi) > 0.6) {
        this.candidate = { midi: frame.midi, since: frame.time };
      }
      if (frame.time - this.candidate.since + 1e-9 < confirmationMs / 1000) {
        return { ...frame, midi: null, frequency: null, cents: null };
      }
    }
    this.candidate = null;
    this.last = frame;
    return frame;
  }
}
