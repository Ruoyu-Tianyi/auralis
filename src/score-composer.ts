import { t } from "./i18n";
import { parseJianpu, validateScore, type PracticeScore } from "./score";
import { noteLabel } from "./audio";

export type ComposerFormat = "jianpu" | "notes";
function checkMeter(meter: string) {
  if (!/^[1-9]\d?\/(?:2|4|8|16)$/.test(meter))
    throw new Error(
      t("拍号请输入 4/4、3/4 或 6/8 等格式，每小节拍数必须大于 0。"),
    );
}
export function composeScore(
  text: string,
  format: ComposerFormat,
  title: string,
  bpm: number,
  key = "C",
  timeSignature = "4/4",
): PracticeScore {
  if (text.length > 200_000)
    throw new Error(t("文字过长，请分段编谱（最多 200,000 字符）。"));
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 220)
    throw new Error(t("速度请输入 30–220 BPM。"));
  if (!/^[A-G](?:#|b)?$/.test(key)) throw new Error(t("请选择有效调号。"));
  text = text
    .replace(/｜/g, "|")
    .replace(/[’′]/g, "'")
    .replace(/♯/g, "#")
    .replace(/♭/g, "b");
  if (format === "jianpu") {
    const tokens: string[] = [];
    let parsedKey = key,
      parsedBpm = bpm,
      parsedMeter = timeSignature;
    for (const [index, raw] of text.split(/\r?\n/).entries()) {
      const line = raw.replace(/(?:\/\/|;).*/, "").trim();
      if (/^(?:title|标题|曲名)\s*[:=：]/i.test(line)) continue;
      const notation = line
        .replace(/1\s*=\s*([A-Ga-g][#b]?)/g, (_, value: string) => {
          parsedKey = value[0].toUpperCase() + value.slice(1);
          return " ";
        })
        .replace(
          /(?:bpm|tempo|速度|♩)\s*[:=：]?\s*(\d+)/gi,
          (_, value: string) => {
            parsedBpm = Number(value);
            return " ";
          },
        )
        .replace(
          /\b(\d{1,2})\s*\/\s*(2|4|8|16)\b/g,
          (_, top: string, bottom: string) => {
            parsedMeter = `${top}/${bottom}`;
            return " ";
          },
        );
      const found = notation.match(/[#b]?[0-7][',]*_{0,2}-*\.?|-+/g) ?? [];
      const remainder = notation
        .replace(/[#b]?[0-7][',]*_{0,2}-*\.?|-+/g, "")
        .replace(/[\s|]/g, "");
      if (remainder)
        throw new Error(
          t(
            "第 {0} 行有无法识别的内容「{1}」。请用 1–7、0、'、,、_、-，音符间用空格分隔。",
            index + 1,
            remainder.slice(0, 16),
          ),
        );
      if (!tokens.length && found[0]?.startsWith("-"))
        throw new Error(t("第 {0} 行的延长线前需要有音符。", index + 1));
      if (tokens.length + found.length > 10000)
        throw new Error(
          t("曲谱内容太多，请分段编谱（最多 10,000 个音符标记）。"),
        );
      tokens.push(...found);
    }
    if (parsedBpm < 30 || parsedBpm > 220)
      throw new Error(t("文本中的速度需在 30–220 BPM 内。"));
    const result = parseJianpu(
      `1=${parsedKey}\n${tokens.join(" ")}`,
      title,
      parsedBpm,
    );
    checkMeter(parsedMeter);
    return validateScore({ ...result, timeSignature: parsedMeter });
  }
  const notes: PracticeScore["notes"] = [];
  for (const [index, raw] of text.split(/\r?\n/).entries()) {
    const tokens = raw
      .replace(/\/\/.*/, "")
      .split(/[\s|]+/)
      .filter(Boolean);
    for (const token of tokens) {
      const match =
        /^(R|r|休止|[A-Ga-g][#b]?-?\d)(?::(\d+(?:\.\d+)?(?:e-?\d+)?))?$/.exec(
          token,
        );
      if (!match)
        throw new Error(
          t(
            "第 {0} 行「{1}」格式有误。示例：C4:1 D4:0.5 R:1。",
            index + 1,
            token.slice(0, 20),
          ),
        );
      const pitch = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(match[1]);
      const midi = pitch
        ? (Number(pitch[3]) + 1) * 12 +
          { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[
            pitch[1].toUpperCase()
          ]! +
          (pitch[2] === "#" ? 1 : pitch[2] === "b" ? -1 : 0)
        : null;
      notes.push({
        midi,
        beats: match[2] === undefined ? 1 : Number(match[2]),
      });
      if (notes.length > 10000)
        throw new Error(t("曲谱最多 10,000 个音符，请分段编谱。"));
    }
  }
  checkMeter(timeSignature);
  return validateScore({
    title,
    bpm,
    timeSignature,
    notes,
    source: t("手动音名编谱 · 四分音符为一拍"),
  });
}

/** Explicit durations avoid lossy conversion of imported tuplets into jianpu. */
export function scoreToNoteText(score: PracticeScore): string {
  return score.notes
    .map(
      (n, index) =>
        `${n.midi === null ? "R" : noteLabel(n.midi)}:${n.beats}${(index + 1) % 8 === 0 ? "\n" : " "}`,
    )
    .join("")
    .trim();
}

export function keypadNote(
  degree: string,
  octave: number,
  duration: string,
): string {
  const suffixes: Record<string, string> = {
    "0.25": "__",
    "0.5": "_",
    "1": "",
    "1.5": ".",
    "2": "-",
    "4": "---",
  };
  if (
    !/^[0-7]$/.test(degree) ||
    ![-1, 0, 1].includes(octave) ||
    !(duration in suffixes)
  )
    throw new Error(t("无效的音符选项。"));
  return (
    degree +
    (degree === "0" ? "" : octave === 1 ? "'" : octave === -1 ? "," : "") +
    suffixes[duration]
  );
}
