import { language, switchLanguage, t } from "./i18n";
import "./style.css";
import {
  composeScore,
  keypadNote,
  scoreToNoteText,
  type ComposerFormat,
} from "./score-composer";
import { composerMarkup } from "./composer-ui";
import { APP_VERSION, helpContent, historyDialogMarkup } from "./support";
import {
  addPracticeRecord,
  createPracticeRecord,
  readPracticeHistory,
  summarizePracticeHistory,
  exportPracticeHistory,
  importPracticeHistory,
  type PracticeRecord,
} from "./practice-history";
import {
  recommendMicrophoneSettings,
  type CalibrationSample,
} from "./microphone-calibration";
import {
  amplitudeDb,
  formatAmplitude,
  meterPosition,
  PREVIEW_FLOOR_DB,
} from "./microphone-preview";
import {
  createIcons,
  AudioLines,
  Mic,
  Music2,
  Piano,
  BookOpen,
  Settings2,
  CircleHelp,
  ArrowUpRight,
  Play,
  Square,
  Plus,
  Minus,
  Upload,
  Headphones,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Volume2,
  X,
  Repeat2,
  Check,
  SlidersHorizontal,
  Github,
  Download,
  Target,
  Timer,
  Sparkles,
  Maximize2,
  Minimize2,
} from "lucide";
import {
  PitchViewport,
  selectPitchRange,
  chooseNoteLabelStep,
} from "./pitch-chart";
import {
  AudioEngine,
  midiToFrequency,
  noteLabel,
  type PitchFrame,
  type Instrument,
  DEFAULT_MICROPHONE_SETTINGS,
  normalizeMicrophoneSettings,
  type MicrophoneSettings,
} from "./audio";
import {
  builtinScores,
  importScore,
  parseJianpu,
  validateScore,
  type PracticeScore,
  type ScoreNote,
} from "./score";

const iconSet = {
  AudioLines,
  Mic,
  Music2,
  Piano,
  BookOpen,
  Settings2,
  CircleHelp,
  ArrowUpRight,
  Play,
  Square,
  Plus,
  Minus,
  Upload,
  Headphones,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  Volume2,
  X,
  Repeat2,
  Check,
  SlidersHorizontal,
  Github,
  Download,
  Target,
  Timer,
  Sparkles,
  Maximize2,
  Minimize2,
};
const i = (name: string) => `<i data-lucide="${name}" aria-hidden="true"></i>`;
const $ = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
const engine = new AudioEngine();
let microphoneSettings: MicrophoneSettings = { ...DEFAULT_MICROPHONE_SETTINGS };
let previewSettings: MicrophoneSettings = { ...microphoneSettings };
let previewFrame: PitchFrame | null = null;
let previewSamples: { t: number; midi: number | null }[] = [];
const previewViewport = new PitchViewport();
let previewOwnsMicrophone = false,
  previewInvalid = false,
  previewReceivedAt = 0,
  lastPreviewPaint = -Infinity;
let micError = "";
type CalibrationPhase =
  "idle" | "connecting" | "noise" | "ready" | "voice" | "success" | "error";
let calibrationPhase: CalibrationPhase = "idle";
let calibrationGeneration = 0;
let calibrationStartedAt = 0;
let calibrationFirstFrameAt = 0;
let calibrationLastFrameAt = 0;
let calibrationNoise: CalibrationSample[] = [];
let calibrationVoice: CalibrationSample[] = [];
let calibrationMessage = t("先安静 4 秒，再自然试唱 6 秒。");
let calibrationDetail = "";
let inputLatencyMs = 100;
const pitchViewport = new PitchViewport();
type View = "tuner" | "match" | "songs";
let view: View = "tuner",
  instrument: Instrument = "piano",
  target = 60,
  octave = 3;
let mic = false,
  micBusy = false,
  playing = false,
  practicing = false,
  loop = false;
let frame: PitchFrame | null = null,
  activeIndex = -1,
  songStart = 0,
  transpose = 0;
let samples: { t: number; midi: number | null }[] = [],
  noteEvents: { index: number; error: number }[] = [];
let lastVoiced = 0,
  lastMidi: number | null = null,
  pitchTotal = 0,
  pitchInTune = 0,
  pitchedMs = 0;
let lastScoreTime = 0,
  sessionToken = 0,
  monitorStarted = 0,
  micGeneration = 0;
let loopTimer = 0;
let selectingRange = false;
let rangeAnchor: number | null = null;
let composerPreviewing = false;
let composerGeneration = 0;
let practiceNotes: ScoreNote[] = [],
  practiceOnsets: number[] = [],
  practiceBeatMs = 750;
let stats: { seconds: number; sessions: number; best: number; date: string } = {
  seconds: 0,
  sessions: 0,
  best: 0,
  date: "",
};
let customScores: PracticeScore[] = [];
let practiceHistory: PracticeRecord[] = [];
let historySaved = true;
let activePractice: Pick<
  PracticeRecord,
  "title" | "scoreId" | "bpm" | "transpose" | "rangeStart" | "rangeEnd"
> | null = null;
try {
  const saved = JSON.parse(localStorage.getItem("shengzhun-stats") || "null");
  if (saved && Number.isFinite(saved.seconds) && saved.seconds >= 0) {
    stats = {
      seconds: saved.seconds,
      sessions: Number.isFinite(saved.sessions)
        ? Math.max(0, saved.sessions)
        : 0,
      best: Number.isFinite(saved.best)
        ? Math.max(0, Math.min(100, saved.best))
        : 0,
      date: typeof saved.date === "string" ? saved.date : "",
    };
  }
} catch {
  /* Unavailable or damaged storage must not prevent startup. */
}
try {
  const savedScores = JSON.parse(
    localStorage.getItem("shengzhun-scores") || "[]",
  );
  if (Array.isArray(savedScores))
    customScores = savedScores.flatMap((value) => {
      try {
        return [validateScore(value)];
      } catch {
        return [];
      }
    });
} catch {
  /* storage can be unavailable in private mode */
}
try {
  practiceHistory = readPracticeHistory(
    localStorage.getItem("auralis-practice-history"),
  );
} catch {
  historySaved = false;
}
let score = builtinScores[0];
let editDraft: ScoreNote[] = [],
  editPage = 0;
const app = $("app");
app.innerHTML = `
<aside class="sidebar">
  <a class="brand" href="#tuner" aria-label="${t("Auralis 首页")}"><span class="brand-mark"><img src="./logo-mark.svg" width="48" height="48" alt="" /></span><span>auralis<small>FIND YOUR FREQUENCY</small></span></a>
  <div class="nav-label">YOUR PRACTICE SPACE</div>
  <nav aria-label="${t("练习模式")}">
    <button class="nav-item active" data-view="tuner" aria-label="${t("实时音准仪")}">${i("audio-lines")}<span><span class="mode-title">${t("实时音准仪")}</span><span class="mode-short">Pitch</span><small>Pitch monitor</small></span><span class="nav-index" aria-hidden="true">01</span></button>
    <button class="nav-item" data-view="match" aria-label="${t("标准音模唱")}">${i("piano")}<span><span class="mode-title">${t("标准音模唱")}</span><span class="mode-short">Match</span><small>Note matching</small></span><span class="nav-index" aria-hidden="true">02</span></button>
    <button class="nav-item" data-view="songs" aria-label="${t("曲谱练习")}">${i("book-open")}<span><span class="mode-title">${t("曲谱练习")}</span><span class="mode-short">Melody</span><small>Melody practice</small></span><span class="nav-index" aria-hidden="true">03</span></button>
  </nav>
  <div class="sidebar-note"><div class="sidebar-orbit" aria-hidden="true"><span></span><span></span><span></span><b>♪</b></div><strong>Every voice<br>has its own <em>orbit.</em></strong><p>${t("听见自己，靠近每一个音。")}</p></div>
  <div class="sidebar-bottom"><button data-action="settings">${i("settings-2")}<span>${t("练习设置")}</span></button><button data-action="help">${i("circle-help")}<span>${t("使用指南")}</span>${i("arrow-up-right")}</button><div class="open-source"><span></span> ON-DEVICE AUDIO <small>${t("源码公开 · 本地处理")}</small></div></div>
</aside>
<main>
  <header class="topbar"><span><span class="studio-label">STUDIO</span><span class="slash">/</span><span id="breadcrumb">${t("实时音准仪")}</span></span><span class="privacy">${t("{0}声音只属于你 · 仅在本机分析", i("shield-check"))}</span><button class="language-switch" id="language-switch" type="button"></button><button class="help-icon mobile-import" data-action="import" aria-label="${t("导入曲谱")}">${i("upload")}</button><button class="help-icon" data-action="settings" aria-label="${t("练习设置")}">${i("settings-2")}</button><button class="help-icon" data-action="help" aria-label="${t("使用指南")}">${i("circle-help")}</button></header>
  <div class="page">
    <div class="page-heading"><div><div class="eyebrow"><span></span> A SPACE FOR YOUR VOICE</div><h1 id="page-title">Find your <em>frequency.</em></h1><p id="page-subtitle">${t("自由唱一个长音，指针显示你与最近标准音的距离。")}</p></div><div class="hero-actions"><span class="hero-caption">LISTEN. SING. FEEL.</span><button class="button secondary import-top" data-action="import">${t("{0}导入你的曲谱{1}", i("upload"), i("arrow-up-right"))}</button></div><div class="hero-orbit" aria-hidden="true"><span></span><span></span><b>✧</b></div></div>
    <div class="workspace">
      <div class="main-column">
        <section class="card tuner-card" aria-label="${t("实时音高监测")}">
          <div class="card-header"><h2>${i("audio-lines")}<span id="monitor-title">${t("实时音准")}</span><small>PITCH OBSERVATORY</small></h2><div class="chart-tools"><span class="status" id="mic-status"><span></span>${t("麦克风未开启")}</span><button class="chart-expand-button" id="chart-expand-button" data-action="expand-chart" aria-pressed="false">${i("maximize-2")}<span>${t("放大曲线")}</span></button></div></div>
          <div class="pitch-readout"><div class="current-pitch"><span class="readout-label">YOUR NOTE</span><span id="live-note">—</span><span class="pitch-hz" id="live-hz">${t("等待你的声音")}</span></div><div class="tuning-readout"><span class="readout-label">INTONATION</span><strong id="live-cents">— <small>${t("音分")}</small></strong><span id="tuning-status">${t("准备好，就唱出一个音")}</span></div></div>
          <div id="cent-scale" aria-hidden="true"><div class="scale-track"><b id="cent-pointer" hidden></b></div><div class="scale-labels"><span>${t("偏低 −50")}</span><span>−25</span><strong>0</strong><span>+25</span><span>${t("+50 偏高")}</span></div></div>
          <div class="pitch-chart"><canvas id="pitch-canvas" role="img" aria-label="${t("最近十秒的演唱音高曲线，纵轴为音名，横轴为时间")}"></canvas><div class="chart-empty" id="chart-empty"><span class="empty-mic">${i("mic")}<b></b><b></b></span><strong>Your voice, in a new light.</strong><span>${t("开启麦克风，让第一个音点亮这里。")}</span></div><div class="chart-legend"><span class="legend-live"></span>${t("你的声音")}<span class="legend-target"></span><span id="chart-reference-label">${t("标准音")}</span><span class="chart-range" id="chart-range">${t("音域自适应")}</span><span class="chart-window">10 SEC WINDOW</span></div></div>
          <div class="target-dock" id="target-dock" aria-label="${t("目标音与播放")}"><div class="dock-label">${t("目标音")}<p class="target-frequency" id="target-frequency">261.63 <span>Hz</span></p></div></div>
          <div class="song-practice-dock" id="song-practice-dock" hidden><div class="song-transport"></div></div>
          <div class="tuner-bottom"><span id="microphone-help">${t("{0}建议佩戴耳机，识别更准确", i("headphones"))}</span><button class="button secondary mic-settings" data-action="settings">${t("{0}收音设置", i("sliders-horizontal"))}</button><button class="button primary" id="mic-button" data-action="mic" aria-describedby="microphone-help">${t("{0}开启麦克风", i("mic"))}</button></div>
        </section>
        <section class="card keyboard-card" id="keyboard-card"><div class="card-header"><h2>${t("{0}选择目标音", i("piano"))}</h2><div class="octave-switch"><button data-action="octave-down" aria-label="${t("降低键盘八度")}">${i("minus")}</button><span id="octave-label">C3 – B4</span><button data-action="octave-up" aria-label="${t("升高键盘八度")}">${i("plus")}</button></div></div><div class="keyboard-wrap"><div id="keyboard" class="keyboard" aria-label="${t("标准音键盘")}"></div></div><div class="keyboard-footer"><span><button class="text-button" data-action="shuffle-note">${t("{0}随机听一个音", i("repeat-2"))}</button></span><span>${t("电脑快捷键")} <kbd>A</kbd> – <kbd>K</kbd></span></div></section>
        <section class="card songs-card" id="songs-card" hidden><div class="card-header"><h2>${t("{0}我的曲谱", i("book-open"))}</h2><button class="text-button" data-action="editor">${t("手动编谱 {0}", i("plus"))}</button></div><div class="score-controls"><label>${t("选择曲谱")}<select id="score-select"></select></label><label>${t("速度")} <span id="bpm-text">80 BPM</span><input id="bpm" type="range" min="30" max="220" value="80"></label></div><div class="score-meta"><strong id="score-title"></strong><span id="score-meta"></span><button class="text-button" data-action="export" aria-label="${t("导出当前曲谱")}">${t("{0}导出", i("download"))}</button></div><div id="score-notes" class="score-notes" aria-label="${t("曲谱音符，点击可试听")}"></div><div class="range-controls"><label>${t("起始音符")}<input id="range-start" type="number" min="1" value="1"></label><span>${t("至")}</span><label>${t("结束音符")}<input id="range-end" type="number" min="1" value="1"></label><label>${t("移调")}<select id="transpose">${Array.from({ length: 25 }, (_, n) => `<option value="${n - 12}" ${n === 12 ? "selected" : ""}>${n === 12 ? t("原调") : t("{0}{1} 半音", n > 12 ? "+" : "", n - 12)}</option>`).join("")}</select></label></div><div class="song-actions"><label class="check-label"><input id="metronome" type="checkbox" checked>${t("节拍器")}</label><label class="check-label"><input id="guide" type="checkbox">${t("跟唱提示音")}</label><button class="icon-button" data-action="loop" id="loop-button" aria-label="${t("循环练习")}" aria-pressed="false">${i("repeat-2")}</button><button class="button secondary" data-action="listen" id="listen-button">${t("{0}听示范", i("headphones"))}</button><button class="button primary" data-action="practice" id="practice-button">${t("{0}开始练习", i("play"))}</button></div><p id="song-feedback" class="song-feedback" role="status">${t("先听一遍旋律，再跟着节拍唱。")}</p><div id="practice-result" class="practice-result" hidden></div></section>
        <div class="bottom-tip">${i("sparkles")}<span id="bottom-tip">${t("小提示：不用唱得很响亮。自然、稳定的声音，是最好的开始。")}</span></div>
      </div>
      <aside class="right-column">
        <section class="card reference-card"><div class="card-header"><h2>${t("{0}音色与播放", i("music-2"))}</h2><span class="tag">${t("标准音设置")}</span></div><div class="target-selector"><button class="round-button" data-action="target-down" aria-label="${t("降低目标音")}">${i("minus")}</button><div><strong id="target-note">C<span>4</span></strong><span id="target-solfege">${t("Do · 中央 C")}</span></div><button class="round-button" data-action="target-up" aria-label="${t("升高目标音")}">${i("plus")}</button></div><div class="timbre-label">${t("参考音色")}</div><div class="segmented"><button class="selected" data-instrument="piano" aria-pressed="true">${t("{0}钢琴", i("piano"))}</button><button data-instrument="accordion" aria-pressed="false">${t("{0}手风琴", i("music-2"))}</button></div><button class="button play-reference" id="reference-button" data-action="reference">${t("{0}播放标准音", i("volume-2"))}</button><label class="volume-control">${i("volume-2")}<input id="volume" type="range" min="0" max="100" value="55" aria-label="${t("标准音播放音量")}"><span id="volume-text">55%</span></label><div class="tuning-reference">${t("十二平均律")} <span>·</span> A4 = <span id="a4-display">440</span> Hz</div></section>
        <section class="card input-card"><div class="card-header"><h2>${t("输入状态")}</h2><span id="input-state">${t("未连接")}</span></div><div class="meter" id="input-meter">${Array.from({ length: 32 }, () => "<span></span>").join("")}</div><div class="meter-labels"><span>${t("安静")}</span><span>${t("适中")}</span><span>${t("响亮")}</span></div><p id="input-tip">${t("开启麦克风后，观察声音的输入强度。")}</p></section>
        <section class="practice-guide"><div class="guide-icon">${i("headphones")}</div><h3>${t("给自己 5 分钟")}</h3><p>${t("从一个舒服的音开始，")}<br>${t("听一听，唱一唱，再靠近一点。")}</p><div class="guide-steps"><span><b>1</b>${t("播放标准音，仔细聆听")}</span><span><b>2</b>${t("用「啊」或「呜」轻声模唱")}</span><span><b>3</b>${t("观察曲线，慢慢调整音高")}</span></div><div class="practice-stat"><span>${t("今日已练习")}</span><strong id="today-time">0 <small>${t("分钟")}</small></strong></div></section>
      </aside>
    </div>
    <footer><a href="https://github.com/Ruoyu-Tianyi/singing-key-practice" target="_blank" rel="noopener noreferrer">auralis <span class="footer-dot">/</span> SOURCE-AVAILABLE VOCAL STUDIO ${i("arrow-up-right")}</a><span>Make a little space for your voice. <span class="footer-heart">✧</span></span></footer>
  </div>
</main>
<div id="toast" class="toast" role="status" hidden></div>
<dialog id="import-dialog" aria-labelledby="import-dialog-title"><div class="dialog-head"><div><span class="eyebrow">YOUR MUSIC, YOUR PACE</span><h2 id="import-dialog-title">${t("把想唱的歌，带进练习室")}</h2></div><button class="icon-button" data-close aria-label="${t("关闭")}">${i("x")}</button></div><p>${t("MusicXML / MIDI 可直接导入。图片与 PDF 的识别结果需要校对。")}</p><label class="field">${t("曲谱类型")}<select id="import-kind"><option value="digital">MusicXML / MIDI / JSON</option><option value="jianpu">${t("图片 / PDF 简谱（本地文字识别）")}</option><option value="staff">${t("图片 / PDF 五线谱（Audiveris 服务）")}</option></select></label><label class="field" id="omr-field" hidden>${t("五线谱识别服务地址")}<input id="omr-endpoint" type="url" placeholder="http://127.0.0.1:8765/api/recognize"><small>${t("需自行运行附带的本地服务；曲谱只发送到此地址。")}</small></label><label class="upload-zone" for="score-file">${i("upload")}<strong>${t("点击选择你的曲谱")}</strong><span>${t("MusicXML、MXL、MIDI、JSON、PNG、JPG、PDF · 最大 20 MB")}</span><input id="score-file" type="file" accept=".xml,.musicxml,.mxl,.mid,.midi,.json,.png,.jpg,.jpeg,.webp,.pdf" hidden></label><p id="import-progress" class="import-progress" role="status"></p><div id="ocr-review" hidden><div class="notice">${t("简谱识别无法可靠保留上下标、八度和时值。请对照原谱修正，再保存。")}</div><label class="field">${t("识别文字")}<textarea id="ocr-text" rows="5"></textarea></label><button class="button primary" data-action="save-ocr">${t("校对完成，导入曲谱")}</button></div><div class="dialog-foot">${t("只有你主动选择五线谱服务时，曲谱才会离开此设备。首次简谱识别需联网下载识别模型。")}</div></dialog>
<dialog id="editor-dialog" class="composer-dialog" aria-labelledby="editor-dialog-title">${composerMarkup}</dialog>
<dialog id="settings-dialog" aria-labelledby="settings-dialog-title">
  <div class="dialog-head"><div><span class="eyebrow">TUNE YOUR LISTENING</span><h2 id="settings-dialog-title">${t("让练习更适合你")}</h2></div><button class="icon-button" data-close aria-label="${t("关闭")}">${i("x")}</button></div>
  <section class="settings-preview" aria-labelledby="mic-preview-title">
    <div class="mic-preview-heading"><h3 id="mic-preview-title">${t("实时收音预览")} <span id="mic-preview-status">${t("未开启")}</span></h3><button id="mic-preview-button" class="button secondary" data-action="preview-mic" aria-pressed="false">${t("{0}开启收音", i("mic"))}</button></div>
    <div class="mic-preview-readouts"><div class="mic-preview-pitch"><strong id="mic-preview-note">—</strong><div><span id="mic-preview-frequency">${t("等待你的声音")}</span><span id="mic-preview-cents">${t("— 音分")}</span></div></div><div class="mic-preview-input"><div><span>${t("分析音量")}</span><strong id="mic-preview-level">— dBFS</strong></div><div id="mic-preview-meter" class="mic-preview-meter" role="meter" aria-label="${t("增益后的分析音量")}" aria-valuemin="-72" aria-valuemax="0" aria-valuenow="-72" aria-describedby="mic-preview-help"><span id="mic-preview-fill"></span><b id="mic-preview-gate-marker"></b></div><small id="mic-preview-raw">${t("原始 — · 门限 —")}</small></div></div>
    <div class="mic-preview-chart"><canvas id="mic-preview-canvas" role="img" aria-label="${t("最近五秒的预览音高曲线，音域自动适应声音")}"></canvas><span id="mic-preview-message">${t("开启收音，边唱边调")}</span><small>5s</small></div>
    <div class="mic-calibration" aria-label="${t("自动收音校准")}">
      <div class="mic-calibration-toolbar"><button id="mic-calibrate-button" class="button secondary" data-action="calibrate-mic">${t("{0}自动校准", i("sparkles"))}</button><span id="mic-calibrate-step">${t("环境 → 试唱 → 微调")}</span><button id="mic-calibrate-cancel" class="calibration-cancel" data-action="cancel-calibration" hidden>${t("取消校准")}</button></div>
      <p id="mic-calibrate-status" role="status">${t("先安静 4 秒，再自然试唱 6 秒。")}</p>
      <div id="mic-calibrate-timing" hidden><progress id="mic-calibrate-progress" max="100" value="0" aria-label="${t("当前校准步骤进度")}"></progress><span id="mic-calibrate-countdown" aria-hidden="true"></span></div>
      <p id="mic-calibrate-detail" hidden></p>
    </div>
  </section>
  <div class="settings-body">
  <p class="settings-intro">${t("收音参数立即预览，保存后用于练习；关闭将放弃未保存的改动。")}</p>
  <fieldset class="settings-section"><legend>${t("麦克风收音")}</legend>
    <p class="setting-help">${t("轻声进不来：先试「轻声练习」或降低门限；声音已进来但显示慢：调整下方「响应速度」。两者作用不同。")}</p>
    <div class="mic-presets" aria-label="${t("收音场景预设")}"><button class="button secondary" data-action="mic-preset" data-preset="soft">${t("轻声练习")}</button><button class="button secondary" data-action="mic-preset" data-preset="balanced">${t("日常环境")}</button><button class="button secondary" data-action="mic-preset" data-preset="noisy">${t("环境较吵")}</button></div>
    <p class="setting-note">${t("预设会立即预览输入增益、音量门限和可信度的效果，保存后用于正式练习。")}</p>
    <label class="field" for="mic-gain">${t("收音灵敏度 · 输入增益")} <output id="mic-gain-value" for="mic-gain">1.0×</output><input id="mic-gain" type="range" min="0.5" max="4" step="0.1" value="1" aria-describedby="mic-gain-help"></label><p class="setting-help" id="mic-gain-help">${t("调高后更容易拾取轻声，也会放大背景声。这是本机分析增益，不改变系统麦克风音量，也不会从扬声器播放人声。")}</p>
    <label class="field" for="mic-gate">${t("音量门限")} <output id="mic-gate-value" for="mic-gate">0.008</output><input id="mic-gate" type="range" min="0.001" max="0.05" step="0.001" value="0.008" aria-describedby="mic-gate-help"></label><p class="setting-help" id="mic-gate-help">${t("越低越容易拾取轻声和尾音，也更容易收进环境声；越高越能忽略轻微噪声，但轻声曲线可能中断。数值是数字信号电平，不是实际声压。")}</p>
  </fieldset>
  <fieldset class="settings-section"><legend>${t("识别频率与音域")}</legend>
    <div class="mic-presets response-presets" aria-label="${t("收音响应速度")}"><button class="button secondary" data-action="response-preset" data-preset="fast">${t("快速响应")}</button><button class="button secondary" data-action="response-preset" data-preset="balanced">${t("均衡响应")}</button><button class="button secondary" data-action="response-preset" data-preset="low">${t("稳健低音")}</button></div>
    <p class="setting-help">${t("快速响应：短窗口、60 次/秒、80 ms 八度确认，适合快节奏但低音可能更不稳定；均衡：4096、30 次/秒、180 ms；稳健低音：8192、30 次/秒、180 ms，响应较慢。不会改变增益、门限或识别音域，保存后生效。")}</p>
    <label class="field">${t("八度跳变确认")}<select id="mic-octave-confirm" aria-describedby="mic-octave-help"><option value="0">${t("关闭 · 立即显示")}</option><option value="80">${t("80 ms · 较快")}</option><option value="180" selected>${t("180 ms · 稳健")}</option></select></label><p class="setting-help" id="mic-octave-help">${t("只对突然跳高或跳低八度的估计增加等待，避免泛音误判。关闭会更及时，也更容易出现 C3 跳到 C4；正常非八度换音不额外等待。蓝牙、设备缓冲和浏览器也可能产生延迟，跟唱延迟校正不会让收音变快。")}</p>
    <p class="setting-help" id="mic-preview-help">${t("音量条为增益后的数字电平（dBFS），竖线为音量门限。预览只在本机分析，人声不会通过扬声器回放。仅在面板内开启的收音会随面板关闭而停止。")}</p>
    <label class="field" for="mic-range-preset">${t("音域预设")}<select id="mic-range-preset"><option value="wide">${t("宽音域 · 50–2200 Hz")}</option><option value="low">${t("偏低音域 · 65–1000 Hz")}</option><option value="high">${t("偏高音域 · 130–2000 Hz")}</option><option value="custom">${t("自定义范围")}</option></select></label>
    <div class="settings-pair"><label class="field" for="mic-min-frequency">${t("最低音高（Hz）")}<input id="mic-min-frequency" type="number" min="40" max="500" step="1" value="50" aria-describedby="mic-range-help"><small>${t("可设为 40–500 Hz")}</small></label><label class="field" for="mic-max-frequency">${t("最高音高（Hz）")}<input id="mic-max-frequency" type="number" min="200" max="3000" step="1" value="2200" aria-describedby="mic-range-help"><small>${t("可设为 200–3000 Hz")}</small></label></div>
    <p class="setting-help" id="mic-range-help">${t("Hz 在这里表示声音高低：例如 A4 = 440 Hz。缩小范围会忽略范围外的音高估计，超出范围时不显示曲线；不会将声音移调，也不能代替降噪。")}</p>
    <label class="field" for="mic-refresh">${t("检测更新频率")}<select id="mic-refresh" aria-describedby="mic-refresh-help"><option value="10">${t("10 次/秒 · 更省电")}</option><option value="20">${t("20 次/秒 · 轻量")}</option><option value="30" selected>${t("30 次/秒 · 均衡")}</option><option value="60">${t("60 次/秒 · 更细密")}</option></select></label>
    <p class="setting-help" id="mic-refresh-help">${t("控制多久检测一次音高；较高可捕捉更密的变化，也更耗电。它不改变音名、识别上限或硬件采样率，实际次数受设备性能与屏幕刷新限制。")}</p>
    <div class="sample-rate-note"><span>${t("音频处理采样率")}</span><strong id="mic-sample-rate">${t("开启麦克风后显示")}</strong><p>${t("这是浏览器每秒处理的音频采样数，由浏览器与设备决定；与上面的音高 Hz、检测次数/秒不同。")}</p></div>
  </fieldset>
  <details class="settings-advanced"><summary>${t("更多检测选项 {0}", i("chevron-down"))}</summary><div>
    <label class="field" for="mic-clarity">${t("识别可信度门限")} <output id="mic-clarity-value" for="mic-clarity">87%</output><input id="mic-clarity" type="range" min="0.6" max="0.99" step="0.01" value="0.87" aria-describedby="mic-clarity-help"></label><p class="setting-help" id="mic-clarity-help">${t("较高会严格过滤不稳定的音高，曲线可能变少；较低更容易显示音高，也更可能出现跳动。此百分比是算法指标，不是唱准分数。")}</p>
    <label class="field" for="mic-window">${t("分析窗口")}<select id="mic-window" aria-describedby="mic-window-help"><option value="2048">${t("2048 个采样 · 短窗口")}</option><option value="4096" selected>${t("4096 个采样 · 均衡")}</option><option value="8192">${t("8192 个采样 · 长窗口")}</option></select></label><p class="setting-help" id="mic-window-help">${t("长窗口包含更多声音片段，有助于覆盖低音的更多振动周期，但响应变化可能更慢、计算更重。短窗口反应较快，低音可能较难稳定识别。更改窗口后，曲谱跟唱可能需要重新微调延迟校正。")}<span id="mic-window-time"></span></p>
  </div></details>
  <fieldset class="settings-section"><legend>${t("标准音与节奏")}</legend><div class="settings-pair"><label class="field">${t("标准音 A4（Hz）")}<input id="tuning" type="number" min="430" max="450" step="1" value="440"><small>${t("默认 440 Hz；用于音名换算和参考音，不是麦克风采样率。")}</small></label><label class="field">${t("跟唱延迟（毫秒）")}<input id="latency" type="number" min="0" max="500" step="10" value="100"><small>${t("用于输入延迟对齐，只影响曲谱练习的时间与评分。")}</small></label></div></fieldset>
  <p class="setting-help">${t("声音仅在本机分析。手机请通过 HTTPS 访问，并允许浏览器使用麦克风。标准音播放音量请在「音色与播放」中调整。")}</p>
  </div><p id="settings-error" role="alert" hidden></p><div class="settings-actions"><button class="button secondary" data-action="reset-mic-settings">${t("恢复收音默认值")}</button><button class="button primary" data-action="save-settings">${t("保存设置")}</button></div>
</dialog>
<dialog id="help-dialog" aria-labelledby="help-dialog-title"><div class="dialog-head"><h2 id="help-dialog-title">${t("从第一个音开始")}</h2><button class="icon-button" data-close aria-label="${t("关闭")}">${i("x")}</button></div><div class="help-content"></div></dialog>`;

document.documentElement.lang = language;
const languageButton = $("language-switch");
languageButton.textContent = language === "en" ? "中文" : "English";
languageButton.lang = language === "en" ? "zh-CN" : "en";
languageButton.addEventListener("click", switchLanguage);
app.insertAdjacentHTML("beforeend", historyDialogMarkup);
$("import-dialog")
  .querySelector(".dialog-head")!
  .insertAdjacentHTML(
    "afterend",
    `<button class="button secondary import-manual" data-action="editor">${t("粘贴简谱 / 手动编谱")}</button>`,
  );
document.querySelector("#help-dialog .help-content")!.innerHTML = helpContent;
document
  .querySelector(".topbar [data-action='settings']")!
  .insertAdjacentHTML(
    "beforebegin",
    `<button class="help-icon" data-action="history" aria-label="${t("练习记录")}">${i("timer")}</button>`,
  );
document
  .querySelector(".practice-guide")!
  .insertAdjacentHTML(
    "beforeend",
    `<button class="journal-entry" data-action="history">${t("{0}查看练习记录 {1}", i("timer"), i("chevron-right"))}</button>`,
  );
document
  .querySelector(".tuner-bottom")!
  .insertAdjacentHTML(
    "beforebegin",
    '<p id="audio-error" class="audio-error" role="status" hidden></p>',
  );
const settingsDialog = $<HTMLDialogElement>("settings-dialog");
const previewCanvas = $<HTMLCanvasElement>("mic-preview-canvas");
const previewContext = previewCanvas.getContext("2d")!;
const chartHost = document.querySelector<HTMLElement>(".workspace")!;
const tunerCard = document.querySelector<HTMLElement>(".tuner-card")!;
const mainColumn = document.querySelector<HTMLElement>(".main-column")!;
const keyboardCard = $("keyboard-card");
chartHost.prepend(keyboardCard, tunerCard);
function positionTarget() {
  if (view === "match" && !chartExpanded)
    keyboardCard.querySelector(".card-header")!.after($("target-dock"));
  else $("song-practice-dock").before($("target-dock"));
}
const inputCard = document.querySelector<HTMLElement>(".input-card")!;
mainColumn.insertBefore(inputCard, document.querySelector(".bottom-tip"));
// Keep one set of controls with the canvas, including in its enlarged dialog.
$("target-dock").append(
  document.querySelector(".target-selector")!,
  $("reference-button"),
);
$("song-practice-dock").prepend(document.querySelector(".score-controls")!);
$("song-practice-dock")
  .querySelector(".song-transport")!
  .append($("listen-button"), $("practice-button"));
$("song-practice-dock").append($("song-feedback"));
const fragmentControls = document.createElement("div");
fragmentControls.className = "fragment-dock";
fragmentControls.innerHTML = `<button id="choose-fragment" class="text-button" data-action="choose-fragment">${t("选片段")}</button><span id="fragment-summary"></span>`;
fragmentControls.append($("loop-button"));
$("song-feedback").before(fragmentControls);
$("loop-button").className = "button secondary loop-toggle";
$("score-notes").before(
  Object.assign(document.createElement("div"), {
    className: "fragment-toolbar",
    innerHTML: `<button class="button secondary" data-action="select-range" id="select-range" aria-pressed="false">${t("点选起止音符")}</button><button class="text-button" data-action="range-all">${t("恢复整首")}</button><button class="text-button" data-action="editor">${t("粘贴 / 编谱")}</button><p id="range-help" role="status">${t("点击音符可试听；先点「点选起止音符」可选择练习片段。")}</p>`,
  }),
);
$("score-notes").insertAdjacentHTML(
  "afterend",
  `<button class="text-button return-practice" data-action="return-practice">${t("回到曲线 · 练习所选片段 ↑")}</button>`,
);
function preferenceSelect(id: string) {
  const input = $<HTMLSelectElement>(id);
  const key = "auralis-" + id;
  try {
    const saved = localStorage.getItem(key);
    if (Array.from(input.options).some(option => option.value === saved))
      input.value = saved!;
  } catch { /* Storage is optional. */ }
  input.addEventListener("change", () => {
    try { localStorage.setItem(key, input.value); } catch { /* Session only. */ }
  });
  return input;
}

fragmentControls.insertAdjacentHTML("afterend", `
  <div class="practice-options">
    <label>${t("预备拍")} <select id="count-in">
      <option value="0">${t("无预备")}</option><option>1</option><option>2</option><option selected>4</option>
    </select></label>
    <select id="count-policy" aria-label="${t("循环练习")} · ${t("预备拍")}">
      <option value="first">${t("仅首次")}</option><option value="each">${t("每轮")}</option>
    </select>
    <label>${t("循环间隔")} <select id="loop-gap">
      <option value="0">0 s</option><option value="500">0.5 s</option><option value="1000" selected>1 s</option><option value="2000">2 s</option>
    </select></label>
  </div>`);
const beats = preferenceSelect("count-in");
const policy = preferenceSelect("count-policy");
const gap = preferenceSelect("loop-gap");
function syncPolicy() { policy.disabled = beats.value === "0"; }
beats.onchange = syncPolicy;
syncPolicy();

const noteOptions = Array.from({ length: 128 }, (_, n) =>
  `<option value="${n}">${noteLabel(n)}</option>`).join("");
tunerCard.querySelector(".pitch-chart")!.insertAdjacentHTML("beforebegin", `
  <div class="practice-options">
    <label>${t("图表音域")} <select id="chart-mode">
      <option value="auto">${t("自动")}</option><option value="fixed">${t("固定")}</option><option value="focus">${t("聚焦")}</option>
    </select></label>
    <span id="fixed-notes" hidden>
      <select id="chart-low" aria-label="${t("下限音")}">${noteOptions}</select> –
      <select id="chart-high" aria-label="${t("上限音")}">${noteOptions}</select>
    </span>
    <button type="button" id="zoom-out" aria-label="${t("扩大音域")}">−</button>
    <output id="focus-span" hidden></output>
    <button type="button" id="zoom-in" aria-label="${t("缩小音域")}">+</button>
  </div>`);
const chartMode = $<HTMLSelectElement>("chart-mode");
const lower = $<HTMLSelectElement>("chart-low");
const upper = $<HTMLSelectElement>("chart-high");
lower.value = "48";
upper.value = "72";
const spans = [0.5, 1, 2, 4, 6, 12, 24];
let zoomIndex = 1;
function syncChart() {
  const fixed = chartMode.value === "fixed";
  $("fixed-notes").hidden = !fixed;
  $("focus-span").hidden = chartMode.value !== "focus";
  $("focus-span").textContent = `±${spans[zoomIndex] * 100} ¢`;
  $<HTMLButtonElement>("zoom-in").disabled = fixed
    ? +upper.value - +lower.value <= 1 : chartMode.value === "focus" && zoomIndex === 0;
  $<HTMLButtonElement>("zoom-out").disabled = fixed
    ? +lower.value === 0 && +upper.value === 127 : chartMode.value === "focus" && zoomIndex === spans.length - 1;
}
lower.options[127].disabled = upper.options[0].disabled = true;
lower.onchange = () => {
  if (+lower.value >= +upper.value) upper.value = String(+lower.value + 1);
  syncChart();
};
upper.onchange = () => {
  if (+upper.value <= +lower.value) lower.value = String(+upper.value - 1);
  syncChart();
};
chartMode.onchange = syncChart;
function zoomChart(direction: number) {
  if (chartMode.value === "fixed") {
    const width = +upper.value - +lower.value;
    const next = Math.min(127, direction > 0 ? width * 2 : Math.floor(width / 2));
    const start = Math.max(0, Math.min(127 - next, +lower.value + Math.floor((width - next) / 2)));
    lower.value = String(start);
    upper.value = String(start + next);
  } else {
    zoomIndex = chartMode.value === "auto" ? (direction > 0 ? 5 : 2) : zoomIndex + direction;
    chartMode.value = "focus";
  }
  syncChart();
}
$("zoom-in").onclick = () => zoomChart(-1);
$("zoom-out").onclick = () => zoomChart(1);
syncChart();

const chartDialog = document.createElement("dialog");
chartDialog.id = "chart-focus-dialog";
chartDialog.className = "chart-focus-dialog";
chartDialog.setAttribute("aria-label", t("放大的实时音高曲线"));
document.body.append(chartDialog);
let chartExpanded = false;

function setChartExpanded(expanded: boolean) {
  chartExpanded = expanded;
  positionTarget();
  if (expanded) {
    chartDialog.append(tunerCard);
    chartDialog.showModal();
  } else {
    if (chartDialog.open) chartDialog.close();
    chartHost.insertBefore(tunerCard, mainColumn);
  }
  const button = $("chart-expand-button");
  button.setAttribute("aria-pressed", String(expanded));
  button.innerHTML =
    i(expanded ? "minimize-2" : "maximize-2") +
    `<span>${expanded ? t("还原曲线") : t("放大曲线")}</span>`;
  refreshIcons();
  button.focus({ preventScroll: true });
}
chartDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  setChartExpanded(false);
});
chartDialog.addEventListener("close", () => {
  if (chartExpanded) setChartExpanded(false);
});

function refreshIcons() {
  createIcons({ icons: iconSet, attrs: { "stroke-width": 1.7 } });
}
function setText(id: string, value: string) {
  const node = $(id);
  if (node.textContent !== value) node.textContent = value;
}
function setMarkup(id: string, value: string) {
  const node = $(id);
  if (node.innerHTML !== value) node.innerHTML = value;
}
const microphoneFields: Record<keyof MicrophoneSettings, string> = {
  inputGain: "mic-gain",
  noiseThreshold: "mic-gate",
  minFrequency: "mic-min-frequency",
  maxFrequency: "mic-max-frequency",
  clarityThreshold: "mic-clarity",
  updateRateHz: "mic-refresh",
  fftSize: "mic-window",
  octaveConfirmationMs: "mic-octave-confirm",
};
const frequencyPresets: Record<string, [number, number]> = {
  wide: [50, 2200],
  low: [65, 1000],
  high: [130, 2000],
};
function updateMicrophoneDescriptions() {
  document
    .querySelectorAll<HTMLElement>('[data-action="response-preset"]')
    .forEach((button) => {
      const presets: Record<string, number[]> = {
        fast: [60, 2048, 80],
        balanced: [30, 4096, 180],
        low: [30, 8192, 180],
      };
      const values = presets[button.dataset.preset!];
      const selected = values.every(
        (value, index) =>
          value ===
          Number(
            $<HTMLSelectElement>(
              ["mic-refresh", "mic-window", "mic-octave-confirm"][index],
            ).value,
          ),
      );
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  setText(
    "mic-gain-value",
    `${Number($<HTMLInputElement>("mic-gain").value).toFixed(1)}×`,
  );
  setText(
    "mic-gate-value",
    Number($<HTMLInputElement>("mic-gate").value).toFixed(3),
  );
  setText(
    "mic-clarity-value",
    `${Math.round(Number($<HTMLInputElement>("mic-clarity").value) * 100)}%`,
  );
  const minimum = Number($<HTMLInputElement>("mic-min-frequency").value);
  const maximum = Number($<HTMLInputElement>("mic-max-frequency").value);
  $<HTMLSelectElement>("mic-range-preset").value =
    Object.entries(frequencyPresets).find(
      ([, range]) => range[0] === minimum && range[1] === maximum,
    )?.[0] ?? "custom";
  const rate = engine.microphoneSampleRate;
  setText(
    "mic-sample-rate",
    rate ? `${rate.toLocaleString()} Hz` : t("开启麦克风后显示"),
  );
  const window = Number($<HTMLSelectElement>("mic-window").value);
  setText(
    "mic-window-time",
    rate
      ? ` ${t("当前窗口约 {0} 毫秒。", ((window / rate) * 1000).toFixed(1))}`
      : ` ${t("以 48,000 Hz 为例，此窗口约 {0} 毫秒，实际时长在开启麦克风后显示。", ((window / 48000) * 1000).toFixed(1))}`,
  );
  if (settingsDialog.open) updateMicrophonePreview();
}
function fillMicrophoneSettings(settings: MicrophoneSettings) {
  for (const [key, id] of Object.entries(microphoneFields)) {
    $<HTMLInputElement | HTMLSelectElement>(id).value = String(
      settings[key as keyof MicrophoneSettings],
    );
  }
  $("settings-error").hidden = true;
  updateMicrophoneDescriptions();
}
function readMicrophoneSettings(
  reportErrors = true,
): MicrophoneSettings | null {
  const result: Record<string, number> = {};
  for (const [key, id] of Object.entries(microphoneFields)) {
    const input = $<HTMLInputElement | HTMLSelectElement>(id);
    if (
      !input.value ||
      !input.checkValidity() ||
      !Number.isFinite(Number(input.value))
    ) {
      if (reportErrors) {
        setText(
          "settings-error",
          t("请填写有效的收音设置，数值需在各项标注的范围内。"),
        );
        $("settings-error").hidden = false;
        input.focus();
      }
      return null;
    }
    result[key] = Number(input.value);
  }
  if (result.minFrequency >= result.maxFrequency) {
    if (reportErrors) {
      setText(
        "settings-error",
        t("最低音高必须小于最高音高。请检查识别范围。"),
      );
      $("settings-error").hidden = false;
      $("mic-min-frequency").focus();
    }
    return null;
  }
  return result as unknown as MicrophoneSettings;
}
function resetPreviewFrames() {
  previewFrame = null;
  previewSamples = [];
  previewReceivedAt = 0;
  lastPreviewPaint = -Infinity;
  previewViewport.reset();
}
function receivePreviewFrame(next: PitchFrame) {
  if (!settingsDialog.open || !mic) return;
  const now = performance.now();
  advanceCalibration(now);
  if (calibrationPhase === "noise" || calibrationPhase === "voice") {
    if (!calibrationFirstFrameAt) calibrationFirstFrameAt = now;
    calibrationLastFrameAt = now;
    (calibrationPhase === "noise" ? calibrationNoise : calibrationVoice).push({
      rms: next.rms,
      clarity: next.clarity,
      frequency: next.frequency,
    });
  }
  previewFrame = next;
  previewReceivedAt = now;
  previewSamples.push({ t: previewReceivedAt, midi: next.midi });
  while (
    previewSamples.length &&
    previewSamples[0].t < previewReceivedAt - 5500
  )
    previewSamples.shift();
}
function updateMicrophonePreview() {
  if (!settingsDialog.open) return;
  const draft = readMicrophoneSettings(false);
  previewInvalid = draft === null;
  if (draft) {
    previewSettings = draft;
    // Calibration reads raw RMS independently of the current gate. The normal
    // preview still displays the draft gain; no practice settings are changed.
    const analysis = calibrationIsActive()
      ? {
          ...draft,
          inputGain: 4,
          noiseThreshold: 0.001,
          clarityThreshold: 0.6,
          updateRateHz: 30 as const,
          fftSize: 4096 as const,
        }
      : draft;
    engine.setMicrophonePreview(analysis, receivePreviewFrame);
  }
  updateCalibrationUI();
  renderMicrophonePreview(performance.now(), true);
}
function closeMicrophonePreview() {
  cancelCalibration();
  engine.clearMicrophonePreview();
  const stopOwned = previewOwnsMicrophone;
  previewOwnsMicrophone = false;
  previewInvalid = false;
  resetPreviewFrames();
  if (stopOwned) stopMic();
}
settingsDialog.addEventListener("close", closeMicrophonePreview);

function calibrationIsActive() {
  return ["connecting", "noise", "ready", "voice"].includes(calibrationPhase);
}
function updateCalibrationUI(now = performance.now()) {
  const active = calibrationIsActive();
  const measuring =
    calibrationPhase === "noise" || calibrationPhase === "voice";
  const button = $<HTMLButtonElement>("mic-calibrate-button");
  const label =
    calibrationPhase === "ready"
      ? t("开始试唱")
      : calibrationPhase === "noise"
        ? t("测量环境中")
        : calibrationPhase === "voice"
          ? t("试唱采样中")
          : calibrationPhase === "connecting"
            ? t("连接麦克风")
            : calibrationPhase === "success" || calibrationPhase === "error"
              ? t("重新校准")
              : t("自动校准");
  if (button.textContent !== label) {
    button.innerHTML =
      i(calibrationPhase === "ready" ? "mic" : "sparkles") + label;
    refreshIcons();
  }
  button.disabled =
    measuring || calibrationPhase === "connecting" || (micBusy && !active);
  $("mic-calibrate-cancel").hidden = !active;
  $("mic-calibrate-step").hidden = active;
  setText("mic-calibrate-status", calibrationMessage);
  $("mic-calibrate-status").classList.toggle(
    "calibration-error",
    calibrationPhase === "error",
  );
  $("mic-calibrate-detail").hidden = !calibrationDetail;
  setText("mic-calibrate-detail", calibrationDetail);
  $("mic-calibrate-timing").hidden = !measuring;
  if (measuring) {
    const duration = calibrationPhase === "noise" ? 4000 : 6000;
    const elapsed = Math.max(0, now - calibrationStartedAt);
    $<HTMLProgressElement>("mic-calibrate-progress").value = Math.min(
      100,
      (elapsed / duration) * 100,
    );
    setText(
      "mic-calibrate-countdown",
      t("{0} 秒", Math.max(0, Math.ceil((duration - elapsed) / 1000))),
    );
  }
  settingsDialog
    .querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLButtonElement>(
      '.settings-body input, .settings-body select, .mic-presets button, [data-action="reset-mic-settings"], [data-action="save-settings"]',
    )
    .forEach((input) => {
      input.disabled = active;
    });
}
function resetCalibrationWindow() {
  calibrationStartedAt = performance.now();
  calibrationFirstFrameAt = calibrationLastFrameAt = 0;
}
function markCalibrationManual() {
  if (calibrationPhase === "success") {
    calibrationMessage = t("当前参数已手动调整，正在实时预览。满意后保存。");
  }
}
function cancelCalibration(
  message = t("先安静 4 秒，再自然试唱 6 秒。"),
  cancelPending = true,
) {
  const pendingOwned =
    cancelPending &&
    calibrationPhase === "connecting" &&
    previewOwnsMicrophone &&
    micBusy;
  ++calibrationGeneration;
  calibrationPhase = "idle";
  calibrationNoise = [];
  calibrationVoice = [];
  calibrationMessage = message;
  calibrationDetail = "";
  if (pendingOwned) {
    previewOwnsMicrophone = false;
    stopMic();
  }
  if (settingsDialog.open) updateMicrophonePreview();
  else updateCalibrationUI();
}
function failCalibration(reason: string) {
  ++calibrationGeneration;
  calibrationPhase = "error";
  calibrationNoise = [];
  calibrationVoice = [];
  calibrationMessage = reason;
  calibrationDetail = t(
    "参数未改动。调整环境或麦克风距离后可重试，也可手动微调。",
  );
  updateMicrophonePreview();
}
async function startCalibration() {
  if (!settingsDialog.open) return;
  if (calibrationPhase === "ready") {
    calibrationPhase = "voice";
    calibrationVoice = [];
    calibrationMessage = t("用平时练习的音量，持续唱一个舒服的「啊」。");
    resetCalibrationWindow();
    updateCalibrationUI();
    return;
  }
  if (calibrationIsActive() || micBusy || !readMicrophoneSettings()) return;
  const generation = ++calibrationGeneration;
  calibrationPhase = "connecting";
  calibrationNoise = [];
  calibrationVoice = [];
  calibrationMessage = mic
    ? t("准备测量环境，请保持安静。")
    : t("请允许麦克风访问，连接后开始测量环境。");
  calibrationDetail = t(
    "校准只推荐灵敏度和门限；完成后可微调，保存才用于练习。",
  );
  stopSong();
  updateMicrophonePreview();
  if (!mic) {
    previewOwnsMicrophone = true;
    await toggleMic();
  }
  if (generation !== calibrationGeneration || !settingsDialog.open) return;
  if (!mic) {
    failCalibration(micError || t("无法开始收音，请检查麦克风后重试。"));
    return;
  }
  calibrationPhase = "noise";
  calibrationMessage = t("第一步 · 保持安静，正在测量环境噪声。");
  resetCalibrationWindow();
  updateMicrophonePreview();
}
function advanceCalibration(now: number) {
  if (calibrationPhase !== "noise" && calibrationPhase !== "voice") return;
  const duration = calibrationPhase === "noise" ? 4000 : 6000;
  if (now - calibrationStartedAt < duration) return;
  if (
    !mic ||
    !calibrationFirstFrameAt ||
    now - calibrationLastFrameAt > 500 ||
    calibrationLastFrameAt - calibrationFirstFrameAt < duration * 0.6
  ) {
    failCalibration(t("收音采样不连续，请保持页面在前台后重试。"));
    return;
  }
  if (calibrationPhase === "noise") {
    if (calibrationNoise.length < 20) {
      failCalibration(t("环境采样不足，请确认麦克风正常收音后重试。"));
      return;
    }
    calibrationPhase = "ready";
    calibrationMessage = t("环境采样完成。准备好后，点击「开始试唱」。");
    updateCalibrationUI(now);
    return;
  }
  const result = recommendMicrophoneSettings(
    calibrationNoise,
    calibrationVoice,
  );
  calibrationNoise = [];
  calibrationVoice = [];
  if (!result.success) {
    failCalibration(result.reason);
    return;
  }
  calibrationPhase = "success";
  calibrationMessage = t(
    "推荐 {0}× · 门限 {1}，已用于预览。",
    result.settings.inputGain.toFixed(1),
    result.settings.noiseThreshold.toFixed(3),
  );
  calibrationDetail = t(
    "环境 {0} · 试唱 {1}。可继续手动微调，满意后保存。",
    formatAmplitude(result.noiseRms),
    formatAmplitude(result.voiceRms),
  );
  $<HTMLInputElement>("mic-gain").value = String(result.settings.inputGain);
  $<HTMLInputElement>("mic-gate").value = String(
    result.settings.noiseThreshold,
  );
  resetPreviewFrames();
  updateMicrophoneDescriptions();
}

function renderMicrophonePreview(now: number, force = false) {
  if (
    !settingsDialog.open ||
    (!force && now - lastPreviewPaint < 1000 / previewSettings.updateRateHz)
  )
    return;
  lastPreviewPaint = now;
  updateCalibrationUI(now);
  const fresh = mic && previewFrame !== null && now - previewReceivedAt <= 350;
  const raw =
    fresh && Number.isFinite(previewFrame!.rms)
      ? Math.max(0, previewFrame!.rms)
      : 0;
  const adjusted = raw * previewSettings.inputGain;
  const valid =
    fresh &&
    adjusted >= previewSettings.noiseThreshold &&
    previewFrame!.clarity >= previewSettings.clarityThreshold &&
    previewFrame!.midi !== null &&
    Number.isFinite(previewFrame!.midi) &&
    previewFrame!.frequency !== null &&
    Number.isFinite(previewFrame!.frequency) &&
    previewFrame!.frequency >= previewSettings.minFrequency &&
    previewFrame!.frequency <= previewSettings.maxFrequency;
  document
    .querySelector(".settings-preview")!
    .classList.toggle("is-listening", mic);
  setText(
    "mic-preview-status",
    micBusy ? t("连接中") : mic ? t("正在聆听") : t("未开启"),
  );
  const label = micBusy ? t("取消连接") : mic ? t("停止收音") : t("开启收音");
  const button = $("mic-preview-button");
  button.setAttribute("aria-pressed", String(mic));
  if (button.textContent !== label) {
    button.innerHTML = i(mic || micBusy ? "square" : "mic") + label;
    refreshIcons();
  }
  setText("mic-preview-note", valid ? noteLabel(previewFrame!.midi!) : "—");
  setText(
    "mic-preview-frequency",
    valid
      ? `${previewFrame!.frequency!.toFixed(1)} Hz`
      : mic
        ? t("等待稳定音高")
        : t("等待你的声音"),
  );
  const cents =
    valid &&
    previewFrame!.cents !== null &&
    Number.isFinite(previewFrame!.cents)
      ? Math.round(previewFrame!.cents)
      : null;
  setText(
    "mic-preview-cents",
    cents === null
      ? t("— 音分")
      : t("{0}{1} 音分", cents > 0 ? "+" : "", cents),
  );
  $("mic-preview-cents").classList.toggle(
    "in-tune",
    cents !== null && Math.abs(cents) <= 25,
  );
  setText("mic-preview-level", formatAmplitude(adjusted));
  setText(
    "mic-preview-raw",
    t(
      "原始 {0} · 门限 {1}",
      formatAmplitude(raw).replace(" dBFS", ""),
      formatAmplitude(previewSettings.noiseThreshold).replace(" dBFS", ""),
    ),
  );
  $("mic-preview-fill").style.width = `${meterPosition(adjusted) * 100}%`;
  $("mic-preview-gate-marker").style.left =
    `${meterPosition(previewSettings.noiseThreshold) * 100}%`;
  const meter = $("mic-preview-meter");
  const db = Math.max(PREVIEW_FLOOR_DB, Math.min(0, amplitudeDb(adjusted)));
  meter.setAttribute("aria-valuenow", db.toFixed(1));
  meter.setAttribute(
    "aria-valuetext",
    t("增益后 {0}，原始 {1}", formatAmplitude(adjusted), formatAmplitude(raw)),
  );
  const message = previewInvalid
    ? t("参数未完整，保留上一组有效预览")
    : micBusy
      ? t("等待麦克风授权，可点击取消")
      : !mic
        ? micError || t("开启收音，边唱边调")
        : !fresh || raw === 0
          ? t("轻声唱一个持续的音")
          : adjusted < previewSettings.noiseThreshold
            ? t("低于音量门限 · 可提高灵敏度或降低门限")
            : !valid
              ? t("等待稳定音高 · 检查音域与可信度")
              : t("实时预览中 · 保存后用于练习");
  setText("mic-preview-message", message);
  $("mic-preview-message").classList.toggle(
    "preview-warning",
    previewInvalid || !!micError,
  );
  const rect = previewCanvas.getBoundingClientRect(),
    dpr = window.devicePixelRatio || 1;
  if (rect.width < 1 || rect.height < 1) return;
  const w = rect.width,
    h = rect.height;
  if (
    previewCanvas.width !== Math.round(w * dpr) ||
    previewCanvas.height !== Math.round(h * dpr)
  ) {
    previewCanvas.width = Math.round(w * dpr);
    previewCanvas.height = Math.round(h * dpr);
  }
  const ctx = previewContext;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const { low, high } = previewViewport.update(
    selectPitchRange(previewSamples, { now, windowMs: 5000 }),
    now,
  );
  const left = 29,
    right = w - 8,
    top = 7,
    bottom = Math.max(8, h - 21);
  const y = (midi: number) =>
    bottom - ((midi - low) / (high - low)) * (bottom - top);
  ctx.font = "9px 'Space Grotesk', system-ui";
  const step = chooseNoteLabelStep({ low, high }, bottom - top);
  for (let midi = low; midi <= high; midi++) {
    if (((midi % step) + step) % step !== 0) continue;
    ctx.strokeStyle = "rgba(159,184,209,.12)";
    ctx.beginPath();
    ctx.moveTo(left, y(midi));
    ctx.lineTo(right, y(midi));
    ctx.stroke();
    ctx.fillStyle = "#8295b0";
    ctx.fillText(noteLabel(midi), 1, y(midi) + 3);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, Math.max(1, right - left), Math.max(1, bottom - top));
  ctx.clip();
  ctx.beginPath();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#6fe6e9";
  let pen = false;
  for (const sample of previewSamples) {
    const x = left + ((sample.t - now + 5000) / 5000) * (right - left);
    if (
      sample.midi === null ||
      !Number.isFinite(sample.midi) ||
      x < left ||
      x > right
    ) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(x, y(sample.midi));
    else ctx.moveTo(x, y(sample.midi));
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}
function toast(message: string) {
  $("toast").textContent = message;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => ($("toast").hidden = true), 5000);
}
let toastTimer = 0;

function downloadJson(text: string, filename: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function savePracticeHistory() {
  try {
    localStorage.setItem(
      "auralis-practice-history",
      JSON.stringify(practiceHistory),
    );
    historySaved = true;
  } catch {
    historySaved = false;
    toast(t("练习记录暂未保存到浏览器，请在练习记录中导出备份。"));
  }
}

function renderPracticeHistory() {
  const summary = summarizePracticeHistory(practiceHistory, new Date());
  const minutes =
    summary.durationSeconds > 0 && summary.durationSeconds < 60
      ? "&lt;1"
      : Math.floor(summary.durationSeconds / 60);
  $("history-summary").innerHTML =
    `<div><strong>${summary.sessions}</strong><span>${t("完成练习")}</span></div><div><strong>${minutes}</strong><span>${t("练习分钟")}</span></div><div><strong>${summary.practiceDays}<small> / 7</small></strong><span>${t("练习天数")}</span></div>`;
  const max = Math.max(1, ...summary.days.map((day) => day.sessions));
  $("history-week").innerHTML = summary.days
    .map(
      (day) =>
        `<div class="journal-day" aria-label="${t("{0}，{1} 次练习", escape(day.date), day.sessions)}"><span>${day.sessions || "·"}</span><div><b style="height:${day.sessions ? Math.max(8, (day.sessions / max) * 100) : 3}%" class="${day.sessions ? "has-practice" : ""}"></b></div><small>${t("{0}日", Number(day.date.slice(-2)))}</small></div>`,
    )
    .join("");
  $("history-count").textContent = `${practiceHistory.length} / 100`;
  $("history-storage-warning").hidden = historySaved;
  $("history-list").innerHTML = practiceHistory.length
    ? practiceHistory
        .map((record) => {
          const available = [...builtinScores, ...customScores].some(
            (s) => s.id === record.scoreId && s.notes.length >= record.rangeEnd,
          );
          const date = new Date(record.completedAt).toLocaleString(language, {
            month: "numeric",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });
          return `<article class="journal-record"><div class="journal-record-heading"><div><h4>${escape(builtinScores.find((s) => s.id === record.scoreId)?.title ?? record.title)}</h4><time datetime="${escape(record.completedAt)}">${escape(date)}</time></div><button class="button secondary" data-action="retry-history" data-record-id="${escape(record.id)}" ${available ? "" : "disabled"}>${available ? t("再练一次") : t("需导入原曲谱")}</button></div><p class="journal-record-meta">${t("{0} BPM · 第 {1}–{2} 音 · {3}", record.bpm, record.rangeStart, record.rangeEnd, record.transpose === 0 ? t("原调") : t("{0}{1} 半音", record.transpose > 0 ? "+" : "", record.transpose))}</p><dl><div><dt>${t("音准命中")}</dt><dd>${record.pitchAccuracy === null ? "—" : `${record.pitchAccuracy}%`}</dd></div><div><dt>${t("发声覆盖")}</dt><dd>${record.coverage}%</dd></div><div><dt>${t("换音偏差")}</dt><dd>${record.rhythmOffsetMs === null ? "—" : `${record.rhythmOffsetMs} ms`}</dd></div></dl>${record.pitchAccuracy === null ? `<p class="journal-no-voice">${t("本次未检测到有效人声，可校准收音后重试。")}</p>` : ""}</article>`;
        })
        .join("")
    : `<div class="journal-empty">${i("music-2")}<h3>${t("给下一次进步，留个起点")}</h3><p>${t("完成一遍曲谱或片段练习，记录就会出现在这里。示范和中途停止不会计入。")}</p><button class="button primary" data-action="history-start">${t("去练一小段")}</button></div>`;
  document.querySelector<HTMLButtonElement>(
    '[data-action="export-history"]',
  )!.disabled = !practiceHistory.length;
  refreshIcons();
}

function updateDiagnostics() {
  const details = {
    application: `Auralis ${APP_VERSION}`,
    browser: navigator.userAgent,
    secureContext: window.isSecureContext,
    microphoneSupported: Boolean(navigator.mediaDevices?.getUserMedia),
    audioSupported: Boolean(
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: unknown }).webkitAudioContext,
    ),
    microphoneState: mic ? "listening" : micBusy ? "connecting" : "off",
    sampleRate: engine.microphoneSampleRate,
    tuningA4: engine.a4,
    latencyMs: inputLatencyMs,
    microphoneSettings,
    version: APP_VERSION,
  };
  $<HTMLTextAreaElement>("support-diagnostics").value = JSON.stringify(
    details,
    null,
    2,
  );
}

function volume() {
  return Number($<HTMLInputElement>("volume").value) / 100;
}
function persist() {
  try {
    localStorage.setItem("shengzhun-stats", JSON.stringify(stats));
    localStorage.setItem("shengzhun-scores", JSON.stringify(customScores));
    return true;
  } catch {
    toast(t("浏览器存储不可用，关闭页面后曲谱可能不会保留。"));
    return false;
  }
}
function localDate() {
  return new Date().toLocaleDateString("sv-SE");
}
function addTime(seconds: number) {
  if (stats.date !== localDate())
    stats = { seconds: 0, sessions: 0, best: 0, date: localDate() };
  stats.seconds += Math.max(0, seconds);
  persist();
  updateStats();
}
function updateStats() {
  setMarkup(
    "today-time",
    `${stats.date === localDate() ? Math.floor(stats.seconds / 60) : 0} <small>${t("分钟")}</small>`,
  );
}
function updateTarget() {
  const label = noteLabel(target);
  $("target-note").innerHTML =
    `${escape(label.slice(0, -1))}<span>${label.slice(-1)}</span>`;
  $("target-frequency").innerHTML =
    `${midiToFrequency(target, engine.a4).toFixed(2)} <span>Hz</span>`;
  $("target-solfege").textContent =
    [
      "Do",
      "Do ♯",
      "Re",
      "Re ♯",
      "Mi",
      "Fa",
      "Fa ♯",
      "Sol",
      "Sol ♯",
      "La",
      "La ♯",
      "Si",
    ][target % 12] + (target === 60 ? ` ${t("· 中央 C")}` : "");
  document.querySelectorAll<HTMLElement>("[data-key]").forEach((k) => {
    k.classList.toggle("selected-key", Number(k.dataset.key) === target);
    k.setAttribute("aria-pressed", String(Number(k.dataset.key) === target));
  });
}
function renderKeyboard() {
  const start = (octave + 1) * 12;
  const whites = [0, 2, 4, 5, 7, 9, 11];
  $("keyboard").innerHTML =
    Array.from({ length: 14 }, (_, n) => {
      const midi = start + Math.floor(n / 7) * 12 + whites[n % 7];
      return `<button class="white-key" data-key="${midi}" aria-label="${t("播放 {0}", noteLabel(midi))}"><span>${noteLabel(midi)}</span></button>`;
    }).join("") +
    Array.from({ length: 2 }, (_, o) =>
      [1, 3, 6, 8, 10]
        .map((s, n) => {
          const positions = [1, 2, 4, 5, 6];
          const midi = start + o * 12 + s;
          return `<button class="black-key" style="left:${((o * 7 + positions[n]) / 14) * 100}%" data-key="${midi}" aria-label="${t("播放 {0}", noteLabel(midi))}"><span>${noteLabel(midi)}</span></button>`;
        })
        .join(""),
    ).join("");
  $("octave-label").textContent = `C${octave} – B${octave + 1}`;
  updateTarget();
}
function setView(next: View) {
  if (view !== next && chartExpanded) setChartExpanded(false);
  if (view !== next) {
    stopSong();
    selectingRange = false;
    rangeAnchor = null;
    updateFragmentUI();
  }
  view = next;
  document.body.dataset.mode = view;
  document.querySelectorAll<HTMLElement>("[data-view]").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
    b.setAttribute("aria-current", b.dataset.view === view ? "page" : "false");
  });
  const titles = {
    tuner: [
      t("实时音准仪"),
      "Find your <em>frequency.</em>",
      t("自由唱一个长音，指针显示你与最近标准音的距离。"),
    ],
    match: [
      t("标准音模唱"),
      "Feel the <em>resonance.</em>",
      t("点击琴键听音，再开麦模唱。曲线会始终对准你选的目标音。"),
    ],
    songs: [
      t("曲谱练习"),
      "Follow your <em>melody.</em>",
      t("放慢一点，练好一小段，再把它们连成一首歌。"),
    ],
  };
  $("breadcrumb").textContent = titles[view][0];
  $("page-title").innerHTML = titles[view][1];
  $("page-subtitle").textContent = titles[view][2];
  $("monitor-title").textContent =
    view === "songs"
      ? t("旋律跟唱")
      : view === "match"
        ? t("目标音模唱")
        : t("实时音准");
  positionTarget();
  keyboardCard.hidden = view !== "match";
  document.querySelector<HTMLElement>(".reference-card")!.hidden =
    view === "tuner";
  document.querySelector<HTMLElement>(".practice-guide")!.hidden =
    view === "tuner";
  $("cent-scale").hidden = view !== "tuner";
  $("songs-card").hidden = view !== "songs";
  $("target-dock").hidden = view !== "match";
  $("song-practice-dock").hidden = view !== "songs";
  const heading = document.querySelector<HTMLElement>(".page-heading");
  if (
    heading?.animate &&
    !window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
  ) {
    heading.animate(
      [
        { opacity: 0.35, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 220, easing: "ease-out" },
    );
  }
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
}
async function toggleMic() {
  if (micBusy) {
    stopMic();
    return;
  }
  if (mic) {
    stopMic();
    return;
  }
  const generation = ++micGeneration;
  micError = "";
  micBusy = true;
  updateMic();
  try {
    await engine.startMicrophone(onPitch);
    if (generation !== micGeneration) return;
    mic = true;
    monitorStarted = performance.now();
    frame = null;
    samples = [];
  } catch (error) {
    if (generation === micGeneration) {
      micError =
        error instanceof Error
          ? error.message
          : t("无法开启麦克风，请检查浏览器权限。");
      toast(micError);
    }
  } finally {
    if (generation === micGeneration) {
      micBusy = false;
      updateMic();
    }
  }
}
function stopMic() {
  if (calibrationIsActive()) {
    cancelCalibration(t("收音已停止，校准已取消。原参数保留。"), false);
  }
  ++micGeneration;
  clearTimeout(loopTimer);
  loopTimer = 0;
  if (!playing) ++sessionToken;
  if (playing && practicing) stopSong();
  engine.stopMicrophone();
  if (monitorStarted) addTime((performance.now() - monitorStarted) / 1000);
  monitorStarted = 0;
  mic = micBusy = false;
  frame = null;
  samples = [];
  micError = "";
  resetPreviewFrames();
  pitchViewport.reset();
  lastFocusNote = undefined;
  updateMic();
}
function updateMic() {
  $("audio-error").hidden = !micError;
  $("audio-error").textContent = micError;
  $("mic-button").innerHTML =
    i(mic || micBusy ? "square" : "mic") +
    (micBusy ? t("取消连接") : mic ? t("停止监听") : t("开启麦克风"));
  $("mic-status").innerHTML =
    `<span></span>${micBusy ? t("正在申请权限") : mic ? t("正在聆听") : t("麦克风未开启")}`;
  $("mic-status").classList.toggle("connected", mic);
  tunerCard.classList.toggle("is-listening", mic);
  $("input-state").textContent = mic ? t("已连接") : t("未连接");
  updateMicrophoneDescriptions();
  $("chart-empty").hidden = mic || playing;
  refreshIcons();
}
engine.onInterrupted = (error) => {
  stopSong();
  stopMic();
  micError = error.message;
  $("song-feedback").textContent = t(
    "音频已中断，本次未完成的练习不会计入记录。重新开启后可再练一次。",
  );
  updateMic();
  if (settingsDialog.open) renderMicrophonePreview(performance.now(), true);
  toast(error.message);
};
let cachedScore: PracticeScore | undefined;
let cachedSelectionKey = "";
let cachedNotes: ScoreNote[] = [];
let chartReferencePitches: number[] = [];
function selectedNotes(): ScoreNote[] {
  const start = Math.max(
    0,
    Number($<HTMLInputElement>("range-start").value) - 1,
  );
  const end = Math.min(
    score.notes.length,
    Number($<HTMLInputElement>("range-end").value),
  );
  const key = `${start}:${end}:${transpose}`;
  if (cachedScore !== score || cachedSelectionKey !== key) {
    cachedScore = score;
    cachedSelectionKey = key;
    cachedNotes = score.notes.slice(start, end).map((n) => ({
      ...n,
      midi: n.midi === null ? null : n.midi + transpose,
    }));
    chartReferencePitches = cachedNotes.flatMap((n) =>
      n.midi === null ? [] : [n.midi],
    );
  }
  return cachedNotes;
}
function onPitch(next: PitchFrame) {
  frame = next;
  const now = performance.now();
  samples.push({ t: now, midi: next.midi });
  while (samples.length && samples[0].t < now - 11000) samples.shift();
  if (practicing && playing && songStart > 0) {
    const correctedTime = next.time * 1000 - inputLatencyMs;
    const elapsed = correctedTime - songStart;
    let index = practiceOnsets.length - 1;
    while (index >= 0 && practiceOnsets[index] > elapsed) index--;
    const expected = practiceNotes[index];
    if (next.midi === null) {
      if (correctedTime - lastVoiced > 180) lastMidi = null;
      lastScoreTime = correctedTime;
      return;
    }
    if (
      correctedTime - lastVoiced > 180 ||
      lastMidi === null ||
      Math.abs(next.midi - lastMidi) > 0.7
    ) {
      let nearest = -1;
      practiceOnsets.forEach((onset, n) => {
        if (
          practiceNotes[n].midi !== null &&
          (nearest < 0 ||
            Math.abs(onset - elapsed) <
              Math.abs(practiceOnsets[nearest] - elapsed))
        )
          nearest = n;
      });
      if (
        nearest >= 0 &&
        !noteEvents.some((e) => e.index === nearest) &&
        Math.abs(practiceOnsets[nearest] - elapsed) < practiceBeatMs * 0.75
      )
        noteEvents.push({
          index: nearest,
          error: Math.abs(practiceOnsets[nearest] - elapsed),
        });
    }
    const end =
      practiceOnsets.at(-1)! + practiceNotes.at(-1)!.beats * practiceBeatMs;
    if (expected && expected.midi !== null && elapsed < end) {
      const dt = lastScoreTime
        ? Math.max(0, Math.min(correctedTime - lastScoreTime, 100))
        : 16;
      pitchTotal += dt;
      if (Math.abs(next.midi - expected.midi) * 100 <= 25) pitchInTune += dt;
      pitchedMs += dt;
    }
    lastVoiced = correctedTime;
    lastMidi = next.midi;
    lastScoreTime = correctedTime;
  } else {
    lastScoreTime = now;
    if (next.midi === null && now - lastVoiced > 180) lastMidi = null;
  }
}
function renderScores() {
  $("score-select").innerHTML = [...builtinScores, ...customScores]
    .map(
      (s) =>
        `<option value="${escape(s.id)}" ${score.id === s.id ? "selected" : ""}>${escape(s.title)}</option>`,
    )
    .join("");
  renderScore();
}
function renderScore() {
  selectingRange = false;
  rangeAnchor = null;
  $("score-title").textContent = score.title;
  $("score-meta").textContent = t(
    "{0} · {1} 个音符",
    score.timeSignature,
    score.notes.length,
  );
  let source = $("score-source");
  if (!source) {
    source = document.createElement("p");
    source.id = "score-source";
    source.className = "score-source";
    $("score-notes").before(source);
  }
  source.textContent = score.source || "";
  $<HTMLInputElement>("bpm").value = String(
    Math.min(220, Math.max(30, score.bpm)),
  );
  $("bpm-text").textContent = `${$<HTMLInputElement>("bpm").value} BPM`;
  $<HTMLInputElement>("range-start").value = "1";
  $<HTMLInputElement>("range-end").value = String(score.notes.length);
  $<HTMLInputElement>("range-start").max = String(score.notes.length);
  $<HTMLInputElement>("range-end").max = String(score.notes.length);
  renderNoteTokens();
}
function renderNoteTokens() {
  $("score-notes").innerHTML = score.notes
    .map(
      (n, index) =>
        `<button data-score-note="${index}" class="score-note ${n.midi === null ? "rest" : ""}" aria-label="${t("第 {0} 个音：{1}，{2} 拍", index + 1, n.midi === null ? t("休止") : noteLabel(n.midi + transpose), n.beats)}"><small>${index + 1}</small><strong>${n.midi === null ? t("休") : noteLabel(n.midi + transpose)}</strong><span>${t("{0} 拍", n.beats)}</span></button>`,
    )
    .join("");
  updateFragmentUI();
}
function updateFragmentUI() {
  const start = Number($<HTMLInputElement>("range-start").value);
  const end = Number($<HTMLInputElement>("range-end").value);
  const valid =
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    start >= 1 &&
    end >= start &&
    end <= score.notes.length;
  const whole = valid && start === 1 && end === score.notes.length;
  const seconds = valid
    ? (score.notes.slice(start - 1, end).reduce((sum, n) => sum + n.beats, 0) *
        60) /
      Number($<HTMLInputElement>("bpm").value)
    : 0;
  $("fragment-summary").textContent = valid
    ? t(
        "{0} · {1} 音 · {2} 秒",
        whole ? t("整首") : t("第 {0}–{1} 音", start, end),
        end - start + 1,
        Math.round(seconds),
      )
    : t("请填写有效的起止音符");
  $("loop-button").textContent = loop ? t("循环：开") : t("循环：关");
  $("loop-button").classList.toggle("selected", loop);
  $("loop-button").setAttribute("aria-pressed", String(loop));
  $("select-range").textContent = selectingRange
    ? t("取消点选")
    : t("点选起止音符");
  $("select-range").setAttribute("aria-pressed", String(selectingRange));
  $("range-help").textContent = selectingRange
    ? rangeAnchor === null
      ? t("先点第一个音符，再点最后一个音符；也可以反向选择。")
      : t(
          "已选第 {0} 音，请点片段另一端（再点同一个音可单音循环）。",
          rangeAnchor,
        )
    : t(
        "{0}点击音符可试听；点选起止音符后，开启循环即可重复练习。",
        valid && !whole ? t("已选第 {0}–{1} 音。", start, end) : "",
      );
  document.querySelectorAll<HTMLElement>("[data-score-note]").forEach((el) => {
    const index = Number(el.dataset.scoreNote) + 1;
    el.classList.toggle(
      "in-fragment",
      valid && !whole && index >= start && index <= end,
    );
    el.classList.toggle(
      "range-anchor",
      selectingRange && index === rangeAnchor,
    );
    if (selectingRange)
      el.setAttribute("aria-pressed", String(index === rangeAnchor));
    else el.removeAttribute("aria-pressed");
  });
}
function selectRangeNote(index: number) {
  if (rangeAnchor === null) rangeAnchor = index;
  else {
    $<HTMLInputElement>("range-start").value = String(
      Math.min(rangeAnchor, index),
    );
    $<HTMLInputElement>("range-end").value = String(
      Math.max(rangeAnchor, index),
    );
    selectingRange = false;
    rangeAnchor = null;
  }
  updateFragmentUI();
}
function stopComposerPreview() {
  composerGeneration++;
  if (composerPreviewing) engine.stopPlayback();
  composerPreviewing = false;
  $("preview-editor").textContent = t("试听草稿");
}
function readComposer(): PracticeScore {
  return composeScore(
    $<HTMLTextAreaElement>("editor-text").value,
    $<HTMLSelectElement>("editor-format").value as ComposerFormat,
    $<HTMLInputElement>("editor-title").value.trim() || t("我的旋律"),
    Number($<HTMLInputElement>("editor-bpm").value),
    $<HTMLSelectElement>("editor-key").value,
    $<HTMLInputElement>("editor-meter").value.trim(),
  );
}
function updateComposer(): PracticeScore | null {
  const numbered = $<HTMLSelectElement>("editor-format").value === "jianpu";
  $("editor-keypad").hidden = !numbered;
  $("editor-key-field").hidden = !numbered;
  $("editor-help").textContent = numbered
    ? t(
        "粘贴简谱或用下方按钮输入。1' 高八度，1, 低八度，1_ 半拍，1- 两拍，0 休止。文本中的调号、BPM 与拍号优先。",
      )
    : t(
        "用空格分隔，例如 C4:1 D4:0.5 F#4:2 R:1；冒号后为拍数，R 为休止，省略拍数表示 1 拍。四分音符为一拍。",
      );
  try {
    const draft = readComposer();
    $("editor-error").hidden = true;
    const beats = draft.notes.reduce((sum, n) => sum + n.beats, 0);
    $("editor-summary").textContent = t(
      "{0} 个音符 · {1} · {2} BPM · 约 {3} 秒",
      draft.notes.length,
      draft.timeSignature,
      draft.bpm,
      Math.round((beats * 60) / draft.bpm),
    );
    $("editor-preview-notes").textContent =
      draft.notes
        .slice(0, 48)
        .map((n) =>
          t(
            "{0}({1}拍)",
            n.midi === null ? t("休") : noteLabel(n.midi),
            n.beats,
          ),
        )
        .join(" · ") +
      (draft.notes.length > 48
        ? ` ${t("…（显示前 48 音，试听前 64 音）")}`
        : "");
    return draft;
  } catch (error) {
    $("editor-error").textContent =
      error instanceof Error ? error.message : t("请检查曲谱格式。");
    $("editor-error").hidden = false;
    $("editor-summary").textContent = t("修改后会自动更新预览");
    $("editor-preview-notes").textContent = "";
    return null;
  }
}
function storeScore(next: PracticeScore) {
  stopSong();
  score = next;
  customScores = [...customScores.filter((s) => s.id !== next.id), next];
  const saved = persist();
  renderScores();
  setView("songs");
  toast(
    saved
      ? t("已导入「{0}」，请试听并核对音符与节奏。", next.title)
      : t("「{0}」已用于本次练习，但浏览器未能保存，请导出备份。", next.title),
  );
}
function renderEditPage() {
  $("edit-rows").innerHTML = editDraft
    .slice(editPage * 32, (editPage + 1) * 32)
    .map(
      (note, n) =>
        `<label class="edit-row"><span>${editPage * 32 + n + 1}</span><input data-edit-pitch="${editPage * 32 + n}" aria-label="${t("第 {0} 个音的音高", editPage * 32 + n + 1)}" value="${note.midi === null ? t("休止") : escape(noteLabel(note.midi))}"><input data-edit-beats="${editPage * 32 + n}" aria-label="${t("第 {0} 个音的拍数", editPage * 32 + n + 1)}" type="number" min="0.03125" max="64" step="any" value="${note.beats}"></label>`,
    )
    .join("");
  $("edit-page-label").textContent = t(
    "{0} / {1} 页",
    editPage + 1,
    Math.ceil(editDraft.length / 32),
  );
}
function collectEditPage(): boolean {
  for (const input of document.querySelectorAll<HTMLInputElement>(
    "[data-edit-pitch]",
  )) {
    const n = Number(input.dataset.editPitch),
      text = input.value.trim();
    if (["休止", "休", "0", "rest", "r"].includes(text.toLowerCase())) {
      editDraft[n].midi = null;
      continue;
    }
    const m = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(text);
    if (!m) {
      toast(t("第 {0} 个音请输入 C4、F#4、Bb3 或「休止」。", n + 1));
      input.focus();
      return false;
    }
    const midi =
      (Number(m[3]) + 1) * 12 +
      { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1].toUpperCase()]! +
      (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0);
    if (midi < 0 || midi > 127) {
      toast(t("音高超出 MIDI 音符范围。"));
      return false;
    }
    editDraft[n].midi = midi;
  }
  for (const input of document.querySelectorAll<HTMLInputElement>(
    "[data-edit-beats]",
  )) {
    const beats = Number(input.value);
    if (!Number.isFinite(beats) || beats < 0.03125 || beats > 64) {
      toast(t("每个音的拍数需介于 0.03125 与 64。"));
      input.focus();
      return false;
    }
    editDraft[Number(input.dataset.editBeats)].beats = beats;
  }
  return true;
}
function stopSong() {
  stopComposerPreview();
  sessionToken++;
  clearTimeout(loopTimer);
  loopTimer = 0;
  activePractice = null;
  engine.stopPlayback();
  playing = practicing = false;
  activeIndex = -1;
  document
    .querySelectorAll(".score-note.current")
    .forEach((e) => e.classList.remove("current"));
  $("song-feedback").textContent = t("已停止。调整片段或速度，再练一遍。");
  updateSongButtons();
}
function updateSongButtons() {
  document
    .querySelectorAll<HTMLButtonElement>('[data-action="range-all"]')
    .forEach((button) => (button.disabled = playing));
  $("chart-empty").hidden = mic || playing;
  $("practice-button").innerHTML =
    playing && practicing
      ? i("square") + t("停止练习")
      : i("play") + t("开始练习");
  $("listen-button").innerHTML =
    playing && !practicing
      ? i("square") + t("停止示范")
      : i("headphones") + t("听示范");
  [
    "score-select",
    "bpm",
    "range-start",
    "range-end",
    "transpose",
    "metronome",
    "guide",
    "select-range",
    "choose-fragment",
  ].forEach((id) => ($<HTMLInputElement>(id).disabled = playing));
  $("reference-button").setAttribute("aria-disabled", String(playing));
  refreshIcons();
}
async function startSong(practice: boolean, repeat = false) {
  if (playing) {
    stopSong();
    return;
  }
  clearTimeout(loopTimer);
  loopTimer = 0;
  selectingRange = false;
  rangeAnchor = null;
  updateFragmentUI();
  const rangeStart = Number($<HTMLInputElement>("range-start").value);
  const rangeEnd = Number($<HTMLInputElement>("range-end").value);
  if (
    !Number.isInteger(rangeStart) ||
    !Number.isInteger(rangeEnd) ||
    rangeStart < 1 ||
    rangeEnd < rangeStart ||
    rangeEnd > score.notes.length
  ) {
    toast(
      t(
        "片段请输入 1–{0} 之间的完整音符序号，结束不能早于起始。",
        score.notes.length,
      ),
    );
    return;
  }
  const token = ++sessionToken;
  const requestedScore = score;
  const requestedTranspose = transpose;
  if (practice && !mic) {
    await toggleMic();
    if (
      !mic ||
      token !== sessionToken ||
      view !== "songs" ||
      document.hidden ||
      score !== requestedScore ||
      transpose !== requestedTranspose ||
      Number($<HTMLInputElement>("range-start").value) !== rangeStart ||
      Number($<HTMLInputElement>("range-end").value) !== rangeEnd
    )
      return;
  }
  const notes = selectedNotes();
  if (!notes.length) {
    toast(t("结束音符需要大于或等于起始音符。"));
    return;
  }
  playing = true;
  practicing = practice;
  activeIndex = -1;
  songStart = 0;
  pitchTotal = pitchInTune = pitchedMs = 0;
  lastScoreTime = lastVoiced = 0;
  lastMidi = null;
  noteEvents = [];
  const bpm = Number($<HTMLInputElement>("bpm").value);
  activePractice = practice
    ? {
        title: score.title || t("未命名曲谱"),
        scoreId: score.id || "unknown",
        bpm,
        transpose,
        rangeStart,
        rangeEnd,
      }
    : null;
  const guide = $<HTMLInputElement>("guide").checked;
  practiceNotes = notes;
  practiceBeatMs = 60000 / bpm;
  let accumulated = 0;
  practiceOnsets = notes.map((n) => {
    const t = accumulated;
    accumulated += n.beats * practiceBeatMs;
    return t;
  });
  $("practice-result").hidden = true;
  const countIn = practice && (!repeat || policy.value === "each") ? Number(beats.value) : 0;
  $("song-feedback").textContent = practice
    ? countIn ? t("预备 {0} 拍，准备开始…", countIn) : t("开始跟唱。")
    : t("聆听旋律，留意音符的高低与长短。");
  updateSongButtons();
  try {
    await engine.scheduleNotes(notes, bpm, instrument, {
      countIn,
      timeSignature: score.timeSignature,
      metronome: $<HTMLInputElement>("metronome").checked,
      volume: practice && !guide ? 0 : volume(),
      onTimeline: (start) => {
        if (token === sessionToken) songStart = start;
      },
      onNote: (index) => {
        if (token !== sessionToken) return;
        activeIndex = index;
        const first = Number($<HTMLInputElement>("range-start").value) - 1;
        document
          .querySelectorAll("[data-score-note]")
          .forEach((el, n) =>
            el.classList.toggle("current", n === first + index),
          );
        $("song-feedback").textContent = t(
          "{0} · 第 {1} / {2} 个音符",
          practice ? t("跟着节拍唱") : t("正在示范"),
          index + 1,
          notes.length,
        );
      },
      onComplete: () => {
        if (token !== sessionToken) return;
        const grace = practice ? inputLatencyMs : 0;
        window.setTimeout(() => {
          if (token === sessionToken) finishSong(practice, notes);
        }, grace);
      },
    });
  } catch (error) {
    if (token !== sessionToken) return;
    stopSong();
    toast(error instanceof Error ? error.message : t("播放失败，请重试。"));
  }
}
function finishSong(practice: boolean, notes: ScoreNote[]) {
  if (!playing) return;
  playing = practicing = false;
  activeIndex = -1;
  updateSongButtons();
  document
    .querySelectorAll(".score-note.current")
    .forEach((e) => e.classList.remove("current"));
  if (practice) {
    const pitch = pitchTotal ? Math.round((pitchInTune / pitchTotal) * 100) : 0;
    const duration =
      (notes.filter((n) => n.midi !== null).reduce((s, n) => s + n.beats, 0) *
        60000) /
      Number($<HTMLInputElement>("bpm").value);
    const coverage = duration
      ? Math.min(100, Math.round((pitchedMs / duration) * 100))
      : 0;
    const rhythm = noteEvents.length
      ? Math.round(
          noteEvents.reduce((s, e) => s + e.error, 0) / noteEvents.length,
        )
      : null;
    const evaluatedPitch = pitchTotal && coverage > 0 ? pitch : null;
    $("practice-result").hidden = false;
    $("practice-result").innerHTML =
      `<div><span>${t("音准命中率")}</span><strong>${evaluatedPitch !== null ? `${evaluatedPitch}%` : "—"}</strong></div><div><span>${t("有效发声覆盖")}</span><strong>${coverage}%</strong></div><div><span>${t("换音平均偏差")}</span><strong>${rhythm === null ? "—" : `${rhythm}<small> ms</small>`}</strong></div><p>${evaluatedPitch !== null ? t("只统计有效人声；同音连续音符的节奏检测仅作参考。") : t("未检测到足够的有效人声，暂不能评估音准。请检查输入状态并佩戴耳机。")}</p>`;
    $("practice-result").insertAdjacentHTML(
      "beforeend",
      `<button class="text-button result-history" data-action="history">${t("查看练习记录 →")}</button>`,
    );
    if (activePractice) {
      try {
        practiceHistory = addPracticeRecord(
          practiceHistory,
          createPracticeRecord({
            ...activePractice,
            id: crypto.randomUUID(),
            completedAt: new Date().toISOString(),
            durationSeconds:
              (notes.reduce((sum, n) => sum + n.beats, 0) * 60) /
              activePractice.bpm,
            pitchAccuracy: evaluatedPitch,
            coverage,
            rhythmOffsetMs: rhythm,
          }),
        );
        savePracticeHistory();
        if ($<HTMLDialogElement>("history-dialog").open)
          renderPracticeHistory();
      } catch {
        toast(t("本次练习已完成，但无法生成记录；请通过使用指南反馈问题。"));
      }
    }
    activePractice = null;
    stats.sessions++;
    stats.best = Math.max(stats.best, pitch);
    persist();
  }
  $("song-feedback").textContent = practice
    ? t("这一遍完成了。看看反馈，再慢一点练习。")
    : t("示范结束。准备好了，就开始练习。");
  if (loop) {
    const token = sessionToken;
    loopTimer = window.setTimeout(() => {
      loopTimer = 0;
      if (
        token === sessionToken &&
        !playing &&
        loop &&
        view === "songs" &&
        !document.hidden
      )
        void startSong(practice, true);
    }, Number(gap.value));
  }
}
async function playKey(midi: number) {
  if (playing) {
    toast(t("请先停止曲谱播放，再试听标准音。"));
    return;
  }
  target = midi;
  updateTarget();
  try {
    await engine.playNote(midi, 1.5, instrument, volume());
  } catch (e) {
    toast(e instanceof Error ? e.message : t("无法播放声音。"));
  }
}

document.addEventListener("click", async (event) => {
  const el = (event.target as HTMLElement).closest<HTMLElement>(
    "button,[data-view],[data-close]",
  );
  if (!el) return;
  if (el.hasAttribute("data-close")) {
    el.closest("dialog")?.close();
    return;
  }
  if (el.dataset.view) {
    setView(el.dataset.view as View);
    return;
  }
  if (el.dataset.instrument) {
    instrument = el.dataset.instrument as Instrument;
    document.querySelectorAll<HTMLElement>("[data-instrument]").forEach((b) => {
      b.classList.toggle("selected", b === el);
      b.setAttribute("aria-pressed", String(b === el));
    });
    return;
  }
  if (el.dataset.key) {
    void playKey(Number(el.dataset.key));
    return;
  }
  if (el.dataset.scoreNote) {
    if (selectingRange && !playing) {
      selectRangeNote(Number(el.dataset.scoreNote) + 1);
      return;
    }
    const n = score.notes[Number(el.dataset.scoreNote)];
    if (n.midi !== null) void playKey(n.midi + transpose);
    return;
  }
  switch (el.dataset.action) {
    case "expand-chart":
      setChartExpanded(!chartExpanded);
      break;
    case "mic":
      await toggleMic();
      break;
    case "reference":
      await playKey(target);
      break;
    case "shuffle-note": {
      const first = (octave + 1) * 12;
      const choices = Array.from({ length: 24 }, (_, n) => first + n).filter(
        (note) => note !== target,
      );
      await playKey(choices[Math.floor(Math.random() * choices.length)]);
      break;
    }
    case "target-down":
      target = Math.max(24, target - 1);
      updateTarget();
      break;
    case "target-up":
      target = Math.min(95, target + 1);
      updateTarget();
      break;
    case "octave-down":
      octave = Math.max(1, octave - 1);
      renderKeyboard();
      break;
    case "octave-up":
      octave = Math.min(5, octave + 1);
      renderKeyboard();
      break;
    case "import":
      $<HTMLDialogElement>("import-dialog").showModal();
      break;
    case "editor":
      stopSong();
      $<HTMLDialogElement>("import-dialog").close();
      updateComposer();
      $<HTMLDialogElement>("editor-dialog").showModal();
      break;
    case "editor-file":
      $<HTMLInputElement>("editor-file").click();
      break;
    case "editor-current":
      stopComposerPreview();
      $<HTMLInputElement>("editor-title").value = t("{0} · 副本", score.title);
      $<HTMLSelectElement>("editor-format").value = "notes";
      $<HTMLInputElement>("editor-bpm").value =
        $<HTMLInputElement>("bpm").value;
      $<HTMLInputElement>("editor-meter").value = score.timeSignature;
      $<HTMLTextAreaElement>("editor-text").value = scoreToNoteText(score);
      updateComposer();
      break;
    case "editor-note": {
      stopComposerPreview();
      const input = $<HTMLTextAreaElement>("editor-text");
      const token = keypadNote(
        el.dataset.degree!,
        Number($<HTMLSelectElement>("editor-octave").value),
        $<HTMLSelectElement>("editor-duration").value,
      );
      const before = input.value.slice(0, input.selectionStart);
      const after = input.value.slice(input.selectionEnd);
      const insertion = `${before && !/\s$/.test(before) ? " " : ""}${token}${after && !/^\s/.test(after) ? " " : ""}`;
      input.setRangeText(
        insertion,
        input.selectionStart,
        input.selectionEnd,
        "end",
      );
      updateComposer();
      break;
    }
    case "preview-editor": {
      if (composerPreviewing) {
        stopComposerPreview();
        break;
      }
      const draft = updateComposer();
      if (!draft) break;
      const generation = ++composerGeneration;
      composerPreviewing = true;
      $("preview-editor").textContent = t("停止试听");
      try {
        await engine.scheduleNotes(
          draft.notes.slice(0, 64),
          draft.bpm,
          instrument,
          {
            volume: volume(),
            onComplete: () => {
              if (generation === composerGeneration) stopComposerPreview();
            },
          },
        );
      } catch (error) {
        if (generation === composerGeneration) {
          stopComposerPreview();
          toast(
            error instanceof Error ? error.message : t("试听失败，请重试。"),
          );
        }
      }
      break;
    }
    case "choose-fragment":
    case "select-range":
      if (playing) break;
      stopSong();
      if (chartExpanded) setChartExpanded(false);
      selectingRange =
        el.dataset.action === "choose-fragment" || !selectingRange;
      rangeAnchor = null;
      updateFragmentUI();
      $("songs-card").scrollIntoView?.({ block: "start", behavior: "smooth" });
      $("select-range").focus({ preventScroll: true });
      break;
    case "range-all":
      if (playing) break;
      stopSong();
      selectingRange = false;
      rangeAnchor = null;
      $<HTMLInputElement>("range-start").value = "1";
      $<HTMLInputElement>("range-end").value = String(score.notes.length);
      updateFragmentUI();
      break;
    case "return-practice":
      tunerCard.scrollIntoView?.({ block: "start", behavior: "smooth" });
      $("practice-button").focus({ preventScroll: true });
      break;
    case "edit-score":
      stopSong();
      editDraft = score.notes.map((n) => ({ ...n }));
      editPage = 0;
      $<HTMLInputElement>("edit-title").value = score.title;
      renderEditPage();
      $<HTMLDialogElement>("score-edit-dialog").showModal();
      break;
    case "edit-prev":
      if (collectEditPage()) {
        editPage = Math.max(0, editPage - 1);
        renderEditPage();
      }
      break;
    case "edit-next":
      if (collectEditPage()) {
        editPage = Math.min(Math.ceil(editDraft.length / 32) - 1, editPage + 1);
        renderEditPage();
      }
      break;
    case "save-score-edit":
      if (collectEditPage()) {
        storeScore({
          ...score,
          id: `edited-${Date.now()}`,
          title: $<HTMLInputElement>("edit-title").value.trim() || score.title,
          notes: editDraft.map((n) => ({ ...n })),
          source: t("{0} · 已手动校对", score.source || t("曲谱")),
          bpm: Number($<HTMLInputElement>("bpm").value),
        });
        $<HTMLDialogElement>("score-edit-dialog").close();
      }
      break;
    case "settings":
      cancelCalibration();
      previewOwnsMicrophone = false;
      previewSettings = { ...microphoneSettings };
      previewInvalid = false;
      resetPreviewFrames();
      fillMicrophoneSettings(microphoneSettings);
      $<HTMLInputElement>("tuning").value = String(engine.a4);
      $<HTMLInputElement>("latency").value = String(inputLatencyMs);
      settingsDialog.showModal();
      updateMicrophonePreview();
      break;
    case "preview-mic":
      previewOwnsMicrophone = !(mic || micBusy);
      await toggleMic();
      renderMicrophonePreview(performance.now(), true);
      break;
    case "calibrate-mic":
      await startCalibration();
      break;
    case "cancel-calibration":
      cancelCalibration(t("校准已取消，原参数保留。可手动微调或重新校准。"));
      break;
    case "reset-mic-settings":
      markCalibrationManual();
      fillMicrophoneSettings({ ...DEFAULT_MICROPHONE_SETTINGS });
      break;
    case "response-preset":
    case "mic-preset": {
      const presets: Record<string, Partial<MicrophoneSettings>> = {
        soft: { inputGain: 2, noiseThreshold: 0.004, clarityThreshold: 0.87 },
        balanced: {
          inputGain: 1,
          noiseThreshold: 0.008,
          clarityThreshold: 0.87,
        },
        noisy: { inputGain: 1, noiseThreshold: 0.02, clarityThreshold: 0.93 },
      };
      const responses: Record<string, Partial<MicrophoneSettings>> = {
        fast: { updateRateHz: 60, fftSize: 2048, octaveConfirmationMs: 80 },
        balanced: {
          updateRateHz: 30,
          fftSize: 4096,
          octaveConfirmationMs: 180,
        },
        low: { updateRateHz: 30, fftSize: 8192, octaveConfirmationMs: 180 },
      };
      const preset = (
        el.dataset.action === "response-preset" ? responses : presets
      )[el.dataset.preset ?? ""];
      if (preset) {
        markCalibrationManual();
        for (const [key, value] of Object.entries(preset)) {
          $<HTMLInputElement>(
            microphoneFields[key as keyof MicrophoneSettings],
          ).value = String(value);
        }
        updateMicrophoneDescriptions();
      }
      break;
    }
    case "help":
      updateDiagnostics();
      $<HTMLDialogElement>("help-dialog").showModal();
      break;
    case "copy-diagnostics":
      try {
        await navigator.clipboard.writeText(
          $<HTMLTextAreaElement>("support-diagnostics").value,
        );
        toast(t("诊断信息已复制，你可以检查后附在问题反馈中。"));
      } catch {
        $<HTMLTextAreaElement>("support-diagnostics").select();
        toast(t("浏览器未允许自动复制，已选中诊断信息，请手动复制。"));
      }
      break;
    case "history":
      renderPracticeHistory();
      $<HTMLDialogElement>("history-dialog").showModal();
      break;
    case "history-start":
      $<HTMLDialogElement>("history-dialog").close();
      setView("songs");
      $("practice-button").focus();
      break;
    case "retry-history": {
      const record = practiceHistory.find(
        (item) => item.id === el.dataset.recordId,
      );
      const previousScore = [...builtinScores, ...customScores].find(
        (item) => item.id === record?.scoreId,
      );
      if (
        !record ||
        !previousScore ||
        previousScore.notes.length < record.rangeEnd
      ) {
        toast(t("请先导入这条记录对应的原曲谱，再重新选择片段。"));
        break;
      }
      stopSong();
      score = previousScore;
      transpose = record.transpose;
      $<HTMLSelectElement>("transpose").value = String(transpose);
      renderScores();
      $<HTMLInputElement>("bpm").value = String(record.bpm);
      $("bpm-text").textContent = `${record.bpm} BPM`;
      $<HTMLInputElement>("range-start").value = String(record.rangeStart);
      $<HTMLInputElement>("range-end").value = String(record.rangeEnd);
      updateFragmentUI();
      $<HTMLDialogElement>("history-dialog").close();
      setView("songs");
      $("practice-result").hidden = true;
      $("song-feedback").textContent = t(
        "已载入上次的速度、移调与片段。准备好后点击开始练习。",
      );
      $("practice-button").focus();
      break;
    }
    case "export-history":
      downloadJson(
        exportPracticeHistory(practiceHistory),
        `auralis-practice-${localDate()}.json`,
      );
      $("history-message").textContent = t(
        "已发起下载：备份包含记录，不包含曲谱与收音设置。",
      );
      break;
    case "import-history":
      $<HTMLInputElement>("history-file").click();
      break;
    case "save-editor": {
      const draft = updateComposer();
      if (draft) {
        storeScore(draft);
        $<HTMLDialogElement>("editor-dialog").close();
      }
      break;
    }
    case "save-ocr":
      try {
        storeScore(
          parseJianpu(
            $<HTMLTextAreaElement>("ocr-text").value,
            pendingImportTitle,
          ),
        );
        $<HTMLDialogElement>("import-dialog").close();
      } catch (e) {
        toast((e as Error).message);
      }
      break;
    case "save-settings": {
      if (calibrationIsActive()) break;
      const a4 = Number($<HTMLInputElement>("tuning").value),
        latency = Number($<HTMLInputElement>("latency").value);
      if (
        a4 < 430 ||
        a4 > 450 ||
        !Number.isFinite(a4) ||
        latency < 0 ||
        latency > 500 ||
        !Number.isFinite(latency) ||
        !$<HTMLInputElement>("latency").value.trim()
      ) {
        setText(
          "settings-error",
          t("A4 请输入 430–450 Hz，延迟请输入 0–500 毫秒。"),
        );
        $("settings-error").hidden = false;
        break;
      }
      const nextMicrophone = readMicrophoneSettings();
      if (!nextMicrophone) break;
      const interruptedPractice = playing && practicing;
      if (interruptedPractice) stopSong();
      microphoneSettings = engine.configureMicrophone(nextMicrophone);
      engine.a4 = a4;
      inputLatencyMs = latency;
      $("a4-display").textContent = String(a4);
      updateTarget();
      let saved = true;
      try {
        localStorage.setItem(
          "shengzhun-settings",
          JSON.stringify({ a4, latency, microphone: microphoneSettings }),
        );
      } catch {
        saved = false;
      }
      $<HTMLDialogElement>("settings-dialog").close();
      toast(
        (saved
          ? mic
            ? t("练习设置已保存，收音参数已用于当前监听。")
            : t("练习设置已保存。")
          : t("设置已用于本次练习，但浏览器未能保存，关闭后可能丢失。")) +
          (interruptedPractice ? t("评分参数已改变，请重新开始练习。") : ""),
      );
      break;
    }
    case "listen":
      await startSong(false);
      break;
    case "practice":
      await startSong(true);
      break;
    case "loop":
      loop = !loop;
      if (!loop) {
        clearTimeout(loopTimer);
        loopTimer = 0;
      }
      updateFragmentUI();
      break;
    case "export": {
      const blob = new Blob(
        [
          JSON.stringify(
            { ...score, bpm: Number($<HTMLInputElement>("bpm").value) },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${score.title}.json`;
      a.click();
      URL.revokeObjectURL(url);
      break;
    }
  }
});
let pendingImportTitle = t("导入的曲谱");
$("history-file").addEventListener("change", async () => {
  const input = $<HTMLInputElement>("history-file");
  const file = input.files?.[0];
  if (!file) return;
  try {
    if (file.size > 512 * 1024)
      throw new Error(
        t("记录备份应小于 512 KB，请选择 Auralis 导出的记录文件。"),
      );
    const imported = importPracticeHistory(await file.text());
    // Existing IDs win: importing the same backup cannot duplicate or rewrite history.
    const existingIds = new Set(practiceHistory.map((record) => record.id));
    const additions = imported.filter((record) => !existingIds.has(record.id));
    for (const record of additions)
      practiceHistory = addPracticeRecord(practiceHistory, record);
    savePracticeHistory();
    renderPracticeHistory();
    $("history-message").textContent = t(
      "已合并 {0} 条新记录，保留最近 100 次。{1}",
      additions.length,
      historySaved ? "" : t("请导出备份，当前浏览器未能保存。"),
    );
  } catch (error) {
    $("history-message").textContent =
      error instanceof Error ? error.message : t("无法导入练习记录。");
  } finally {
    input.value = "";
  }
});
$("import-kind").addEventListener("change", () => {
  $("omr-field").hidden = $<HTMLSelectElement>("import-kind").value !== "staff";
});
$("score-file").addEventListener("change", async () => {
  const input = $<HTMLInputElement>("score-file");
  const file = input.files?.[0];
  if (!file) return;
  const kind = $<HTMLSelectElement>("import-kind").value;
  const endpoint = $<HTMLInputElement>("omr-endpoint").value.trim();
  if (kind === "staff" && !endpoint) {
    toast(t("请填写已运行的五线谱识别服务地址。"));
    input.value = "";
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    toast(t("曲谱文件不能超过 20 MB。"));
    input.value = "";
    return;
  }
  input.disabled = true;
  $("ocr-review").hidden = true;
  $("import-progress").textContent = t("正在读取曲谱…");
  pendingImportTitle = file.name.replace(/\.[^.]+$/, "");
  try {
    const next = await importScore(
      file,
      (msg) => ($("import-progress").textContent = msg),
      kind === "staff" ? endpoint : undefined,
    );
    const ocrText = (next as PracticeScore & { ocrText?: string }).ocrText;
    if (ocrText) {
      $<HTMLTextAreaElement>("ocr-text").value = ocrText;
      $("ocr-review").hidden = false;
      $("import-progress").textContent = t("已生成识别草稿，请对照原谱校对。");
    } else {
      storeScore(next);
      $<HTMLDialogElement>("import-dialog").close();
      $("import-progress").textContent = "";
    }
  } catch (e) {
    $("import-progress").textContent =
      e instanceof Error
        ? e.message
        : t("识别失败，请尝试 MusicXML 或手动编谱。");
  } finally {
    input.value = "";
    input.disabled = false;
  }
});
$("score-select").addEventListener("change", () => {
  stopSong();
  score =
    [...builtinScores, ...customScores].find(
      (s) => s.id === $<HTMLSelectElement>("score-select").value,
    ) || builtinScores[0];
  renderScore();
});
$("bpm").addEventListener("input", () => {
  stopSong();
  $("bpm-text").textContent = `${$<HTMLInputElement>("bpm").value} BPM`;
  updateFragmentUI();
});
$("transpose").addEventListener("change", () => {
  stopSong();
  transpose = Number($<HTMLSelectElement>("transpose").value);
  renderNoteTokens();
});
for (const id of ["range-start", "range-end"]) {
  $(id).addEventListener("input", () => {
    stopSong();
    selectingRange = false;
    rangeAnchor = null;
    updateFragmentUI();
  });
}
$("editor-dialog").addEventListener("close", stopComposerPreview);
$("editor-dialog").addEventListener("cancel", stopComposerPreview);
for (const id of [
  "editor-text",
  "editor-title",
  "editor-format",
  "editor-bpm",
  "editor-key",
  "editor-meter",
]) {
  $(id).addEventListener("input", () => {
    stopComposerPreview();
    updateComposer();
  });
}
$("editor-file").addEventListener("change", async () => {
  const input = $<HTMLInputElement>("editor-file");
  const file = input.files?.[0];
  if (!file) return;
  stopComposerPreview();
  const generation = composerGeneration;
  try {
    if (file.size > 200_000)
      throw new Error(t("TXT 文件请小于 200 KB，可分段导入。"));
    const text = await file.text();
    if (
      generation !== composerGeneration ||
      !$<HTMLDialogElement>("editor-dialog").open
    )
      return;
    $<HTMLTextAreaElement>("editor-text").value = text.replace(/^\uFEFF/, "");
    $<HTMLInputElement>("editor-title").value = file.name
      .replace(/\.txt$/i, "")
      .slice(0, 100);
    updateComposer();
  } catch (error) {
    if (generation === composerGeneration) {
      $("editor-error").textContent =
        error instanceof Error
          ? error.message
          : t("读取失败，请使用 UTF-8 编码的 TXT 文件。");
      $("editor-error").hidden = false;
    }
  } finally {
    input.value = "";
  }
});
$("volume").addEventListener("input", () => {
  $("volume-text").textContent = $<HTMLInputElement>("volume").value + "%";
});
for (const id of Object.values(microphoneFields)) {
  const onInput = () => {
    markCalibrationManual();
    updateMicrophoneDescriptions();
  };
  $(id).addEventListener("input", onInput);
  $(id).addEventListener("change", onInput);
}
$("mic-range-preset").addEventListener("change", () => {
  const range =
    frequencyPresets[$<HTMLSelectElement>("mic-range-preset").value];
  if (!range) return;
  markCalibrationManual();
  $<HTMLInputElement>("mic-min-frequency").value = String(range[0]);
  $<HTMLInputElement>("mic-max-frequency").value = String(range[1]);
  updateMicrophoneDescriptions();
});
document.addEventListener("keydown", (event) => {
  if (
    view !== "match" ||
    event.repeat ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    document.querySelector("dialog[open]") ||
    (event.target as HTMLElement).matches("input,textarea,select,button")
  )
    return;
  const n = "asdfghjk".indexOf(event.key.toLowerCase());
  if (n >= 0) {
    event.preventDefault();
    void playKey((octave + 1) * 12 + [0, 2, 4, 5, 7, 9, 11, 12][n]);
  }
});
document.querySelectorAll("dialog").forEach((d) =>
  d.addEventListener("click", (e) => {
    if (e.target === d) {
      const r = d.getBoundingClientRect();
      if (
        (e as MouseEvent).clientX < r.left ||
        (e as MouseEvent).clientX > r.right ||
        (e as MouseEvent).clientY < r.top ||
        (e as MouseEvent).clientY > r.bottom
      )
        d.close();
    }
  }),
);
window.addEventListener("hashchange", () => {
  const hash = location.hash.slice(1);
  if (["tuner", "match", "songs"].includes(hash)) setView(hash as View);
});
window.addEventListener("pagehide", (event) => {
  stopSong();
  stopMic();
  if (!event.persisted) void engine.close();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopSong();
    if (mic || micBusy) stopMic();
  }
});
try {
  const settings = JSON.parse(
    localStorage.getItem("shengzhun-settings") || "null",
  );
  if (
    settings &&
    Number.isFinite(settings.a4) &&
    settings.a4 >= 430 &&
    settings.a4 <= 450
  ) {
    engine.a4 = settings.a4;
    $<HTMLInputElement>("tuning").value = String(settings.a4);
    $("a4-display").textContent = String(settings.a4);
    inputLatencyMs = Number.isFinite(settings.latency)
      ? Math.max(0, Math.min(500, settings.latency))
      : 100;
    $<HTMLInputElement>("latency").value = String(inputLatencyMs);
  }
  microphoneSettings = normalizeMicrophoneSettings(settings?.microphone);
} catch {}
engine.configureMicrophone(microphoneSettings);
fillMicrophoneSettings(microphoneSettings);

const canvas = $<HTMLCanvasElement>("pitch-canvas");
const ctx = canvas.getContext("2d")!;
const editButton = document.createElement("button");
editButton.className = "text-button";
editButton.dataset.action = "edit-score";
editButton.textContent = t("校对音符");
$("songs-card").querySelector(".card-header")!.append(editButton);
const editDialog = document.createElement("dialog");
editDialog.id = "score-edit-dialog";
editDialog.setAttribute("aria-labelledby", "score-edit-dialog-title");
editDialog.innerHTML = `<div class="dialog-head"><h2 id="score-edit-dialog-title">${t("逐音校对曲谱")}</h2><button class="icon-button" data-close aria-label="${t("关闭")}">${i("x")}</button></div><label class="field">${t("曲谱名称")}<input id="edit-title" maxlength="120"></label><p>${t("对照原谱修改音高和拍数。四分音符为 1 拍，八分音符为 0.5 拍；休止输入「休止」。")}</p><div class="edit-row edit-row-heading"><span>${t("序号")}</span><span>${t("音高（如 C4、F#4）")}</span><span>${t("拍数")}</span></div><div id="edit-rows"></div><div class="edit-pagination"><button class="button secondary" data-action="edit-prev">${t("上一页")}</button><span id="edit-page-label"></span><button class="button secondary" data-action="edit-next">${t("下一页")}</button></div><button class="button primary" data-action="save-score-edit">${t("{0}保存校对后的曲谱", i("check"))}</button>`;
document.body.append(editDialog);
let lastUI = 0;
let lastFocusNote: number | undefined;
function draw(now: number) {
  if (settingsDialog.open) {
    advanceCalibration(now);
    renderMicrophonePreview(now);
    requestAnimationFrame(draw);
    return;
  }
  const rect = canvas.getBoundingClientRect(),
    dpr = window.devicePixelRatio || 1;
  if (
    canvas.width !== Math.round(rect.width * dpr) ||
    canvas.height !== Math.round(rect.height * dpr)
  ) {
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
  }
  const w = rect.width,
    h = rect.height;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  let center = target;
  if (view === "tuner" && mic && frame?.midi != null)
    center = Math.round(frame.midi);
  if (view === "songs") {
    selectedNotes();
    if (playing && activeIndex >= 0)
      center = practiceNotes[activeIndex]?.midi ?? target;
  }
  if (chartMode.value === "focus" && view !== "match") {
    // Keep the trace steady through silence and rests.
    const pitch = view === "tuner" ? frame?.midi : practiceNotes[activeIndex]?.midi;
    if (pitch != null) lastFocusNote = Math.round(pitch);
    center = lastFocusNote ?? center;
  }
  const desiredRange = selectPitchRange(samples, {
    now,
    target: view === "match" ? target : undefined,
    referencePitches: view === "songs" ? chartReferencePitches : undefined,
  });
  const autoRange = pitchViewport.update(desiredRange, now);
  const radius = spans[zoomIndex];
  const focus = chartMode.value === "focus";
  const { low, high } = focus ? { low: center - radius, high: center + radius }
    : chartMode.value === "fixed" ? { low: +lower.value, high: +upper.value } : autoRange;
  const top = 20,
    bottom = h - 34,
    left = 53,
    right = w - 24;
  const plotHeight = Math.max(1, bottom - top);
  const y = (m: number) => bottom - ((m - low) / (high - low)) * plotHeight;
  const labelStep = chooseNoteLabelStep({ low, high }, plotHeight);
  ctx.font = "11px 'Space Grotesk', system-ui";
  ctx.lineWidth = 1;
  if (focus && radius <= 2) {
    for (const offset of [-radius, -radius / 2, radius / 2, radius]) {
      const yy = y(center + offset);
      ctx.fillStyle = "#9cacc4";
      ctx.fillText(`${offset > 0 ? "+" : ""}${offset * 100}¢`, 5, yy + 4);
      ctx.fillStyle = "rgba(159,184,209,.14)";
      ctx.fillRect(left, yy, right - left, 1);
    }
  }
  for (let m = Math.ceil(low); m <= high; m++) {
    if (focus && radius <= 2 && m !== center) continue;
    const yy = y(m);
    ctx.strokeStyle =
      m % 12 === 0 ? "rgba(159,184,209,.16)" : "rgba(159,184,209,.065)";
    ctx.beginPath();
    ctx.moveTo(left, yy);
    ctx.lineTo(right, yy);
    ctx.stroke();
    if (((m % labelStep) + labelStep) % labelStep === 0) {
      ctx.fillStyle = m % 12 === 0 ? "#bac8de" : "#7c8ca7";
      ctx.fillText(noteLabel(m), 10, yy + 4);
    }
  }
  for (let second = 0; second <= 10; second += 2) {
    const x = left + (second / 10) * (right - left);
    ctx.strokeStyle = "rgba(159,184,209,.075)";
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.stroke();
    ctx.fillStyle = "#8290a9";
    ctx.fillText(
      second === 10 ? t("现在") : `−${10 - second}s`,
      x - (second === 10 ? 18 : 7),
      h - 11,
    );
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, Math.max(0, right - left), plotHeight);
  ctx.clip();
  if (center >= low && center <= high) {
    ctx.fillStyle = "rgba(167,146,255,.065)";
    ctx.fillRect(
      left,
      y(center + 0.25),
      right - left,
      y(center - 0.25) - y(center + 0.25),
    );
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = "rgba(178,161,255,.58)";
    ctx.beginPath();
    ctx.moveTo(left, y(center));
    ctx.lineTo(right, y(center));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (playing && view === "songs" && songStart > 0) {
    const elapsed = now - songStart;
    let a = 0,
      b = practiceOnsets.length;
    while (a < b) {
      const middle = (a + b) >>> 1;
      if (practiceOnsets[middle] < elapsed - 10000) a = middle + 1;
      else b = middle;
    }
    for (
      let index = Math.max(0, a - 1);
      index < practiceNotes.length;
      index++
    ) {
      const n = practiceNotes[index];
      const start = songStart + practiceOnsets[index];
      if (start > now) break;
      const end = start + n.beats * practiceBeatMs;
      const x1 = left + ((start - now + 10000) / 10000) * (right - left),
        x2 = left + ((end - now + 10000) / 10000) * (right - left);
      if (n.midi !== null && x2 >= left && x1 <= right) {
        ctx.fillStyle = "rgba(167,146,255,.28)";
        ctx.fillRect(
          Math.max(left, x1),
          y(n.midi) - 5,
          Math.max(0, Math.min(right, x2) - Math.max(left, x1) - 2),
          10,
        );
      }
    }
  }
  ctx.strokeStyle = "#6fe6e9";
  ctx.lineWidth = 2.8;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  let pen = false;
  for (const s of samples) {
    const x = left + ((s.t - now + 10000) / 10000) * (right - left);
    if (s.midi === null || !Number.isFinite(s.midi) || x < left || x > right) {
      pen = false;
      continue;
    }
    if (!pen) ctx.moveTo(x, y(s.midi));
    else ctx.lineTo(x, y(s.midi));
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
  if (now - lastUI >= 1000 / microphoneSettings.updateRateHz) {
    lastUI = now;
    setText(
      "chart-range",
      focus ? `${noteLabel(center)} ±${radius * 100}¢` :
        chartMode.value === "fixed" ? `${noteLabel(low)} – ${noteLabel(high)}` :
        t("自适应音域 {0} – {1}", noteLabel(low), noteLabel(high)),
    );
    setText(
      "chart-reference-label",
      view === "tuner" ? t("最近标准音") : t("目标音"),
    );
    const valid = mic && frame?.midi !== null && frame?.frequency;
    const note = valid ? noteLabel(frame!.midi!) : "—";
    setText("live-note", note);
    setText(
      "live-hz",
      valid
        ? `${frame!.frequency!.toFixed(1)} Hz`
        : mic
          ? t("轻声唱一个音")
          : t("等待你的声音"),
    );
    const cents = valid
      ? view === "tuner"
        ? frame!.cents!
        : (frame!.midi! - center) * 100
      : null;
    setMarkup(
      "live-cents",
      cents === null
        ? `— <small>${t("音分")}</small>`
        : `${cents > 0 ? "+" : ""}${Math.round(cents)} <small>${t("音分")}</small>`,
    );
    if (view === "tuner") {
      const pointer = $("cent-pointer");
      pointer.hidden = cents === null;
      if (cents !== null) {
        pointer.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
        pointer.classList.toggle("accurate", Math.abs(cents) <= 25);
      }
    }
    const tune = $("tuning-status");
    setText(
      "tuning-status",
      cents === null
        ? mic
          ? t("正在聆听你的声音")
          : t("准备好，就唱出一个音")
        : Math.abs(cents) <= 25
          ? t("音很准，保持住")
          : cents < 0
            ? t("稍低一点，试着向上")
            : t("稍高一点，试着向下"),
    );
    tune.classList.toggle("in-tune", cents !== null && Math.abs(cents) <= 25);
    const level = mic && frame ? Math.min(1, frame.rms * 9) : 0;
    $("input-meter")
      .querySelectorAll("span")
      .forEach((s, n) => s.classList.toggle("lit", n < level * 32));
    setText(
      "input-tip",
      !mic
        ? t("开启麦克风后，观察声音的输入强度。")
        : level < 0.025
          ? t("声音较轻，靠近麦克风，自然发声。")
          : level > 0.9
            ? t("声音较响，稍微离麦克风远一点。")
            : t("输入正常，保持自然、稳定地发声。"),
    );
    if (mic && monitorStarted)
      setMarkup(
        "today-time",
        `${Math.floor(((stats.date === localDate() ? stats.seconds : 0) + (now - monitorStarted) / 1000) / 60)} <small>${t("分钟")}</small>`,
      );
  }
  requestAnimationFrame(draw);
}
renderKeyboard();
renderScores();
updateStats();
refreshIcons();
setView(
  ["match", "songs"].includes(location.hash.slice(1))
    ? (location.hash.slice(1) as View)
    : "tuner",
);
requestAnimationFrame(draw);
