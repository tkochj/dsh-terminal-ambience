[English](README.en.md) | **中文**

# 终端美化

**终端美化**为 [DeepSeek Harness](https://github.com/deepseek-ai)（dsh）在 **DSH Web** 与 **DSH Desktop** 中的终端增加会动的壁纸，并内置一个完全自助的**终端背景库**。**首次安装的默认壁纸就是内置的初音未来《海边》**，不需要准备任何素材或运行额外命令。右侧同时打开多个可见终端（标签、分屏或浮动窗格，以及 Agent 自动打开的终端）时，它们共用同一份背景与同一个背景库。你还可以启用实验性的智能文字对比度、跟随壁纸配色，并在原版压暗观感到更明亮之间逐档调节壁纸亮度。

Terminal beautification for DeepSeek Harness across DSH Web and DSH Desktop terminals, featuring a bundled default Miku wallpaper, a private video and picture backdrop library, multi-terminal support, in-Settings controls, and optional on-demand FFmpeg setup for adding new media.

`dsh-terminal-beautify@1.6.0` · DSH Web 0.4.0-alpha.1 · DSH Desktop 0.3.0-rc.5 · 核心包约 1.7 MB，不内置 FFmpeg · MIT（代码）· 详见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE.md)

## 特性

- **默认即是初音未来**：包内附带 `assets/ambience.mp4` 与 `assets/poster.webp`，新环境首次打开右侧终端即可看到 Miku 动态壁纸，无需 FFmpeg，也不会上传任何文件。
- **多终端共用一个背景库**：每个可见终端都铺上当前背景，并共享同一个背景库。在任一窗格切换、上传或删除背景，其他可见终端立即同步；更换背景只由活动窗格打开一次、不会叠加多个对话框；背景库打开期间，所有可见终端的背景视频都暂停。暂停 / 播放选择在当前窗口内共享并继承，刷新页面后重置。右侧栏折叠后，被隐藏的停靠终端不再渲染背景，也不再被设置页计为可用终端；仍可见的浮动终端继续显示背景。
- **Web 与桌面端同一份客户端**：同一份 `web` 平台客户端同时用于 DSH Web 与 DSH Desktop，无需单独的桌面构建；桌面端经 `dsh-app://app` 同源协议访问与 Web 相同的背景库与媒体工具接口。**更详细的说明见下文「多终端、标签与分屏」与「兼容性与限制」。**
- **原版全幅观感**：背景在所有窗格宽度下按 `cover` 铺满终端，不留横向小画面、上下黑边或额外工具栏。
- **控制收进设置**：在「设置 → 终端美化」里开关美化、暂停/播放动态背景、更换背景，并查看或准备 FFmpeg 媒体工具；终端里没有悬浮工具条。
- **智能文字与壁纸配色（实验）**：在「设置 → 终端美化」中，默认文字可以按每一行实际显示的壁纸明暗，在由壁纸主色着色的浅青或深青之间自动切换，并带细微反差描边；壁纸配色还会联动光标填充与选中文本。保留 ANSI 彩色输出与等宽字体。
- **可调的壁纸亮度**：滑块共 21 档，默认中点「原版亮度」复刻 1.5.0 的压暗滤镜、遮罩、顶部细线与暗角观感；向左“更暗”更沉静，向右“更亮”让更多原图透出来。文字明暗与壁纸配色会按你选的亮度重新判断，改动即时生效并在刷新后保留。
- **私人终端背景库**：点击或拖拽添加自己的视频、图片（可多选），上传/处理进度实时显示，成功后立即应用。缺少 FFmpeg 时，背景库直接给出内联引导；工具未就绪或下载安装期间不会开始新上传，成功后无需重开即可继续添加。
- **一键切换、两段确认删除**：自定义背景可切换、删除；内置初音素材只读保护。
- **按需 FFmpeg，不随包分发**：FFmpeg 只在添加新素材时需要；默认初音壁纸、播放/暂停、美化开关以及切换已有背景都无需 FFmpeg。Windows x64 可在界面一键下载、校验并安装固定的 FFmpeg 9.0.2 essentials 构建；也可手动指定已安装的 `ffmpeg.exe` 或所在目录。FFmpeg 是独立第三方软件，自带其自身许可，不属于本项目 MIT。
- **本机存储**：上传素材、手动选择的工具路径和按需下载的 FFmpeg 只保存在本机 DSH 数据目录，不写入插件安装目录，也不会随 npm 包或 Git 仓库发布。
- **本地化与可访问性**：完整的中 / 英文文案，DSH 其他内置界面语言（ja / es / fr / de / ru / pt）回退到英文；原有设置控件保持原生 button / switch 语义、键盘焦点反馈与禁用原因；媒体工具状态、错误和进行中状态同样提供双语提示；支持 `prefers-reduced-motion`。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| DSH | 本发布的验证范围：**DSH Web `0.4.0-alpha.1`** 与 **DSH Desktop `0.3.0-rc.5`**。二者渲染层均使用 `web` 客户端平台（`package.json` 的 `dsh.client.platform` 保持 `web`）。`engines.dsh = >=0.3.0-rc.4` 保持不变以兼容已有安装，其他版本尚未逐一验证。 |
| Node.js | 22 或更新版本（Host 半侧；DSH Desktop 使用其内置运行时） |
| 浏览器 / 渲染层 | 支持 container queries 的现代 Chromium 渲染层（Web GUI 与 Desktop 内置渲染层）。可见性判断优先用 `Element.checkVisibility`，不支持时回退到计算样式。 |
| `ffmpeg.exe` / `ffprobe.exe` | **可选，仅添加新素材时需要**；播放内置初音壁纸、暂停/播放、开关美化、切换已有背景都不需要。Windows x64 支持一键下载；其他平台可手动安装并指定路径。 |
| 平台 | 已在 Windows 上验证 Web 并适配桌面端；内置一键下载仅支持 Windows x64。代码使用跨平台 Node API，其他平台可手动安装 FFmpeg 并指定路径，但未逐一实机验证。 |
| 包体积 | 核心 npm 包约 1.7 MB，不包含 FFmpeg 二进制或压缩包。 |

Web 与 Desktop 的渲染层都使用 `web` 客户端平台，没有单独的桌面版本包。DSH Desktop 的界面运行在自定义同源协议 `dsh-app://app` 下：静态前端资源由桌面应用直接提供，其他根相对路径（包括 `/terminal-ambience/api` 与 `/terminal-ambience/media`）由 Electron 主进程连同桌面会话凭据转发给本机 Host，并保留 Range / 流式响应；因此插件沿用相同的相对 URL，不需要知道 Host 的随机端口。Host 路由仍要求 DSH 鉴权：Web 下继承 DSH WebServer 的登录校验，Desktop 下由主进程转发时注入会话凭据。

FFmpeg 的解析顺序、托管下载与手动安装方式见下文「FFmpeg 按需工具」。找不到可用工具时，内置背景仍正常工作，只是不能添加新素材。

## FFmpeg 按需工具

FFmpeg 是独立的第三方软件，自带其自身许可，不属于本项目的 MIT 许可；本包不随包分发其二进制，详见 [NOTICE.md](NOTICE.md)。核心包约 1.7 MB，不包含 `ffmpeg.exe`、`ffprobe.exe` 或 FFmpeg 压缩包。默认初音壁纸、播放/暂停、美化开关以及切换或删除已有背景都不需要 FFmpeg；只有添加新素材时才需要 `ffmpeg.exe` 与 `ffprobe.exe` 就绪。下文以 Windows 文件名为例，其他平台为对应的 `ffmpeg` 与 `ffprobe` 可执行文件。

### 解析顺序

1. **环境变量**：`DSH_TERMINAL_AMBIENCE_FFMPEG` 指向的 `ffmpeg.exe`；`ffprobe.exe` 默认取同目录。
2. **手动选择**：用户在界面保存的已安装路径，保存在 `<dataDir>/tools.json`。
3. **系统自动发现**：Windows 先检查便利目录 `E:\ffmpeg`，再检查 `PATH`。
4. **托管下载**：位于 `<dataDir>/tools/ffmpeg/...` 且已验证可用的安装。
5. **不可用**：以上都没有时，内置背景仍可使用，但不能添加新素材。

环境变量优先于手动选择；即使当前被环境变量覆盖，已保存的手动选择仍会保留。设置页的媒体工具区域会显示当前状态、来源（环境变量、手动选择、系统自动发现、托管下载或不可用）以及解析到的 `ffmpeg.exe` / `ffprobe.exe` 路径。

### Windows x64 一键下载

Windows x64 的媒体工具区域与背景库缺工具面板会在内置下载可用时提供一键下载。只有用户点击后才会开始下载和安装，查询状态不会触发下载。当前固定使用 gyan.dev 的 FFmpeg 9.0.2 essentials 构建包：ZIP 约 109.5 MiB（114,768,076 字节），后端在解压前核对其硬编码的 SHA-256。安装通过 HTTPS 获取该固定版本，校验通过后只将 `ffmpeg.exe` 与 `ffprobe.exe` 解压到暂存目录，再验证并原子发布到 `<dataDir>/tools/ffmpeg/...`。

托管安装不会写入插件安装目录、代码仓库或 npm 包，也不会把 FFmpeg 加入 `PATH`。同一时间只运行一个安装任务；下载或安装期间会显示进行中状态并禁用新上传。失败时会清理暂存目录与压缩包，保留此前可用的工具，并在界面显示本地化错误，面板仍可继续操作。

### 手动安装与指定路径

内置一键下载目前仅提供 Windows x64。其他平台不提供内置下载，可自行安装 FFmpeg 后在界面指定路径；`PATH` 中已有的可用工具也会被系统自动发现。

在「设置 → 终端美化」的媒体工具区域，可以粘贴已安装的 `ffmpeg.exe` 完整路径或它所在的 `bin` 目录并保存（也接受带外层双引号的路径）。运行环境还可设置 `DSH_TERMINAL_AMBIENCE_FFMPEG` 指向 `ffmpeg.exe`；手动选择或环境变量使用的 `ffprobe.exe` 应与 `ffmpeg.exe` 位于同一目录。手动安装指南也会出现在背景库的缺工具面板中：让 `ffmpeg.exe` 与 `ffprobe.exe` 位于同一目录或 `PATH`，或设置上述环境变量，并从 [ffmpeg.org](https://ffmpeg.org/download.html) 获取 FFmpeg 与构建说明。

保存前会检查 `ffmpeg.exe` 与 `ffprobe.exe` 存在且可运行；无效路径会返回错误，不会替换此前保存的有效选择。清除手动路径会移除 `<dataDir>/tools.json` 中的选择并按解析顺序重新检测；它不会删除托管下载的文件，若环境变量仍生效则继续优先。下载安装或保存路径成功后，可见状态会立即更新，无需重开设置页或背景库即可继续添加新素材。

## 安装

### DSH Web（`web` profile）

在安装并登录过 DSH 的机器上，从 npm 安装或升级：

```powershell
dsh plugin --profile web add dsh-terminal-beautify@1.6.0
```

`add` 会把该 profile 的依赖更新到指定版本；从 1.4.x 升级到 1.6.0 同样执行这一条即可，无需先卸载。安装或升级后在插件管理页确认 **dsh-terminal-beautify** 显示为 1.6.0 且已启用；如界面没立即出现，刷新页面或重启 `dsh web`。其他非 desktop profile 把 `web` 换成对应名称（可视化背景库只存在于带 Web 客户端的 profile）。

> 省略 `@1.6.0` 会读取 npm 的 `latest`；需要固定版本时请写明版本号。

Web 升级沿用原数据：本机背景库、手动选择的 FFmpeg 路径与托管下载的 FFmpeg 都保存在原数据目录，美化开关仍使用浏览器来源的 `localStorage` 键 `dsh-terminal-ambience:beautify`，均无需重新导入或重新设置。

### DSH Desktop（`desktop` profile）

桌面端由 DeepSeek Harness 桌面应用独占管理 `desktop` profile；随应用提供的 `dsh` CLI 不能用于 `--profile desktop`（会提示 `profile "desktop" is managed exclusively by the Electron application`）。请在桌面应用界面中安装、升级或迁移：

1. 打开 DeepSeek Harness 桌面应用，进入 **「插件」** 页。
2. 若仍装有旧包 `dsh-terminal-ambience` 或同名旧版 `dsh-terminal-beautify`（如 1.4.x），先在插件详情页移除它。桌面插件管理器不支持对第三方插件同名覆盖安装；不要同时启用两个插件。
3. 在安装来源中添加 **`dsh-terminal-beautify@1.6.0`**（npm 包、Git 仓库/本地目录或发布 tarball 均可）。
4. 安装完成后，如插件显示为已关闭，点击「立即启用」；确认 **dsh-terminal-beautify** 显示为 1.6.0 且「运行中」。如界面没有立即出现，刷新或重启桌面应用。
5. 打开右侧终端即可看到当前背景；在「设置 → 终端美化」中可更换背景、查看或准备媒体工具。

桌面端同样沿用已有数据与偏好：在 Desktop profile 内移除旧包、移除 1.4.x 后重装 1.6.0，都不会改动本机 `terminal-ambience` 数据目录（已上传的背景库、`tools.json` 中的手动 FFmpeg 路径与 `tools/ffmpeg/...` 下的托管 FFmpeg 都保留），美化开关偏好仍保存在桌面渲染层来源 `dsh-app://app` 的 `localStorage` 键 `dsh-terminal-ambience:beautify`，无需重新导入或重新安装 FFmpeg。Web 与 Desktop 的美化开关分别保存在各自渲染层来源的 `localStorage` 中，默认不互通；背景库与 FFmpeg 数据按「存储与隐私」的数据目录解析，常规桌面启动与 Web 回退目录都落在 `<DSH_HOME 或 ~\.dsh>\terminal-ambience`，因此通常指向同一份背景库。

### 从 GitHub 源码安装（Web / 其他非 desktop profile）

```powershell
git clone https://github.com/tkochj/dsh-terminal-beautify.git
dsh plugin --profile web add link:E:\path\to\dsh-terminal-beautify
```

也可以打开 DSH 的 **插件** 页，在安装来源中填入本地目录 / Git URL。桌面端同样在桌面应用的「插件」页选择来源。源码改动后需要重启或刷新让新前端生效。

### 从发布 tarball 安装（Web / 其他非 desktop profile）

GitHub Releases 和 npm pack 都提供 `dsh-terminal-beautify-1.6.0.tgz`。在 DSH 插件管理器中选择该 tarball 安装，或：

```powershell
dsh plugin --profile web add E:\downloads\dsh-terminal-beautify-1.6.0.tgz
```

桌面端请在桌面应用「插件」页的安装来源中选择该 tarball。

### 从旧包迁移

旧包 `dsh-terminal-ambience` 已废弃，不再接收更新。请先在插件管理页（桌面端为桌面应用的「插件」页）移除旧插件，再按上面的步骤安装 `dsh-terminal-beautify@1.6.0`，不要同时启用两者。Web 端对应的命令行顺序为：

```powershell
dsh plugin --profile web remove dsh-terminal-ambience
dsh plugin --profile web add dsh-terminal-beautify@1.6.0
```

已上传的背景库、已选的 FFmpeg 路径（`<dataDir>/tools.json`）、托管 FFmpeg 与美化偏好沿用原来的本机存储位置与键名，切换后无需重新导入或重新设置；不同 `DSH_HOME` / profile 环境各自解析自己的数据目录（见「存储与隐私」）。

## 首次使用

1. 启动 DSH Web 或 DSH Desktop，打开右侧侧边栏的 **终端（pwsh / bash）**；默认背景应显示内置的 **初音未来 · 海边** 动态壁纸，无需 FFmpeg。
2. 打开左侧边栏底部的 **设置**，选择 **终端美化**，即可看到美化、动态背景、氛围背景控件以及媒体工具区域。
3. 想换壁纸时点 **更换背景**：设置面板关闭，终端背景库打开；选择「添加视频 / 图片」或直接拖文件进面板，也可以点其他卡片切换。若尚未准备好 FFmpeg，背景库内会直接显示安装引导。

在右侧栏再开一个终端标签、把两个终端分屏，或让 Agent 通过终端工具自动打开终端时，每个可见窗格都会显示同一份当前背景；详情见下节。

## 多终端、标签与分屏

DSH 的右侧栏可以同时显示多个终端：最多两个水平停靠的分屏窗格，另可叠加多个浮动终端；Agent 通过终端工具启动的终端也会自动打开为终端标签。插件对每个当前真正可见的终端分别挂载背景层，它们共用同一份背景与同一个背景库：

- **标签、分屏与浮动窗格**：未选中的终端标签会卸载其 xterm 正文，被选中且前台显示时自动获得当前背景；分屏中的每个可见终端、以及可见的浮动终端各有一份背景层，但不会叠加重复的背景。会话恢复失败时显示的空态占位标签（`missingTerminal`，没有 xterm）不会挂载背景，也不计入可用终端。
- **右侧栏折叠后**：被折叠隐藏的停靠终端不再渲染背景层，也不再计入设置页的可用终端；仍可见的浮动终端继续渲染背景。若折叠后没有任何可见终端，或终端未打开，设置中的「动态背景」「更换背景」会禁用并说明原因。重新展开后终端会重新挂载并读取当前背景。
- **一个共享背景库**：所有可见终端读取同一个 Host 侧当前背景与同一个背景库。在同一 DSH 窗口内，任一可见窗格切换、上传或删除背景成功后，其他可见终端会立即同步为新背景，无需刷新页面、切换焦点或等待重新打开终端。不同窗口或浏览器标签页之间不保证实时推送；新挂载或重新聚焦的终端会读取 Host 保存的当前背景。
- **只由活动窗格打开库**：在「设置 → 终端美化」点「更换背景」时，只由一个可见窗格打开共享背景库，不会为每个窗格叠加多个对话框或重复的 Escape 处理。活动窗格依次取：包含当前键盘焦点的终端 → 被 dockkit 标记为活动（`data-dockkit-pane-active` / `data-dockkit-float-active`）的窗格 → 首个可见终端。关闭库后焦点回到仍存在的原触发控件，否则回到打开库的终端输入区域。
- **打开库时全部暂停**：任一可见窗格打开背景库期间，所有可见终端的背景视频都会暂停；关闭后恢复。设置页的「暂停氛围 / 播放氛围」是当前窗口内所有可见终端共享的选择：新开终端、切换标签、折叠右侧栏再展开，以及关闭再开启美化后都会沿用；切换、上传或删除背景时也保持当前的暂停 / 播放选择。美化开关同样对所有可见终端生效，并保存在当前渲染层的 `localStorage` 中。
- **Agent 与子代理**：Agent 通过 terminal 工具启动的终端会自动打开为终端标签，只要可见就与其他终端一样显示背景、参与同步与暂停。子代理旁聊（`subagentchat`）和 Agent Team 面板本身不是终端，不会挂背景；它们占用右栏窗格不会改变已有终端的背景逻辑。

## 设置 → 终端美化

页面保留原有控件，并新增媒体工具区域：

- **美化**：`role="switch"`，默认开，显示「美化：开 / 美化：关」。关闭会关闭已打开的背景库、卸载所有可见终端的背景层与美化样式，恢复宿主原始终端外观；偏好保存在当前渲染层来源的 `localStorage`：`dsh-terminal-ambience:beautify`（`'on'` / `'off'`）。
- **智能文字对比度（实验）**：`role="switch"`，美化开启时默认开。默认正文按每一行背后实际显示的亮度选浅色或深色，并加反差描边；优先使用 xterm 的 DOM 行渲染，不重写 ANSI / truecolor 前景色。偏好键 `dsh-terminal-ambience:adaptive-text`（`'off'` 关闭；缺失或损坏时按开处理）。关闭后卸载自适应样式，壁纸亮度也回到原版中点。
- **跟随壁纸配色（实验）**：从整张海报提取稳定主色与辅色（不随视频逐帧跳变），为默认文字、光标填充、选中文本选区染色；需同时开启美化与智能文字对比度，依赖关闭时禁用并说明原因。偏好键 `dsh-terminal-ambience:wallpaper-palette`（`'off'` 关闭，默认开）。
- **壁纸亮度**：仅在美化与智能文字对比度都开启时可用；`0–100` 共 21 档，默认 `50` 为「原版亮度」（原 1.5.0 滤镜 + 遮罩不透明度 1），`< 50` 继续压暗介质亮度，`> 50` 逐步降低遮罩不透明度直至露出滤镜后的原图。拖动时默认文字明暗、配色与选区按所选显示亮度重算；禁用时显示“先开启美化”或“先开启智能文字对比度”。偏好键 `dsh-terminal-ambience:wallpaper-brightness`（字符串档位，异常/缺失回退 `50`）。
- **动态背景**：仅在「美化已开启 + 至少一个可见终端 + 当前背景为可播放视频」时可用，按钮在「暂停氛围 / 播放氛围」间切换，命令作用于当前所有可见终端。说明文字按实际播放状态更新：播放中、已暂停、部分窗格正在播放而其他窗格不可用或仍在加载等。静态图片、读取中、加载失败或没有可见终端时禁用，并直接说明原因。
- **氛围背景**：点「更换背景」会先关闭设置，再由活动可见终端打开共享的全屏背景库模态层；多终端时只打开一份。美化关闭或没有可见终端时按钮禁用。
- **媒体工具（1.4.0）**：查看 FFmpeg 是否可用、当前来源及解析到的 `ffmpeg.exe` / `ffprobe.exe` 路径；Windows x64 可在此一键下载；也可粘贴已安装的 `ffmpeg.exe` 路径或其 `bin` 目录并保存，或清除已保存的手动路径以恢复自动检测。下载、保存、清除与失败结果均以中 / 英文提示反馈；成功后可见状态立即更新，无需重开设置页。

媒体工具区域只影响新素材上传；上述核心控件与其状态不依赖 FFmpeg。

播放/暂停只控制背景视频，不会向终端输入任何按键。暂停 / 播放选择保存在当前窗口的共享会话内存中，由所有可见终端共享并继承：新开终端、切换标签、折叠后重新展开，以及关闭再开启美化后都保持该选择；切换背景不会把它重置为播放。它不是持久化偏好，不写入 `localStorage`：刷新或重新打开页面后重置，系统开启「减少动态效果」时默认显示静态海报且不预加载视频，点「播放氛围」才加载播放。背景库打开期间所有可见终端的背景视频都会暂停，关闭后恢复此前的播放 / 暂停选择；关闭后焦点回到仍存在的触发控件，否则回到打开库的终端输入区域。

## 终端背景库

同一个 DSH 窗口内的所有可见终端共用一个背景库：库只由活动窗格打开一次，打开期间所有可见终端的背景视频暂停，关闭后恢复；在库中切换、上传或删除成功后，其他可见终端立即同步显示新背景，并保持当前的暂停 / 播放选择。背景库按 DSH 的 `--dsh-frame-overlay-top` / `--dsh-frame-chrome-top` 安全区变量留出顶部空间，桌面窗口标题栏不会遮住面板。

- **缺少工具时的内联引导**：FFmpeg 未就绪时，面板内会说明只有添加新素材需要 FFmpeg、内置初音壁纸仍可使用，并提供：可用时的一键下载；手动安装指南（`ffmpeg.exe` 与 `ffprobe.exe` 同目录或 `PATH`、`DSH_TERMINAL_AMBIENCE_FFMPEG` 环境变量、[ffmpeg.org](https://ffmpeg.org/download.html) 链接）；以及已安装路径输入和保存。工具不可用或下载安装进行中时，**添加视频 / 图片**按钮与拖放新文件都会被禁用，不会开始新上传；下载或保存路径成功后状态立即更新，无需重开背景库即可继续添加。失败后引导仍可使用并显示错误。
- 只使用本机数据；上传的视频会转成静音循环壁纸。
- 工具就绪后，支持 **添加视频 / 图片** 选择（可多选）或直接拖放到面板；两者共用同一上传流程并显示上传 / 处理进度；上传成功后自动应用最后一个成功项。
- 点任意卡片立即切换；「使用中」标记当前项，其他可见终端也会立即同步为新背景，暂停 / 播放选择保持不变。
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
- 上传文件先流式写入临时目录，经 `ffprobe.exe` 校验、FFmpeg 转换完成并写入最终目录后才成为当前背景；失败会清理临时文件并返回可读错误。这些处理要求 `ffmpeg.exe` 与 `ffprobe.exe` 已就绪。

## 存储与隐私

- 数据目录解析（Web 与 Desktop 相同）：`DSH_TERMINAL_AMBIENCE_DATA_DIR` → `<DSH_PROFILE_DIR>\terminal-ambience`（若运行环境提供 profile 目录）→ `<DSH_HOME 或 ~\.dsh>\terminal-ambience`。桌面 Host 本身不设置 `DSH_PROFILE_DIR`，常规从桌面应用启动时与 Web 的回退目录相同，因此通常访问同一份背景库、`tools.json` 与托管 FFmpeg；若运行环境（例如从注入了该变量的 shell 或开发启动）提供 profile 目录，则使用其中各自的 `terminal-ambience`。需要显式共用同一数据目录时可设置 `DSH_TERMINAL_AMBIENCE_DATA_DIR`。
- `library.json` 保存当前选中项与自定义素材元数据；`items/<id>/` 保存处理后的 `poster.webp` 与可选 `ambience.mp4`；`uploads/`、`staging/` 为临时处理区。
- 手动选择的 FFmpeg 路径保存在 `<dataDir>/tools.json`；通过一键下载托管安装的 `ffmpeg.exe` 与 `ffprobe.exe` 位于 `<dataDir>/tools/ffmpeg/...`。托管 FFmpeg 只存在于本机 DSH 数据目录，不写入插件安装目录、代码仓库或 npm 包，也不会加入 `PATH`；下载归档与暂存内容会被清理，只有用户点击下载时才会联网获取。
- 自定义素材与媒体工具不会写进插件安装目录，也不会随 npm 包或 Git 仓库发布；自定义素材不会因卸载、重装、升级插件而删除。包内媒体素材只有只读的内置初音素材，不包含任何 FFmpeg 二进制。
- 网络接口位于同源 `/terminal-ambience/api` 与 `/terminal-ambience/media`；Web 下继承 DSH WebServer 登录校验，并校验方法、路径和大小。Desktop 下页面来源为 `dsh-app://app`，由 Electron 主进程把这两个前缀的根相对请求连同桌面会话凭据转发给本机 Host（保留 Range 与流式响应），Host 仍按 required 鉴权，客户端不读取凭据 cookie。媒体工具的状态、安装、选择与清除接口位于同一 `/terminal-ambience/api` 鉴权范围内。匿名请求不能读取或修改你的库、工具状态或路径。
- 没有遥测、远程同步或第三方素材上传；美化偏好只保存在当前渲染层的 `localStorage`（Web 为浏览器来源；Desktop 为 `dsh-app://app` 来源、使用桌面应用默认的持久化 session，二者互不相通）。用户点击一键下载时由本机 Host 访问固定 FFmpeg 构建地址并校验，渲染层不会直接下载或执行该第三方二进制。智能文字对比度、壁纸配色与壁纸亮度同样只写入当前渲染层来源的 `localStorage`（键见「设置 → 终端美化」），不进入 Host 数据目录或网络请求；存储不可用时读取回退默认值并继续工作，只是刷新后无法保留改动。

## 兼容性与限制

- 为兼容已有安装，内部接口前缀 `/terminal-ambience/*`、环境变量 `DSH_TERMINAL_AMBIENCE_*`、本机数据目录名 `terminal-ambience` 与浏览器偏好键 `dsh-terminal-ambience:beautify` 保留旧标识；它们属于内部实现，不是当前的 npm 包名或仓库名。根相对 URL 在 Web 与 Desktop 共用，Desktop 经 `dsh-app://app` 同源协议转发。
- 终端美化通过 portal 在 `section[data-sidebar-terminal]` 内叠加背景层，不修改 xterm 自身节点；设置页使用 `settings.section` 槽，背景库使用 body 级固定模态层。1.5.0 的验证范围为 DSH Web `0.4.0-alpha.1` 与 DSH Desktop `0.3.0-rc.5`（1.4.x 曾在 DSH `0.3.0-rc.4` 上验证）。1.6.0 新增的客户端功能已在 DSH Web `0.4.0-alpha.1` 真机验证（原版亮度智能字体、ANSI 输出、亮度滑块三档与刷新持久化）；DSH Desktop `0.3.0-rc.5` 尚未对 1.6.0 新增功能重新做实机验收。多终端可见性还依赖 `[data-sidebar-terminal]` 正文、dockkit 活动标记 `[data-dockkit-pane-active]` / `[data-dockkit-float-active]`、隐藏相关属性（`hidden`、`aria-hidden`、`inert`、`data-sidebar-right-open`）与右侧面板的 `transitionend` / `transitioncancel` 事件；这些是宿主未公开的 DOM 约定，DSH 升级后若更改可能需要同步更新选择器并重新回归。
- 所有可见终端（最多两个水平停靠的分屏窗格，另可叠加多个浮动终端）共用同一份当前背景、同一个背景库与同一套美化 / 播放设置，不能为不同窗格各自选择不同背景。背景 / 背景库变更在同一 DSH 窗口内的可见终端之间即时同步；不同窗口或浏览器标签页之间不保证实时推送，重新挂载或聚焦后读取 Host 保存的当前背景。
- 折叠右侧栏只隐藏停靠窗格；仍可见的浮动终端继续渲染背景并计入可用终端。终端标签没有 xterm 正文时（例如会话恢复失败的空态占位 `missingTerminal`）不会挂载背景，也不计入可用终端。
- 「暂停氛围 / 播放氛围」是当前窗口内可见终端共享的会话内存状态（不写入 `localStorage`）：新开终端、切换标签、折叠再展开、关闭再开美化后都沿用，切换背景也保持当前选择；刷新或重新打开页面后重置，初始按系统「减少动态效果」偏好决定是否自动播放。不同窗口 / 浏览器标签页各自独立。美化开关会持久化并在所有终端间共享。
- 界面文案提供中文与英文；DSH 的其他内置界面语言（ja、es、fr、de、ru、pt）自动回退到英文，不会显示原始文案 key。
- 背景库是全视口 `role="dialog" aria-modal="true"` 对话框：打开时聚焦关闭按钮、`Esc` 关闭，并在关闭后把焦点还给仍存在的触发控件或终端输入区；它没有自行实现完整的 Tab 循环焦点陷阱，键盘 Tab 可能移动到对话框外。DSH 原生 Settings 仍使用宿主自己的模态焦点管理。
- DSH Desktop 的 `dsh-app://app` 转发、Host 路由、slots、终端 DOM 与 localStorage / 数据目录已按 0.3.0-rc.5 核对，桌面运行时确认插件已加载启用、插件页显示 1.5.0 运行中，两个插件路由已注册且鉴权生效（未带凭据返回 401，未知路径返回 404）；但带桌面会话的媒体/API 响应尚未实测，通过自定义协议的 XHR 上传（含进度）与视频 Range 流式播放也未在真实桌面窗口内端到端实测（转发实现保留请求体、Range 与流式响应），桌面端 FFmpeg 下载与素材处理也尚未在该环境点测。自动化测试主要覆盖 Host 路由、素材处理与客户端合约 / 行为；升级后仍建议在真实浏览器与桌面窗口按上述范围回归。
- **智能文字对比度、壁纸配色与亮度调节仍为实验性增强。** 取色与逐行着色依赖 xterm DOM 渲染器的 `.xterm-rows > div`、`.xterm-decoration-top` 选中标记与 DSH 的光标 CSS 变量；这些是宿主未公开的内部实现，DSH 或 xterm 升级后可能失效。色调按整行矩形平均而不是逐字形采样，明暗交错或渐变剧烈的壁纸上个别文字可能局部对比不足；细微反色需候选连续保持 500ms 才切换，更明显的变化会立即切换。
- **亮壁纸上的 ANSI 颜色仍是取舍。** 插件保留 xterm 的 ANSI / truecolor 前景色，只在彩色字上加高反差描边；xterm 的 `minimumContrastRatio` 针对主题底色而非壁纸取样计算。默认「原版亮度」的压暗滤镜与遮罩可让彩色输出保持清晰，把亮度调高后亮绿、亮黄、亮蓝、亮青、亮粉、亮白等颜色在浅色区域可能发虚，不能保证 4.5:1。壁纸配色只替换光标填充的首选色，保留 DSH 在闪烁灭相使用的单元格前景/背景；在亮色 ANSI 背景上的实心光标可能仍不如宿主按格计算的回退色醒目。
- 背景始终全幅 `cover`；极端瘦高或宽扁的窗格可能裁掉素材更多边缘，这是保持原版铺满观感的取舍。
- 上传视频不支持原声、GIF 动画不保留；未遍历所有编解码格式，损坏/异常文件会返回错误提示。
- 一键下载目前仅支持 Windows x64；其他平台需手动安装并指定路径。下载依赖网络与 gyan.dev 的可访问性；校验、压缩包或安装失败时会返回错误，保留原有可用工具。

## 架构与关键文件

- **Host 入口** `index.js`：注入 DSH `webServer`，在插件生命周期内创建一个与背景库共用数据目录的媒体工具管理器；注册 `/terminal-ambience/api`（library / upload / select / delete，以及工具状态、安装、选择和清除路由）与 `/terminal-ambience/media`（manifest、当前背景、缩略图）路由，支持 GET/HEAD/Range 与 structured error codes。同一套 Host 路由同时服务 Web 与 Desktop（Desktop 的根相对请求经 `dsh-app://app` 转发并附带桌面会话凭据）。
- **媒体工具域** `media-tools.js`（1.4.0 新增）：解析工具（环境变量 → 手动选择 → 系统发现 → 托管安装 → 不可用）；校验、持久化及清除用户选择；Windows x64 可选托管下载（固定构建、SHA-256、暂存解压、原子发布、失败清理）；不导入浏览器代码。
- **媒体域** `media-library.js`：闭包 store；`library.json` 原子写入；上传、校验、FFmpeg 转码、原子提交；接收媒体工具管理器并保留显式工具路径覆盖用于测试；只读内置兜底。
- **浏览器半侧** `client.js`：`shell.overlay` 用 MutationObserver 观察隐藏相关属性并监听右侧面板过渡事件，跟踪每个真正可见且有 `.xterm` 的 `[data-sidebar-terminal]`；每个可见终端挂一个 `AmbienceSurface` 管理渲染和播放，`settings.section` 提供控制面板与媒体工具区域。各终端通过模块级 payload 总线同步背景 / 库变化，通过窗口级共享播放偏好继承暂停 / 播放选择；设置页通过轻量指令事件控制可见终端，并按实际播放的可见终端聚合状态（支持部分窗格播放提示）。背景库模态层使用 `--dsh-frame-overlay-top` / `--dsh-frame-chrome-top` 安全区适配桌面标题栏，缺少工具时提供内联引导与上传门控；只调用同源 JSON API，不在客户端下载或执行第三方二进制。

  1.6.0 在同一客户端内新增轻量取色管线：`AmbienceSurface` 用 48×64 离屏 Canvas 采样当前海报或视频帧，结合亮度偏好的显示亮度模型，按整行选择浅色/深色基调并写入 xterm 行的 CSS 自定义属性与反差描边；壁纸配色从整张海报的色相直方图提取稳定主色/辅色；壁纸亮度通过 `--dsh-ta-scrim-opacity` 与 `--dsh-ta-media-brightness` 驱动原版滤镜/遮罩，三项偏好分别存于 `localStorage`，不增加 Host 路由、网络请求或依赖。

**包内关键文件**：`index.js`、`media-tools.js`、`media-library.js`、`client.js`、`cordis.patch.yml`、`locale/`、`icon.svg`、`assets/ambience.mp4`、`assets/poster.webp`，以及 README、CHANGELOG、NOTICE、LICENSE 等项目文档。`ffmpeg.exe`、`ffprobe.exe` 及 FFmpeg 压缩包均不在包内。

更多设计说明见源码注释及本 README；变更记录见 [CHANGELOG.md](CHANGELOG.md)。

## 开发与测试

```powershell
git clone https://github.com/tkochj/dsh-terminal-beautify.git
cd dsh-terminal-beautify
npm run check
npm test
npm pack --pack-destination .\release
```

`npm run check` 检查 `index.js`、`client.js`、`media-library.js`、`media-tools.js` 四个运行时文件的语法。测试使用 Node 内置 `node:test`，不需要安装任何 npm 依赖。1.4.0 的既有套件在原有 31 项测试（Host 路由/缓存/Range/安全、图片模式、真实 HTTP 上传-选择-删除闭环、真实 FFmpeg 素材处理、客户端合约、客户端行为与状态映射）基础上，新增媒体工具后端与客户端测试（解析优先级与来源；手动路径校验、保存、替换、清除以及无效路径保留旧选择；下载成功、校验失败、压缩包或解压失败时的清理与旧工具保留；工具路由与状态合约；设置页/背景库状态、引导、不可用或下载中禁用上传、成功后即时恢复），全量共 **63 项**测试（Host 8、图片模式 1、API 6、素材库 6、媒体工具 18、客户端合约 12、客户端行为 12），全部通过。新增工具测试不需要外网，使用模拟下载提供方；涉及真实 FFmpeg 素材处理与真实 HTTP 上传的测试按环境前置条件运行（缺少可用 FFmpeg 时显式跳过），且只使用临时数据目录，不会改动真实背景库。

1.5.0 在此基础上新增多终端与桌面兼容回归测试，覆盖：客户端工厂只依赖宿主提供的 `react` / `react-dom`；`isVisibleTerminalTarget` 对 `missingTerminal` 占位、断开节点、无布局节点、`visibility:hidden` 祖先的过滤以及 `checkVisibility` / 计算样式回退；`scanTargets` 的文档顺序与缺少 `document` 时的容错；`chooseAmbienceTarget` 的焦点 → dockkit 活动标记 → 首个可见终端优先级；背景 / 背景库 payload 总线只转发给其他 surface、忽略空 payload 并可取消订阅；折叠侧栏时的属性观察、重扫合并、`transitionend` / `transitioncancel` 监听与清理；窗口级暂停 / 播放偏好（三态、只在真实变化时通知、后续挂载继承）；多终端播放 / 失败 / 加载 / 图片状态聚合、仅活动可见 surface 响应打开库命令、任一窗格打开库时所有可见终端暂停、实际播放状态与部分窗格播放文案；以及桌面兼容契约（`web` 客户端平台、同源相对路由、`engines.dsh` 对 `0.3.0-rc.5` 与 `0.4.0-alpha.1` 的覆盖，运行时源码不含硬编码回环地址、渲染层 origin 或 Electron API 依赖）。新增客户端与桌面契约测试不需要外网；1.5.0 全量共 **84 项**测试（Host 8、图片模式 1、API 6、素材库 6、媒体工具 18、客户端合约 13、客户端行为 27、桌面兼容 5），全部通过。`npm test` 还会执行 4 个 `node --check` 语法检查与 `package-check`，它们不计入这 84 项用例。其中针对纯函数（可见性过滤、目标选择、payload 总线、共享暂停偏好、状态聚合与映射）的用例执行实际断言；针对 DOM 观察器 / React 生命周期、`transitionend` 清理、只开一个背景库及暂停 / 播放动作、CSS 安全区与桌面打包的条目是源码 / 合约 / 静态断言，并不执行真实浏览器或 Electron 渲染。

1.6.0 新增 `test/adaptive.test.mjs`（6 项）并为亮度控制和光标行为更新旧 CSS 契约：验证 21 个亮度档位的单调性与默认中点（显示亮度因子 .15、遮罩 1、介质滤镜倍率 1），最亮与最暗边界，`localStorage` 缺失/损坏回退、档位归一化与自定义事件 detail，原版滤镜/遮罩仍存在，默认渲染不写出 DSH 的闪烁单元格前景/背景变量，色相提取与壁纸配色前景/选区角色，默认亮度选浅色着色文字而最亮端选深色调文字，以及细微反色候选须持续 500ms（更明显变化即时切换、回到原色调会清除候选）。1.6.0 全量共 **90 项**测试（Host 8、图片模式 1、API 6、素材库 6、媒体工具 18、客户端合约 13、客户端行为 27、桌面兼容 5、自适应 6），全部通过；另有 4 个语法检查与 `package-check`。真实 DSH Web 的亮度三档、刷新持久化、ANSI 输出与普通光标观察属于人工实机验证，不在自动套件内；光标在彩色/反显单元格上的完整闪烁相位未单独抓帧。

`npm pack` 前会自动运行 `test/package-check.mjs`，检查包名、浏览器模块 id、Cordis patch、许可证/仓库字段、tarball 文件清单以及内置 Miku 视频/海报的完整性。发布文件清单不包含任何 FFmpeg 二进制或压缩包；`release/` 和 `*.tgz` 被 `.gitignore` 忽略，发布包由 npm/GitHub Releases 分发。

## License

代码以 MIT License 发布，见 [LICENSE](LICENSE)。内置初音壁纸素材不自动纳入 MIT；FFmpeg 是独立第三方软件，自带其自身许可，也不属于本项目 MIT，本包不随包分发其二进制。来源、再分发提示与 FFmpeg 下载说明见 [NOTICE.md](NOTICE.md)。
