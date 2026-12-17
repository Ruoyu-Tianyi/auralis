<p align="center">
  <a href="https://auralis.tianyizhou.cn/?lang=en">
    <img src="public/icon.svg" width="88" height="88" alt="Auralis logo">
  </a>
</p>

<h1 align="center">Auralis</h1>

<p align="center">
  <strong>Hear a note. Sing a phrase. See your pitch.</strong><br>
  A source-available vocal pitch and rhythm practice studio for your browser.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-6fe6e9?style=flat-square" alt="PolyForm Noncommercial License"></a>
  <a href="https://github.com/Ruoyu-Tianyi/singing-key-practice/actions/workflows/pages.yml"><img src="https://github.com/Ruoyu-Tianyi/singing-key-practice/actions/workflows/pages.yml/badge.svg?branch=main" alt="Tests, build, and Pages deployment status"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-a79aff?style=flat-square" alt="Contributions welcome"></a>
</p>

<p align="center">
  <a href="https://auralis.tianyizhou.cn/?lang=en"><strong>Start practicing ↗</strong></a> ·
  <a href="docs/USER_GUIDE.en.md">User guide</a> ·
  <a href="CHANGELOG.md">Changelog</a> ·
  <a href="https://github.com/Ruoyu-Tianyi/singing-key-practice/issues/new/choose">Feedback</a>
</p>

<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

---

You can hear that a note is a little off, but is it sharp or flat? Auralis turns microphone input into a live pitch trace, helping you work from a single reference note toward a phrase from a song.

**Open the page and start practicing. No account required.** The layout adapts to phones, tablets, and computers. Microphone audio is analyzed on your device; it is neither recorded nor uploaded.

<p align="center">
  <a href="https://auralis.tianyizhou.cn/?lang=en">
    <img src="docs/preview-readme.jpg" width="960" alt="Auralis score practice: pitch chart, phrase selection, tempo, and repeat controls">
  </a>
</p>

<p align="center"><sub>A phrase demonstration, with target notes shown in purple; the microphone is off in this screenshot. Chinese is the default. Select English in the top bar to save your preference in this browser.</sub></p>

<p align="center">
  <a href="#features">Features</a> · <a href="#start">Start practicing</a> · <a href="#scores">Import & compose</a> · <a href="#develop">Run locally</a> · <a href="#faq">FAQ</a> · <a href="#contribute">Contribute</a>
</p>

<a id="features"></a>

## Tools for everyday vocal practice

| What you want to do | How Auralis helps |
| --- | --- |
| **See whether you are sharp or flat** | Read your note, frequency, and cents deviation in real time. The chart shows the last 10 seconds, adapts to the full pitch range, and can be expanded. |
| **Listen first, then match the note** | Tap a piano key or choose a target note, listen to a synthesized piano- or accordion-style tone, and sing it back. Reference tuning defaults to A4 = 440 Hz and is adjustable. |
| **Work on a difficult phrase** | Select its first and last notes, slow it down, transpose it, listen to a demonstration, and repeat. Single-note phrases, a metronome, and a four-beat count-in are supported. |
| **Practice your own melody** | Import a digital score, paste numbered notation or note names, or load a TXT file. Tap to enter notes, check the preview, and audition a draft before saving it. |
| **Adjust input to your voice** | Set sensitivity and the volume gate. Try fast, balanced, or steady low-note response presets while watching the live preview, or calibrate with room noise followed by a sung note. |
| **Revisit completed practice** | Review pitch accuracy, voiced coverage, and note-change timing. Keep the latest 100 completed sessions, see a seven-day overview, and reload a previous phrase. |

<details>
<summary><strong>Explore the composer, mobile layout, and microphone panel</strong></summary>

**Write a melody and hear it before saving**

![Manual composer with key, meter, note buttons, and draft playback](docs/preview-composer.png)

<p align="center">
  <img src="docs/preview-mobile.jpg" width="270" alt="Mobile practice layout">
  <img src="docs/preview-settings.jpg" width="270" alt="Microphone settings and live preview">
  <img src="docs/preview-history.png" width="270" alt="Practice history panel before any sessions have been saved">
</p>

</details>

<a id="start"></a>

## Start with a comfortable note

1. **Listen.** Open the [practice studio](https://auralis.tianyizhou.cn/?lang=en#match), choose a target note, and play it once.
2. **Sing it back.** Enable the microphone, sing “ah” or “oo” at a natural volume, and watch how your trace compares with the target.
3. **Practice a phrase.** Open **Melody practice**, choose a built-in tune or import a melody, select a phrase, enable repeat, and slow it down.

Headphones help keep speaker playback out of the microphone. If quiet notes disappear, open **Mic settings** and try the quiet-voice preset or automatic calibration. If input is present but the display feels slow, try **Fast**. Save the settings when you are happy with the preview.

[Microphone settings and calibration](docs/USER_GUIDE.en.md#microphone-settings) · [Understanding practice feedback](docs/USER_GUIDE.en.md#results-and-history)

<a id="scores"></a>

## Bring your own melody

| Source | What to expect |
| --- | --- |
| **Numbered notation / note names / TXT** | Paste text or tap note buttons, check the preview, listen, and save. You can also load a copy of the current score to edit. |
| **MusicXML / MXL / MIDI** | Import a digital score and extract one melodic voice or track. Listen and check pitches and durations before practicing. |
| **Auralis JSON** | Import a score exported by this app. Useful for backups and manual transfers between devices. |
| **Numbered-notation images / PDFs** | Browser OCR produces a text draft for review. Octave marks and durations may be misread; check the draft before importing. |
| **Staff-notation images / PDFs** | Requires a separately running [Audiveris recognition service](server/README.md). The hosted studio does not provide this service. |

In **Compose**, choose **Numbered** and paste this example:

```text
1=C 4/4
BPM: 80
1 2_ 3_ 5- | 6 5 3 2 | 1---
```

`0` is a rest, `1'` moves up an octave, `1,` moves down an octave, `1_` lasts half a beat, and `1-` lasts two beats. To specify pitches and durations directly, switch to **Notes and beats**:

```text
C4:1 D4:0.5 E4:0.5 G4:2 R:1
```

All durations use a quarter note as one beat. TXT files in the manual composer are limited to 200 KB; draft playback covers the first 64 notes. Save the score to hear the full demonstration. Digital scores are reduced to a single melody, repeats are not expanded, and one tempo is used throughout. See the [score import guide](docs/USER_GUIDE.en.md#importing-scores) for complete format details and limits.

<a id="develop"></a>

## Run locally

Use **Node.js 22.x** and **pnpm 11.25.0**, as specified in [package.json](package.json). Pitch monitoring, note matching, composition, and numbered-notation OCR run in the browser. The Python service is only needed for optional staff-notation recognition.

```sh
git clone https://github.com/Ruoyu-Tianyi/singing-key-practice.git
cd singing-key-practice
pnpm install --frozen-lockfile
pnpm dev
```

Open the address printed by the development server, usually `http://localhost:5173`.

| Command | Purpose |
| --- | --- |
| `pnpm test` | Run frontend automated tests |
| `pnpm build` | Type-check, collect dependency licenses, and build production files into `dist/` |
| `pnpm preview` | Preview the production build locally |
| `python -m unittest discover -s server -p "test_*.py"` | Run tests for the optional score-recognition service |

**Host your own instance:** Import this repository into Vercel using the included `vercel.json`, or use the repository's GitHub Actions workflow to deploy to Pages. Microphone access on phones and tablets requires HTTPS. See the [Vercel deployment guide](docs/VERCEL.md).

<details>
<summary><strong>Technology and code entry points</strong></summary>

- **Interface and audio:** TypeScript, Vite, Web Audio API, and Canvas.
- **Pitch and scores:** [Pitchy](https://github.com/ianprime0509/pitchy), [@tonejs/midi](https://github.com/Tonejs/Midi), and JSZip.
- **Images and PDFs:** Tesseract.js and PDF.js, with an optional independent Audiveris service for staff notation.
- **Tests:** Vitest, jsdom, and Python tests for the optional service. See the [verification record](docs/VERIFICATION.md) for actual device coverage.

| Entry point | Responsibility |
| --- | --- |
| [`src/audio.ts`](src/audio.ts) | Microphone analysis, reference-tone synthesis, and melody scheduling |
| [`src/pitch-chart.ts`](src/pitch-chart.ts) | Pitch-chart range and adaptive viewport |
| [`src/score.ts`](src/score.ts) · [`src/score-composer.ts`](src/score-composer.ts) | Score import and manual composition |
| [`src/microphone-calibration.ts`](src/microphone-calibration.ts) | Room-noise and voice calibration |
| [`src/practice-history.ts`](src/practice-history.ts) | Practice records and backups |
| [`server/`](server/) | Optional staff-notation recognition adapter |

</details>

<a id="faq"></a>

## Before you practice

<details>
<summary><strong>Where do my audio and practice data go?</strong></summary>

Audio is analyzed on your device in real time. It is neither recorded nor uploaded. Scores, settings, and records are stored in the current browser under the current domain, without accounts or cloud sync. Export scores and practice records separately before switching devices or clearing site data.

The first numbered-notation OCR session downloads the recognition engine and language resources. A score is sent to a service address only when you explicitly use the optional staff-notation recognition service.

</details>

<details>
<summary><strong>Does it work on mobile? Can I practice offline?</strong></summary>

The layout adapts to phones, tablets, and computers. Visit over HTTPS, allow microphone access, and keep the page in the foreground; backgrounding the page stops capture and playback. Reopening the app offline is not currently guaranteed. Device and Bluetooth audio response still need to be checked and adjusted through actual practice.

Alternative addresses: [Original Vercel URL](https://singing-key-practice.vercel.app/) · [GitHub Pages](https://ruoyu-tianyi.github.io/singing-key-practice/). Each domain has separate local data; records do not migrate automatically.

</details>

<details>
<summary><strong>Can it assess my overall singing ability?</strong></summary>

Auralis is designed for one singer following one melody. It does not separate voices from accompaniment or other singers. Synthesized tones provide listening references, and practice feedback has not been calibrated against professional assessment standards. Read pitch accuracy alongside voiced coverage; rhythm estimates for consecutive notes of the same pitch are only a rough guide.

</details>

<details>
<summary><strong>Why is the trace missing, slow, or jumping up an octave?</strong></summary>

Check microphone permission and input volume first, then adjust gain, the volume gate, and the detection range. Try fast response if the display lags; return to balanced or steady low-note response if low notes become unstable. Octave confirmation helps suppress brief C3-to-C4 misidentifications. Disabling it responds sooner but can allow more jumps.

See the [troubleshooting guide](docs/USER_GUIDE.en.md#troubleshooting) for detailed steps. The in-app help panel lets you inspect and copy diagnostics when reporting a problem; they are never sent automatically.

</details>

<a id="contribute"></a>

## Help make practice better

Reproducible bug reports, interaction improvements, and tests are welcome. Some useful places to start:

- **Real-device feedback:** Permissions, capture, and interruption recovery on iPhone, iPad, Android, Bluetooth devices, and built-in microphones.
- **Score compatibility:** Share a minimal sample you have permission to publish, and point out the pitch, rest, or duration that differs from the expected result.
- **Interface and documentation:** Improve small-screen controls, keyboard accessibility, explanations, and translations.

[Contribution guide](CONTRIBUTING.md) · [Report a bug or suggest a feature](https://github.com/Ruoyu-Tianyi/singing-key-practice/issues/new/choose) · [Roadmap](docs/ROADMAP.md)

Future roadmap items are plans, not released features. See the [changelog](CHANGELOG.md) for delivered work and the [verification record](docs/VERIFICATION.md) for test coverage. If Auralis helps your practice, consider starring the repository or sharing it with someone you sing with.

## License and acknowledgments

Original code is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE): free for personal, research and other noncommercial use; commercial use requires prior written permission from the author. Thanks to Pitchy, Tone.js MIDI, Tesseract.js, PDF.js, JSZip, Lucide, and their contributors. The Space Grotesk font uses the OFL. See [third-party notices](THIRD_PARTY_NOTICES.md) for full attribution and [open-source research](docs/OPEN_SOURCE_RESEARCH.md) for related projects.

Audiveris uses its own AGPL-3.0 license, runs independently, and is not included in the frontend distribution.

<p align="center"><sub>Make a little space for your voice.</sub></p>
