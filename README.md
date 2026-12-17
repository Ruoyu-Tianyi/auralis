<p align="center">
  <a href="https://auralis.tianyizhou.cn/">
    <img src="public/icon.svg" width="88" height="88" alt="Auralis 标志">
  </a>
</p>

<h1 align="center">Auralis</h1>

<p align="center">
  <strong>听一个音，唱一段旋律，看见自己的音准。</strong><br>
  源码公开的浏览器音准与节奏练习室 · Vocal Practice Studio
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-PolyForm%20Noncommercial-6fe6e9?style=flat-square" alt="PolyForm Noncommercial License"></a>
  <a href="https://github.com/Ruoyu-Tianyi/singing-key-practice/actions/workflows/pages.yml"><img src="https://github.com/Ruoyu-Tianyi/singing-key-practice/actions/workflows/pages.yml/badge.svg?branch=main" alt="测试、构建与 Pages 部署状态"></a>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-a79aff?style=flat-square" alt="欢迎贡献"></a>
</p>

<p align="center">
  <a href="https://auralis.tianyizhou.cn/"><strong>立即练习 ↗</strong></a> ·
  <a href="docs/USER_GUIDE.md">使用指南</a> ·
  <a href="CHANGELOG.md">更新记录</a> ·
  <a href="https://github.com/Ruoyu-Tianyi/singing-key-practice/issues/new/choose">反馈与建议</a>
</p>

<p align="center"><strong>简体中文</strong> · <a href="README.en.md">English</a></p>

---

唱歌时知道自己“有点不准”，却说不清偏高还是偏低？Auralis 把麦克风里的声音变成实时音高曲线，让你从一个标准音开始，逐步练到歌曲中的某一段。

**打开网页就能练习，无需注册。** 适配手机、平板和电脑；麦克风音频只在本机分析，不录音、不上传。

<p align="center">
  <a href="https://auralis.tianyizhou.cn/">
    <img src="docs/preview-readme.jpg" width="960" alt="Auralis 曲谱练习界面：音高图、片段选择、速度与循环操作">
  </a>
</p>

<p align="center"><sub>片段示范界面，紫色为目标音；截图未开启麦克风。默认使用中文，点击顶栏 English 可切换并记住语言偏好。</sub></p>

<p align="center">
  <a href="#features">功能亮点</a> · <a href="#start">开始练习</a> · <a href="#scores">导入与编谱</a> · <a href="#develop">本地运行</a> · <a href="#faq">常见问题</a> · <a href="#contribute">参与贡献</a>
</p>

<a id="features"></a>

## 为日常练声准备的工具

| 你想做什么 | Auralis 怎么帮你 |
| --- | --- |
| **看清偏高还是偏低** | 实时显示音名、频率和音分；曲线覆盖最近 10 秒，纵轴随整段音域调整，也可放大查看。 |
| **先听准，再唱准** | 点击琴键或选择目标音，听钢琴 / 手风琴风格的合成标准音，再模唱比较。默认 A4 = 440 Hz，可调整。 |
| **把难唱的一段单独练** | 点选起止音符，调慢速度、移调、听示范并循环练习。支持单音片段、节拍器和 4 拍预备。 |
| **用自己的旋律练习** | 导入数字曲谱，或粘贴简谱、音名、TXT；点按输入、即时检查、试听草稿，再保存成练习模板。 |
| **让收音适合自己的声音** | 调节灵敏度和门限；快速 / 均衡 / 稳健低音响应预设，边唱边看预览，也可先测环境声再试唱校准。 |
| **回看每次完成的练习** | 查看音准命中、发声覆盖和换音偏差；保留最近 100 次完成记录与近 7 天概览，载入原片段再练。 |

<details>
<summary><strong>看看手动编谱、手机布局和收音面板</strong></summary>

**写一段旋律，试听后再保存**

![手动编谱：调号、拍号、点按音符与草稿试听](docs/preview-composer.png)

<p align="center">
  <img src="docs/preview-mobile.jpg" width="270" alt="手机练习布局">
  <img src="docs/preview-settings.jpg" width="270" alt="收音设置与实时预览">
  <img src="docs/preview-history.png" width="270" alt="练习记录面板的初始空状态">
</p>

</details>

<a id="start"></a>

## 从一个舒服的音开始

1. **听音。** 打开 [在线练习室](https://auralis.tianyizhou.cn/#match)，选择目标音，点击播放，先听一遍。
2. **模唱。** 开启麦克风，用自然音量唱“啊”或“呜”，观察曲线与目标音的距离。
3. **练片段。** 进入“曲谱练习”，选内置曲目或导入自己的旋律，点选一段，开启循环，放慢速度练习。

建议佩戴耳机，减少扬声器回传。声音太轻、曲线容易断开时，打开“收音设置”尝试轻声预设或自动校准；已有输入但显示跟不上时，可先试“快速响应”。调整满意后保存。

[收音参数与校准说明](docs/USER_GUIDE.md#收音设置怎么调) · [理解练习反馈](docs/USER_GUIDE.md#理解结果与练习记录)

<a id="scores"></a>

## 把自己的旋律带进来

| 来源 | 使用方式 |
| --- | --- |
| **手动简谱 / 音名 / TXT** | 粘贴文字或点按音符，预览、试听，再保存。也可载入现有曲谱副本继续编辑。 |
| **MusicXML / MXL / MIDI** | 导入数字曲谱，提取一个旋律声部或轨道，试听后校对音高和拍数。 |
| **Auralis JSON** | 导入本工具导出的曲谱，适合备份和在设备间手动传递。 |
| **简谱图片 / PDF** | 浏览器内 OCR 生成待校对的文字草稿，确认后导入；八度点与时值可能识别错误。 |
| **五线谱图片 / PDF** | 需要另行运行 [Audiveris 识别服务](server/README.md)。在线练习室本身不提供该服务。 |

在“手动编谱”选择 **简谱**，粘贴这段就能开始：

```text
1=C 4/4
BPM: 80
1 2_ 3_ 5- | 6 5 3 2 | 1---
```

`0` 是休止，`1'` 高八度，`1,` 低八度，`1_` 半拍，`1-` 两拍。需要直接指定音高和时值时，切到 **音名与拍数**：

```text
C4:1 D4:0.5 E4:0.5 G4:2 R:1
```

所有拍数以四分音符为一拍。手动面板 TXT 不超过 200 KB，草稿试听播放前 64 个音；保存后可听完整示范。数字曲谱按单旋律处理，不展开反复，整首采用统一速度。完整格式说明与限制见 [导入歌曲指南](docs/USER_GUIDE.md#导入歌曲)。

<a id="develop"></a>

## 本地运行

需要 **Node.js 22.x** 和 **pnpm 11.25.0**，版本约定见 [package.json](package.json)。日常音准、模唱、编谱与简谱 OCR 功能由浏览器前端提供；Python 服务仅用于可选的五线谱识别。

```sh
git clone https://github.com/Ruoyu-Tianyi/singing-key-practice.git
cd singing-key-practice
pnpm install --frozen-lockfile
pnpm dev
```

打开开发服务器显示的地址，默认是 `http://localhost:5173`。

| 命令 | 用途 |
| --- | --- |
| `pnpm test` | 运行前端自动化测试 |
| `pnpm build` | 类型检查、依赖许可证归档与生产构建，输出到 `dist/` |
| `pnpm preview` | 本地预览生产构建 |
| `python -m unittest discover -s server -p "test_*.py"` | 验证可选识谱服务的测试用例 |

**部署到自己的站点：** 可将本仓库导入 Vercel，使用已有的 `vercel.json`；也可用仓库的 GitHub Actions 工作流部署到 Pages。手机和平板收音需要 HTTPS。详见 [Vercel 部署指南](docs/VERCEL.md)。

<details>
<summary><strong>技术组成与代码入口</strong></summary>

- **界面与音频：** TypeScript、Vite、Web Audio API、Canvas。
- **音高与曲谱：** [Pitchy](https://github.com/ianprime0509/pitchy)、[@tonejs/midi](https://github.com/Tonejs/Midi)、JSZip。
- **图片与 PDF：** Tesseract.js、PDF.js；五线谱可选接入独立 Audiveris 服务。
- **测试：** Vitest、jsdom，以及可选服务的 Python 测试。真实设备覆盖情况见 [验证记录](docs/VERIFICATION.md)。

| 入口 | 内容 |
| --- | --- |
| [`src/audio.ts`](src/audio.ts) | 麦克风分析、标准音合成与旋律调度 |
| [`src/pitch-chart.ts`](src/pitch-chart.ts) | 音高曲线与自适应音域 |
| [`src/score.ts`](src/score.ts) · [`src/score-composer.ts`](src/score-composer.ts) | 曲谱导入与手动编谱 |
| [`src/microphone-calibration.ts`](src/microphone-calibration.ts) | 环境声与试唱校准 |
| [`src/practice-history.ts`](src/practice-history.ts) | 练习记录与备份 |
| [`server/`](server/) | 可选五线谱识别适配服务 |

</details>

<a id="faq"></a>

## 练习前你可能想知道

<details>
<summary><strong>声音和练习数据存在哪里？</strong></summary>

声音只在本机实时分析，不录制、不上传；曲谱、设置和记录保存在当前浏览器、当前域名下，没有账号或云同步。换设备或清理网站数据前，请分别导出曲谱与练习记录。

首次简谱 OCR 会下载引擎和语言资源。只有主动使用五线谱识别服务时，所选曲谱才会发送到你填写的服务地址。

</details>

<details>
<summary><strong>手机能用吗？能离线练习吗？</strong></summary>

手机、平板和电脑均有适配布局。用 HTTPS 访问，允许麦克风，保持页面前台运行；切后台会停止收音与播放。目前不保证断网重新打开，设备与蓝牙音频的实际响应仍需试唱调整。

备用入口：[Vercel 原地址](https://singing-key-practice.vercel.app/) · [GitHub Pages](https://ruoyu-tianyi.github.io/singing-key-practice/)。不同域名的数据各自独立，不会自动迁移。

</details>

<details>
<summary><strong>能用来评估演唱水平吗？</strong></summary>

Auralis 面向单人、单旋律练习，不进行伴奏或多人声音分离。合成标准音用于听音参考，练习反馈未经过专业考试评分标定。音准命中率应结合发声覆盖率看；连续同音的节奏判断仅作参考。

</details>

<details>
<summary><strong>曲线不出现、反应慢，或突然跳高八度怎么办？</strong></summary>

先检查麦克风权限与音量，再调整增益、音量门限和识别音域。显示慢可尝试“快速响应”；低音不稳定可改回均衡或稳健低音。八度确认能抑制 C3 短暂误判为 C4，关闭保护会更及时，也更容易跳动。

更详细的排查步骤见 [使用指南](docs/USER_GUIDE.md#常见问题)。反馈时可在应用帮助面板查看并复制诊断信息，它不会自动发送。

</details>

<a id="contribute"></a>

## 一起把练习体验做得更好

欢迎提交能复现的问题、交互改进和测试。你可以从这些方向参与：

- **真实设备反馈：** iPhone、iPad、Android、蓝牙与内置麦克风的权限、收音和中断恢复。
- **曲谱兼容性：** 提供有权公开分享的最小样本，说明哪一处音高、休止或时值不符合预期。
- **界面与文档：** 改善小屏操作、键盘可访问性、说明与翻译。

[阅读贡献指南](CONTRIBUTING.md) · [报告问题 / 提出建议](https://github.com/Ruoyu-Tianyi/singing-key-practice/issues/new/choose) · [查看后续路线](docs/ROADMAP.md)

路线图中的后续功能属于规划；已交付内容见 [更新记录](CHANGELOG.md)，测试范围见 [验证记录](docs/VERIFICATION.md)。如果 Auralis 对你有帮助，欢迎 Star 或分享给一起练唱的朋友。

## 许可与致谢

原创代码采用 [PolyForm Noncommercial License 1.0.0](LICENSE)：允许个人学习、研究等非商业用途，商业使用须事先获得作者书面许可。感谢 Pitchy、Tone.js MIDI、Tesseract.js、PDF.js、JSZip 和 Lucide 等开源项目；字体 Space Grotesk 使用 OFL 许可。完整声明见 [第三方依赖与许可](THIRD_PARTY_NOTICES.md)，同类项目调研见 [开源调研](docs/OPEN_SOURCE_RESEARCH.md)。

Audiveris 采用其自身的 AGPL-3.0 许可，独立运行，未包含在前端分发中。

<p align="center"><sub>Make a little space for your voice.</sub></p>
