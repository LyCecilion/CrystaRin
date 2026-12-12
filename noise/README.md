# 噪域

《Desultory Signals》AT 的自动演出以[普通博客](https://crystal.stellalyr.ink/)的真实首页为舞台。移动鼠标穿过噪域，文字和图片会短暂错位，音乐也会变得低沉。无需按住鼠标或手动打谱。

**画面含快速闪烁，请谨慎体验。** [从前奏开始](https://stellalyr.ink/) · [跳过前奏](https://stellalyr.ink/performance/) · [返回博客说明](../README.md)

## 如何入场

使用带鼠标或触摸板、支持实验性 HTML-in-Canvas 的桌面 Chrome。窗口至少为 **1024 × 576 CSS 像素**，宽高比约在 **16:15 至 20:9** 之间。黑底检查页会实时提示需要调整的项目；缺少原生 API 时不会改用截图。若浏览器拦截自动播放，请点击“点击启用声音”。

| 入口 | 操作与播放顺序 |
| --- | --- |
| `/` | 预加载完成后自动播放 SIGNAL 前奏。到第 2 秒时画面和声音暂停，EZ、HD、IN 上的噪域仍在流动。点击 **AT** 继续，噪域在 0.6 秒内淡出。前奏结束后在同一标签页切换到 `/performance/`，不刷新文档，保持黑场约 3 秒。 |
| `/performance/` | 直接访问或刷新时重新检查环境、预加载，点击“进入博客”。不下载或播放前奏，也不等待前奏后的黑场。 |

两个入口都会让正常亮度的博客在 0.9 秒内淡入。静置约 5 秒后主曲、谱面和 Auto Play 一起启动；主曲第 4.75 秒，第一次噪域冲击触发后处理。歌曲结束时画面立即切黑，停止音频、渲染和交互并释放资源。正式版没有进度、暂停、退出或重播按钮；再次体验请重新打开对应入口。

- 切换标签页不会暂停演出。若在选难度或前奏期间缩小窗口至不符合要求，检查页会保留进度，恢复尺寸后手动继续。主曲播放期间则暂时隐藏音符和噪域，保留后处理，尺寸恢复后自动接回。
- 资源加载失败可以重试。预加载、窗口变化及渲染异常的处理见[渲染与交互说明](docs/rendering.md)。

## 本地运行

噪域是 pnpm 工作区中的独立包。使用根 `package.json` 指定的 Node.js 和 pnpm 版本，以下命令都在**仓库根目录**执行。

```bash
pnpm install
pnpm dev:noise --port 4325      # 开发版，含调试面板和无音乐入口
pnpm build:noise                # 静态构建到 dist-noise/，不需要 Chrome
pnpm preview:noise --port 4326  # 预览正式版，不显示开发控制
```

开发与预览支持 `--host`、`--port` 等 Astro 参数。与普通博客同时运行时请使用不同端口；按 Ctrl+C 停止前台进程。`noise/scripts/noise.mjs` 从根目录调用 Astro，指定 `--config noise/astro.config.mjs`，开发和预览使用 `--ignore-lock` 避免连接到普通博客实例。

### 性能分析（仅开发版）

运行 `pnpm dev:noise --port 4325`，访问 `http://localhost:4325/performance/`。主曲开始后，展开左上角的 **性能分析** 采样，收起停止。建议先保留全部效果，再拖回同一段，分别关闭 DOM 污染、噪域材质、底部的音符或右上角的后处理做对照。收起面板不会还原开关。暂停或曲终仍可导出本页的 JSON；报告包含显卡名称和分辨率，不自动上传。

- 面板每半秒更新，显示最近至多 240 个主曲绘制间隔，不代表显示器实际呈现帧率。1% Low 按最慢 1% 帧的平均间隔换算，不足 100 帧时留空。
- CPU 是各段 JavaScript 耗时，底图提交不含浏览器异步绘制。GPU 用 `EXT_disjoint_timer_query_webgl2` 异步抽样，舞台包括噪域、判定线和音符。无扩展或无有效样本时不推算 GPU 耗时。CPU 与 GPU 可并行，不能直接相加。
- `cpuMs.mask` 包含遮罩源栅格化、触摸与 WebGL 指令提交；`gpuMs.mask` 单独记录形变和辉光等遮罩命令，不含舞台材质。对比同一歌曲区间，纯色遮罩会跳过形变和辉光。
- 报告按歌曲每 5 秒分段，保留最近 256 段。暂停、切到后台、跳转、调整窗口或切换效果会切分记录，排除中断间隔。`cpuMs` 是每帧均值，`gpuMs` 是各阶段有效样本均值，`gpuSamples` 记录样本数。比较高分屏时请同时关注实际画布尺寸和 CSS 视口。

**底图诊断**：有音乐的演出默认静止水波、显示完整副标题并隐藏光标，其他 CSS 动画不变。退出后恢复正常，浏览和无音乐预览不受影响。对照时先保留默认值，再关闭 DOM 污染，或单独取消水波、打字机的暂停。冻结只跳过博客底图提交，污染、音符和后处理继续运行；解冻时强制刷新一次。

报告 v4 的 `segments[].backdrop` 保存开关。`paints` 按采样帧统计 `changedElements`：`viewport` 包含博客视口、`empty` 空列表、`missing` 不提供列表、`other` 仅其他节点。`forced` 是主动要求刷新（滚动、尺寸变化、切场或解冻）的帧数，可能与浏览器通知重叠；`uploads` 只计博客底图。`allPaints` 还包含采样期间没有对应帧间隔的绘制事件，例如切换开关后的首帧。

演出中可滚动真实首页。滚动会刷新底图，污染位置跟随文章移动。文字和图片首次接触时缓存静态栅格，GPU 绘制动态效果，不再逐帧提交 HTML 污染层。`paints.inkUploads` 和 `paints.inkPixels` 记录上传的字形图集、图片次数与像素数，不含 GPU 内部绘制；`cpuMs.overlay` 和 `gpuMs.overlay` 记录污染绘制成本。与 v3 对照时请比较同一歌曲区间的帧率和耗时，而非两种不同含义的上传次数。

### 调试与截图对照

`pnpm dev:noise` 可浏览真实首页、调整播放进度或通过“后处理预览”逐通道比较效果。另有两个无音乐入口，均不启用文字和图片的局部污染：

- **原生 HTML-in-Canvas**：实时绘制首页，用 Active、Subtract、Disabled 和 Ready 矩形演示材质。退出时把原节点放回原位。
- **图层接管验证**：改用预先捕获的分层截图，仅供对照。接管期间链接不可用，按 Esc 或点击“返回真实首页”退出。视口、主题、布局不匹配或加载失败时保留真实首页。

只有截图对照需要运行 `noise/scripts/capture-noise-layers.mjs`。保持开发服务运行，在另一终端任选一条命令：

```bash
BASE_URL=http://127.0.0.1:4325/ pnpm capture:noise
BASE_URL=http://127.0.0.1:4325/ CAPTURE_VIEWPORTS=1280x900,1440x900 pnpm capture:noise
```

默认捕获 1280 × 900、1440 × 900、1920 × 1080、2048 × 1162 的浅色和深色版本。生成文件位于 Git 忽略的 `public/noise-scene/`，构建时随公共资源复制到 `dist-noise/noise-scene/`。捕获后重启开发服务以刷新静态文件索引；修改内容后需重新捕获。正式构建不会主动捕获截图。

卡片、侧栏、背景和导航分层捕获。视口、滚动条布局和内容尺寸需匹配，允许 2 CSS 像素的滚动条或取整误差。日历等动态内容停留在捕获时刻，跨层 `backdrop-filter` 可能有差异。

### 更新谱面

```bash
node noise/scripts/prepare-noise-chart.mjs <官方 JSON> <区域与判定线输出 JSON> [音符输出 JSON]
```

将占位符换成文件路径。更新音符时也要指定第三个输出路径；正式演出在环境检查阶段就会加载全部音符。

## 测试

单元测试位于 `noise/tests/*.test.ts`，浏览器检查位于 `noise/tests/check-noise-*.mjs`。浏览器检查与截图捕获默认使用 `/usr/bin/google-chrome`，可通过 `CHROME_PATH` 指定其他可执行文件。以下四项均不需要提前构建或启动服务。

| 根目录命令 | 检查内容 |
| --- | --- |
| `pnpm test:noise` | 动画锚点、指针路径与三秒携带、DOM 接触与恢复、遮罩、触摸、时间轴及音符边界。 |
| `pnpm test:noise-grid` | 用 Chromium/WebGL 和 FrameBase 贴图检查 4:3、16:10、16:9 及宽屏下网格横纵格距与扩张周期衔接。 |
| `pnpm test:noise-stage` | 用原始材质检查多种宽高比与小数 DPR 下的四边覆盖、非居中舞台留边、纵坐标换算、局部空白及跨尺寸复用。 |
| `pnpm test:noise-mask` | 在 Chromium 中读回 GPU 遮罩，与 CPU 参考结果逐像素比较。 |
| `pnpm test:noise-dom` | 在 Chromium 中检查文字像素、隐藏菜单、未接触区域、图片裁切、路径传播、暂停冻结和退出后的节点与像素还原。 |

**正式演出端到端检查**需要支持 HTML-in-Canvas 的 Chrome，按整曲真实时长运行。先执行 `pnpm build:noise`，再启动 `pnpm preview:noise --port 4326`，在另一终端执行：

```bash
BASE_URL=http://127.0.0.1:4326/ pnpm test:noise-performance
```

检查覆盖窗口尺寸限制、加载失败重试、前奏暂停与 AT 续播、断网下同文档切场、黑场与博客淡入、静置时长、窗口失效与恢复、曲终黑屏与资源释放，以及直接访问和刷新 `/performance/`。

## 构建与部署

| 站点 | 源码 | 构建命令 | 发布目录 |
| --- | --- | --- | --- |
| `crystal.stellalyr.ink` | `src/` | `pnpm build` | `dist/` |
| `stellalyr.ink` | `noise/src/` | `pnpm build:noise` | `dist-noise/` |

噪域使用独立的 `.astro-noise/` 缓存，但复用根配置、构建脚本、博客首页、内容和 `public/`。**不要让两个构建任务同时写入共享的生成数据文件。** 噪域关闭 Swup、原音乐播放器和樱花，拦截其他站内切页；日历和动态仍使用原静态数据接口。构建保留封面、字体处理和首页 Pagefind 索引，看板娘按博客配置裁剪，跳过站点地图、VNDB 下载及其他内容页。

1. 先确认[许可与素材来源](#许可与素材来源)，再配置发布地址。构建时设置 `CRYSTARIN_NOISE_SITE=https://stellalyr.ink`，自托管时换成自己的地址。它决定演出地址和 canonical；未设置时不会借用博客 canonical。页面始终标记 `noindex, nofollow`。
2. 使用 GitHub Pages 时，在仓库 **Settings → Pages** 将来源设为 **GitHub Actions**。[部署工作流](../.github/workflows/deploy.yml) 在 `master` 更新时或手动触发时构建，只发布 `dist-noise/`。
3. 使用其他静态托管服务时，同样只发布 `dist-noise/`，确保 `/performance/` 可直接打开。即使设置 `CF_WORKERS`，噪域仍输出静态站点，独立于普通博客的阿里云构建。

## 许可与素材来源

噪域组合程序按 [GPL-3.0-only](LICENSE) 分发，保留 [NOTICE](NOTICE) 中的 Phira-Pro 来源与原 MIT 声明。普通博客仍适用[根目录 MIT 许可](../LICENSE)。构建附带 `NOISE-LICENSE` 和 `NOISE-NOTICE`；公开分发时还须按 GPL 提供对应源码，不能只提供压缩后的 JavaScript。

**代码许可不等于素材授权。** 音乐、谱面、游戏纹理、文章及照片等权利属于各自权利人，公开部署或再分发前须确认授权。

- **前奏**：Lylighte 的 [SIGNAL Replica](https://github.com/Lylighte/signal-replica) 提供默认难度提升演出、渲染器、Saira 字体与音频。构建保留 `SIGNAL-LICENSE`、`SIGNAL-NOTICE`、`SIGNAL-FONT-LICENSE`。渲染器的 MIT 许可不涵盖音频授权。
- **噪域材质**：移植自 [Phira-Pro `c3873ea`](https://github.com/Phira-Pro/Phira-Pro/tree/c3873ea3d8759177630a2bbfea79036e99389118) 的原生 block-area 实现。区域纹理来自所提供 Phira-Pro 的 `assets/blockarea/`。
- **音符与判定动画**：`noise/src/assets/notes/` 保留 [Phira-Pro 默认 nomo 资源包](https://github.com/Phira-Pro/Phira-Pro/tree/0c5cf2ee9d2bac1292f16287bb6b662ceee40365/assets/respack) 的原始 PNG 和 `info.yml`。原署名为星鹿ELEC（绘图）、不会读谱的FW小赵呀（音效，未引入音效文件）。依据该版本的 GPL-3.0 项目声明使用，未发现默认资源包的独立排除条款。未使用另受 PolyForm Noncommercial 许可的 RPEN 资源。PGR 投影、独立 Hold 条身和 Auto Play 时机参照同版本实现。
- **曲目与贴图**：`noise/src/assets/` 中的音乐和谱面来自所提供的 Desultory Signals AT 谱包；`noise/src/assets/postfx/` 中的 Glitch4in1、DisplaceMap、GlitchMap、FrameBase 与 WireNoise R8 数组来自所提供的 Phigros 4.0.1.2 本地资源。
