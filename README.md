[English](README.en.md) | **中文**

# 初音未来 · 终端氛围（Terminal Ambience）

为 [DeepSeek Harness](https://github.com/deepseek-ai)（dsh）右侧终端增加会动的壁纸，并内置一个完全自助的**终端背景库**。**首次安装的默认壁纸就是内置的初音未来《海边》**，不需要准备任何素材或运行额外命令。

A Miku-themed ambience plugin for the DeepSeek Harness terminal: a bundled default Miku wallpaper, private video/picture backdrop library, and playback / backdrop / beautification controls inside Settings.

`dsh-terminal-ambience@1.3.0` · DSH Web · MIT（代码）· 详见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE.md)

## 特性

- **默认即是初音未来**：包内附带 `assets/ambience.mp4` 与 `assets/poster.webp`，新环境首次打开右侧终端即可看到 Miku 动态壁纸，无需 FFmpeg，也不会上传任何文件。
- **原版全幅观感**：背景在所有窗格宽度下按 `cover` 铺满终端，不留横向小画面、上下黑边或额外工具栏。
- **控制收进设置**：在「设置 → 终端氛围」里开关美化、暂停/播放动态背景、更换背景；终端里没有悬浮工具条。
- **私人终端背景库**：点击或拖拽添加自己的视频、图片（可多选），上传/处理进度实时显示，成功后立即应用。
- **一键切换、两段确认删除**：自定义背景可切换、删除；内置初音素材只读保护。
- **本机存储**：上传素材只保存在本机 DSH 数据目录，不写入插件目录，也不会随 npm 包或 Git 仓库发布。
- **本地化与可访问性**：中 / 英文界面；设置控件有原生 button / switch 语义、键盘焦点反馈与禁用原因；支持 `prefers-reduced-motion`。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| DSH | Web profile；本发布在 DSH `0.3.0-rc.4` 实测，`engines.dsh = >=0.3.0-rc.4` |
| Node.js | 22 或更新版本（Host 半侧） |
| 浏览器 | 支持 container queries 的现代浏览器（Web GUI） |
| FFmpeg / ffprobe | **仅上传新素材时需要**；播放内置初音壁纸、暂停/播放、开关美化、切换已有背景不需要 |
| 平台 | 已在 Windows 上完整实测；代码使用跨平台 Node API，但其他平台未逐一验证 |

FFmpeg 解析顺序：`DSH_TERMINAL_AMBIENCE_FFMPEG` 环境变量（ffprobe 自动取同目录）→ Windows 常见安装目录 `E:\ffmpeg`（便利探测）→ `PATH`。找不到时内置背景仍正常工作，只在上传面板提示缺少 FFmpeg。

## 安装

### 从 npm 安装（推荐）

在安装并登录过 DSH 的机器上：

```powershell
dsh plugin --profile web add dsh-terminal-ambience
```

安装后在插件管理页确认 **dsh-terminal-ambience** 已启用；如界面没立即出现，刷新页面或重启 `dsh web`。其他 profile 把 `web` 换成对应名称（可视化背景库只存在于带 Web 客户端的 profile）。

> 上面命令读取 npm 的 `latest`。需要固定版本时可写 `dsh-terminal-ambience@1.3.0`。

### 从 GitHub 源码安装

```powershell
git clone https://github.com/tkochj/dsh-terminal-ambience.git
dsh plugin --profile web add link:E:\path\to\dsh-terminal-ambience
```

或者打开 DSH **插件** 页，在安装来源中填入本地目录 / Git URL。源码改动后需要重启或刷新让新前端生效。

### 从发布 tarball 安装

GitHub Releases 和 npm pack 都提供 `dsh-terminal-ambience-1.3.0.tgz`。在 DSH 插件管理器中选择该 tarball 安装，或：

```powershell
dsh plugin --profile web add E:\downloads\dsh-terminal-ambience-1.3.0.tgz
```

## 首次使用

1. 启动 DSH Web，打开右侧侧边栏的 **终端（pwsh / bash）**。
2. 默认背景应显示内置的 **初音未来 · 海边** 动态壁纸。若之前在窄窗口看过旧版本，1.3.0 会保持原版全幅铺满，而不是把画面压成一条横幅。
3. 打开左侧边栏底部的 **设置**，选择 **终端氛围**，即可看到全部控制。
4. 想换壁纸时点 **更换背景**：设置面板关闭，终端背景库打开；选择「添加视频 / 图片」或直接拖文件进面板，也可以点其他卡片切换。

## 设置 → 终端氛围

页面包含三行：

- **美化**：`role="switch"`，默认开，显示「美化：开 / 美化：关」。关闭会卸载终端背景层与美化样式，恢复宿主原始终端外观；偏好保存在当前浏览器来源的 `localStorage`：`dsh-terminal-ambience:beautify`（`'on'` / `'off'`）。
- **动态背景**：仅在「美化已开启 + 右侧终端可见 + 当前为可播放视频」时可用，文案随状态在「暂停氛围 / 播放氛围」间切换。静态图片、读取中、加载失败或终端未打开时禁用，并直接说明原因。
- **氛围背景**：点「更换背景」会关闭设置并打开全屏背景库模态层。美化关闭或没有可见终端时按钮禁用。

播放/暂停只控制背景视频，不会向终端输入任何按键。系统开启「减少动态效果」时默认显示静态海报且不预加载视频，点「播放氛围」才加载播放。背景库打开期间视频暂停，关闭后恢复；关闭后焦点回到仍存在的触发控件，否则回到终端输入区域。

## 终端背景库

- 只使用本机数据；上传出的视频会转成静音循环壁纸。
- 支持 **添加视频 / 图片** 选择（可多选）或直接拖放到面板；两者共用同一上传流程并显示上传 / 处理进度；上传成功后自动应用最后一个成功项。
- 点任意卡片立即切换；「使用中」标记当前项。
- 自定义项可「删除」→「确认删除」；内置初音项受保护不可删除。
- `Esc`、右上角关闭或点击暗色遮罩关闭；`Esc` 在删除确认状态时先取消确认。
- 画廊可纵向滚动，窄宽度自动减少列数，长名称省略显示，状态反馈使用 `aria-live`。

## 支持的素材与处理

- 视频：`mp4 / m4v / mov / webm / mkv / avi / wmv / flv / mpg / mpeg / ts / 3gp`。输出为静音、30 fps、H.264 High、`yuv420p`、1920×1080、`SAR 1:1`、faststart 的 MP4；不保留原音轨。
- 图片：`jpg / jpeg / png / webp / bmp / gif / tif / tiff / avif`。输出为 1920×1080 WebP；GIF / 动态 WebP 只取首帧。
- 原始宽高比小于 16:9 的素材：主体等比缩放到高 1080 居中，两侧用同帧柔焦色调延伸并羽化到 1920×1080 画布。显示端始终 `cover`，在窄终端会裁掉两侧，保持原版全幅观感。
- 默认限制：单文件最大 **300 MB**，视频最长 **120 秒**。可由环境变量覆盖：
  - `DSH_TERMINAL_AMBIENCE_MAX_UPLOAD_MB`：1–2048
  - `DSH_TERMINAL_AMBIENCE_MAX_VIDEO_SECONDS`：1–1800
- 上传文件先流式写入临时目录，经 `ffprobe` 校验、FFmpeg 转换完成并写入最终目录后才成为当前背景；失败会清理临时文件并返回可读错误。

## 存储与隐私

- 数据目录解析：`DSH_TERMINAL_AMBIENCE_DATA_DIR` → `<DSH_PROFILE_DIR>\terminal-ambience`（若运行环境提供 profile 目录）→ `<DSH_HOME 或 ~\.dsh>\terminal-ambience`。
- `library.json` 保存当前选中项与自定义素材元数据；`items/<id>/` 保存处理后的 `poster.webp` 与可选 `ambience.mp4`；`uploads/`、`staging/` 为临时处理区。
- 自定义素材不会写进插件安装目录，也不会因卸载、重装、升级插件而删除；包内只有只读的内置初音素材。
- 网络接口位于同源 `/terminal-ambience/api` 与 `/terminal-ambience/media`，继承 DSH WebServer 登录校验，并校验方法、路径和大小；匿名请求不能读取或修改你的库。
- 没有遥测、远程同步或第三方素材上传；美化偏好只存当前浏览器 `localStorage`。

## 兼容性与限制

- 终端美化通过 portal 在 `section[data-sidebar-terminal]` 内叠加背景层，不修改 xterm 自身节点；设置页使用 `settings.section` 槽，背景库使用 body 级固定模态层。这些依赖在 DSH `0.3.0-rc.4` 上验证；升级 DSH 大版本后建议重新回归。
- 背景始终全幅 `cover`；极端瘦高或宽扁的窗格可能裁掉素材更多边缘，这是保持原版铺满观感的取舍。
- 上传视频不支持原声、GIF 动画不保留；未遍历所有编解码格式，损坏/异常文件会返回错误提示。
- 当前设计针对一次显示一个可见右侧终端的常见布局；若未来 DSH 支持同时显示多个并排终端，控制状态会聚合，但更换背景的定位可能需要进一步选定活动终端。

## 架构一览

- **Host 半侧** `index.js`：注入 DSH `webServer`，注册 `/api`（library / upload / select / delete）与 `/media`（manifest、当前背景、缩略图）路由，支持 GET/HEAD/Range 与 structured error codes。
- **媒体域** `media-library.js`：闭包 store；`library.json` 原子写入；上传、校验、FFmpeg 转码、原子提交；只读内置兜底。
- **浏览器半侧** `client.js`：`shell.overlay` 中每个可见终端挂一个 `AmbienceSurface` 管理渲染和播放，`settings.section` 提供控制面板；通过轻量指令事件与实时状态快照协作。

更多设计说明见源码注释及本 README；变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 开发与测试

```powershell
git clone https://github.com/tkochj/dsh-terminal-ambience.git
cd dsh-terminal-ambience
npm run check
npm test
npm pack --pack-destination .\release
```

测试使用 Node 内置 `node:test`，不需要安装任何 npm 依赖。共 31 项：Host 路由/缓存/Range 7 项、图片模式 1 项、真实 HTTP 上传-选择-删除闭环 1 项、真实 FFmpeg 素材处理 6 项、客户端合约 8 项、客户端行为与状态映射 8 项。`api`/`library` 测试会运行本机 FFmpeg，且只使用临时数据目录；不会改动你的真实背景库。

`npm pack` 前会自动运行 `test/package-check.mjs`，检查包名、浏览器模块 id、Cordis patch、许可证/仓库字段、tarball 文件清单以及内置 Miku 视频/海报的完整性。`release/` 和 `*.tgz` 被 `.gitignore` 忽略，发布包由 npm/GitHub Releases 分发。

## License

代码以 MIT License 发布，见 [LICENSE](LICENSE)。内置初音壁纸素材不自动纳入 MIT，来源与再分发提示见 [NOTICE.md](NOTICE.md)。
