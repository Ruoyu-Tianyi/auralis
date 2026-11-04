import { describe, expect, it } from "vitest";
import { PitchStability } from "./pitch-stability";
import { midiToFrequency, type PitchFrame } from "./audio";
const frame = (midi: number | null, time: number): PitchFrame => ({
  midi,
  time,
  frequency: midi === null ? null : midiToFrequency(midi),
  cents: midi === null ? null : 0,
  rms: 0.2,
  clarity: 1,
});
describe("octave confirmation", () => {
  it("suppresses a short C3 to C4 error without drawing a false C3 plateau", () => {
    const filter = new PitchStability();
    expect(filter.process(frame(48, 0)).midi).toBe(48);
    expect(filter.process(frame(60, 0.03)).midi).toBeNull();
    expect(filter.process(frame(60, 0.12)).frequency).toBeNull();
    expect(filter.process(frame(48.1, 0.15)).midi).toBe(48.1);
  });
  it.each([10, 30, 60])("accepts a sustained real octave at %i Hz", (rate) => {
    const filter = new PitchStability();
    filter.process(frame(48, 0));
    let result = frame(null, 0);
    for (let i = 1; i <= Math.ceil(rate * 0.28); i++)
      result = filter.process(frame(60, i / rate));
    expect(result.midi).toBe(60);
  });
  it("does not delay ordinary melodic motion or a new phrase after silence", () => {
    const filter = new PitchStability();
    filter.process(frame(48, 0));
    expect(filter.process(frame(55, 0.03)).midi).toBe(55);
    filter.process(frame(null, 0.2));
    expect(filter.process(frame(67, 0.5)).midi).toBe(67);
  });
  it("resets confirmation on silence", () => {
    const filter = new PitchStability();
    filter.process(frame(48, 0));
    filter.process(frame(60, 0.03));
    filter.process(frame(null, 0.1));
    expect(filter.process(frame(60, 0.2)).midi).toBeNull();
  });
});
