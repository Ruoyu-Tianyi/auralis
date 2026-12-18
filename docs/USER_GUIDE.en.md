# Auralis user guide

[Open Auralis in English](https://auralis.tianyizhou.cn/?lang=en) · [简体中文](USER_GUIDE.md)

Auralis opens in Chinese by default. Select **English** in the top bar to remember English in this browser. Select **中文** to switch back. The direct link above opens in English even if you prefer Chinese. Switching reloads the current practice mode, so finish your attempt first.

## Your first practice

1. Open [Pitch monitor](https://auralis.tianyizhou.cn/?lang=en#tuner), put on headphones and select **Start mic**. Allow microphone access. Hold a comfortable “ah”. The curve follows your voice over the last ten seconds.
2. In [Note matching](https://auralis.tianyizhou.cn/?lang=en#match), tap a piano key or choose **Play note**. Sing it back. The pointer now compares you with the selected note. Negative cents mean flat, positive cents mean sharp. Green means you are within 25 cents.
3. Open [Melody practice](https://auralis.tianyizhou.cn/?lang=en#songs). Choose **Ode to Joy** and press **Listen**. Slow the tempo and press **Practice**. By default, only the first pass has a four-beat count-in. Choose **Count-in → Off** or select 1, 2 or 4 beats. Choose **Every pass** to repeat it. **Loop gap** adds 0, 0.5, 1 (default) or 2 seconds between passes. Turn on **Guide melody** if you want to hear the notes while singing.

On small screens the tabs read **Pitch**, **Match** and **Melody**. To repeat a passage, stop playback, choose **Select passage** and tap the first and last notes. Tap the same note twice to isolate it. Return to the chart and switch **Loop off** to **Loop on**. Select **Full score** to reset the range.

## Microphone settings

Open **Mic settings** and choose **Auto calibrate**. Stay quiet for four seconds. When prompted, choose **Start singing** and hold one comfortable note for six seconds. Preview the suggested gain and gate, then choose **Save settings**. Closing the panel discards unsaved changes.

| If you notice | Try |
| --- | --- |
| Soft notes disappear | Choose **Soft voice**, increase input gain or lower the noise gate. |
| Background sounds trigger notes | Move away from noise, use headphones and raise the gate slightly. |
| Pitch changes appear late | Try **Fast**. A shorter analysis window can make low notes less stable. |
| Low notes jump by an octave | Choose **Low notes** and set octave confirmation to 180 ms. |
| The meter moves but the chart is blank | Check the pitch range, lower the confidence threshold and hold one note. |

A4 defaults to 440 Hz. Detection rate controls how often pitch is estimated. Your device and browser determine the audio sample rate. Input delay aligns scoring with your singing. It cannot speed up Bluetooth or microphone hardware.

## Results and history

Read **Pitch accuracy** and **Voice coverage** together. Accuracy measures how often detected pitches were on target. Coverage measures how much of the expected singing time had a usable pitch. A dash means insufficient data. Timing measures note changes in milliseconds and is less reliable for adjacent identical notes.

Each completed passage or loop adds one session to **Practice history**. Demos and early stops do not count. The weekly view uses completed sessions. Today's listening time is tracked separately. **Practice again** restores the tempo, transposition and passage if the score is available.

Use **Export** in history to back up sessions. **Import** merges by ID and keeps the latest 100. Export custom scores separately as JSON. On a new device, import your scores and history and recalibrate.

## Importing scores

Use **Import score** for digital scores or **Compose** to enter notes. A score can contain up to 10,000 notes. The file size limit is 20 MB.

- **MusicXML / MXL** uses the first playable melodic part. Export score-partwise MusicXML for best results.
- **MIDI** uses the first melodic non-percussion track. Overlaps are simplified. Practice uses one tempo and reads repeats once in written order.
- **Auralis JSON** restores a previously exported score.
- **Numbered notation images or PDFs** use local OCR. The first scan downloads recognition data. Split PDFs into at most ten pages per scan. Verify octave marks and durations against the original.
- **Staff images or PDFs** require a [local Audiveris service](../server/README.md). Only use a service you trust. The file is sent to the address you enter. On a phone, 127.0.0.1 refers to the phone itself. You can process the score on a computer and transfer the exported JSON.

### Write a melody

In **Compose**, choose **Numbered** and try `1 1 5 5 | 6 6 5- | 4 4 3 3 | 2 2 1-`. Use 0 for a rest, an apostrophe for an octave up, a comma for an octave down, an underscore for half a beat and a dash for an extra beat.

For **Notes and beats**, try `C4:1 D4:0.5 E4:0.5 R:1 G4:1`. Each beat is a quarter note. R marks a rest. You can import UTF-8 TXT files up to 200 KB. Preview plays the first 64 notes. Choose **Save score** for the full melody. Use **Copy current score** to keep the original while editing a copy without lyrics.

## Troubleshooting

- **No mic access** — Use HTTPS or localhost. Check site permissions in the address bar and microphone permissions in system settings. Restart the mic after connecting a new device.
- **No playback** — Check media volume, output device and the volume under Sound. Tap Play note again after returning to the tab.
- **Session stopped** — Screen locks, background tabs and calls can interrupt audio. Return and start the mic again.
- **Missing scores or history** — Use the same browser, profile and domain. Clearing site data removes local records. Back up before switching devices or clearing storage.

Microphone audio is processed locally and is never recorded or uploaded. There is no account or cloud sync. If a problem persists, open **Help**, review the diagnostics and include relevant details and reproduction steps in a [GitHub issue](https://github.com/Ruoyu-Tianyi/auralis/issues/new). Diagnostics are never sent automatically.

## Chart range

Choose **Fixed** to set the lowest and highest notes. Use − / + to zoom out or in. **Focus** follows the target (the nearest note in Pitch monitor). Press + to zoom in to ±50 cents. **Auto** restores automatic scaling. Notes outside the chart still count for detection and scoring.
