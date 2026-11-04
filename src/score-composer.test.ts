import { describe, expect, it } from "vitest";
import { composeScore, keypadNote, scoreToNoteText } from "./score-composer";

describe("manual score composition", () => {
  it.each(["jianpu", "notes"] as const)(
    "rejects zero-length measures in %s",
    (format) => {
      expect(() =>
        composeScore(
          format === "jianpu" ? "0/4\n1 2" : "C4",
          format,
          "test",
          80,
          "C",
          "0/4",
        ),
      ).toThrow("拍号");
    },
  );
  it("accepts pasted headers, comments, compact notation and fullwidth punctuation", () => {
    const score = composeScore(
      "曲名：测试\n1=D 3 / 4\nBPM: 92 1 2_ ｜ #4’ 0- // comment\n3,.",
      "jianpu",
      "练习",
      80,
    );
    expect(score).toMatchObject({
      title: "练习",
      bpm: 92,
      timeSignature: "3/4",
      notes: [
        { midi: 62, beats: 1 },
        { midi: 64, beats: 0.5 },
        { midi: 80, beats: 1 },
        { midi: null, beats: 2 },
        { midi: 54, beats: 1.5 },
      ],
    });
  });
  it("uses the selected key, tempo and meter when the text has no headers", () => {
    expect(
      composeScore("1 2 3", "jianpu", "自编", 110, "Bb", "6/8"),
    ).toMatchObject({
      bpm: 110,
      timeSignature: "6/8",
      notes: [
        { midi: 70, beats: 1 },
        { midi: 72, beats: 1 },
        { midi: 74, beats: 1 },
      ],
    });
  });
  it.each(["1 2\n错字 3", "1 8", "1___", "1=C\n- 1", "BPM: 9999\n1"])(
    "rejects invalid text without silently dropping notes: %s",
    (text) => {
      expect(() => composeScore(text, "jianpu", "test", 80)).toThrow();
    },
  );
  it("includes the offending line in format errors", () => {
    expect(() => composeScore("1 2\nC4", "jianpu", "test", 80)).toThrow(
      "第 2 行",
    );
  });
  it("parses explicit chromatic pitches, rests and fractional durations", () => {
    expect(
      composeScore("C3:1 F#4:0.5 Bb3:2 R:1\nc4", "notes", "测试", 90).notes,
    ).toEqual([
      { midi: 48, beats: 1 },
      { midi: 66, beats: 0.5 },
      { midi: 58, beats: 2 },
      { midi: null, beats: 1 },
      { midi: 60, beats: 1 },
    ]);
  });
  it("round trips imported tuplets and very short notes without changing their durations", () => {
    const score = composeScore(
      "C-1:0.3333333333333333 G9:0.00000001 R:1.25",
      "notes",
      "副本",
      80,
      "C",
      "6/8",
    );
    expect(
      composeScore(
        scoreToNoteText(score),
        "notes",
        score.title,
        score.bpm,
        "C",
        score.timeSignature,
      ),
    ).toMatchObject({ notes: score.notes, timeSignature: "6/8" });
  });
  it.each(["C4:0", "C4:-1", "C4:257", "C9 A9", "H4", "CB4", "R:NaN", ""])(
    "rejects invalid explicit notes: %s",
    (text) => {
      expect(() => composeScore(text, "notes", "test", 80)).toThrow();
    },
  );
  it("limits pasted text and score length", () => {
    expect(() =>
      composeScore("1 ".repeat(10001), "jianpu", "test", 80),
    ).toThrow();
    expect(() =>
      composeScore(" ".repeat(200001), "notes", "test", 80),
    ).toThrow();
  });
  it("inserts keypad durations and octaves with rests independent of octave", () => {
    expect(keypadNote("1", -1, "0.5")).toBe("1,_");
    expect(keypadNote("7", 1, "1.5")).toBe("7'.");
    expect(keypadNote("0", 1, "4")).toBe("0---");
    expect(() => keypadNote("8", 0, "1")).toThrow();
  });
});
