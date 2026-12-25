[English](README.en.md) | **中文**

# 终端美化

**终端美化**为 [DeepSeek Harness](https://github.com/deepseek-ai)（dsh）右侧终端增加会动的壁纸，并内置一个完全自助的**终端背景库**。**首次安装的默认壁纸就是内置的初音未来《海边》**，不需要准备任何素材或运行额外命令。

Terminal beautification for the DeepSeek Harness terminal, featuring a bundled default Miku wallpaper, a private video and picture backdrop library, in-Settings controls, and optional on-demand FFmpeg setup for adding new media.

`dsh-terminal-beautify@1.4.1` · DSH Web · 核心包约 1.7 MB，不内置 FFmpeg · MIT（代码）· 详见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE.md)

## 特性

- **默认即是初音未来**：包内附带 `assets/ambience.mp4` 与 `assets/poster.webp`，新环境首次打开右侧终端即可看到 Miku 动态壁纸，无需 FFmpeg，也不会上传任何文件。
- **原版全幅观感**：背景在所有窗格宽度下按 `cover` 铺满终端，不留横向小画面、上下黑边或额外工具栏。
- **控制收进设置**：在「设置 → 终端美化」里开关美化、暂停/播放动态背景、更换背景，并查看或准备 FFmpeg 媒体工具；终端里没有悬浮工具条。
- **私人终端背景库**：点击或拖拽添加自己的视频、图片（可多选），上传/处理进度实时显示，成功后立即应用。缺少 FFmpeg 时，背景库直接给出内联引导；工具未就绪或下载安装期间不会开始新上传，成功后无需重开即可继续添加。
- **一键切换、两段确认删除**：自定义背景可切换、删除；内置初音素材只读保护。
- **按需 FFmpeg，不随包分发**：FFmpeg 只在添加新素材时需要；默认初音壁纸、播放/暂停、美化开关以及切换已有背景都无需 FFmpeg。Windows x64 可在界面一键下载、校验并安装固定的 FFmpeg 9.0.2 essentials 构建；也可手动指定已安装的 `ffmpeg.exe` 或所在目录。FFmpeg 是独立第三方软件，自带其自身许可，不属于本项目 MIT。
- **本机存储**：上传素材、手动选择的工具路径和按需下载的 FFmpeg 只保存在本机 DSH 数据目录，不写入插件安装目录，也不会随 npm 包或 Git 仓库发布。
- **本地化与可访问性**：中 / 英文界面；原有设置控件保持原生 button / switch 语义、键盘焦点反馈与禁用原因；媒体工具状态、错误和进行中状态同样提供双语提示；支持 `prefers-reduced-motion`。

## 环境要求

| 项目 | 要求 |
| --- | --- |
| DSH | Web profile；本发布在 DSH `0.3.0-rc.4` 实测，`engines.dsh = >=0.3.0-rc.4` |
| Node.js | 22 或更新版本（Host 半侧） |
| 浏览器 | 支持 container queries 的现代浏览器（Web GUI） |
| `ffmpeg.exe` / `ffprobe.exe` | **可选，仅添加新素材时需要**；播放内置初音壁纸、暂停/播放、开关美化、切换已有背景都不需要。Windows x64 支持一键下载；其他平台可手动安装并指定路径。 |
| 平台 | 已在 Windows 上完整实测；内置一键下载仅支持 Windows x64。代码使用跨平台 Node API，其他平台可手动安装 FFmpeg 并指定路径，但未逐一实机验证。 |
| 包体积 | 核心 npm 包约 1.7 MB，不包含 FFmpeg 二进制或压缩包。 |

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

### 从 npm 安装（推荐）

在安装并登录过 DSH 的机器上：

```powershell
dsh plugin --profile web add dsh-terminal-beautify
```

安装后在插件管理页确认 **dsh-terminal-beautify** 已启用；如界面没立即出现，刷新页面或重启 `dsh web`。其他 profile 把 `web` 换成对应名称（可视化背景库只存在于带 Web 客户端的 profile）。

> 上面命令读取 npm 的 `latest`。需要固定版本时可写 `dsh-terminal-beautify@1.4.1`。

### 从 GitHub 源码安装

```powershell
git clone https://github.com/tkochj/dsh-terminal-beautify.git
dsh plugin --profile web add link:E:\path\to\dsh-terminal-beautify
```

或者打开 DSH **插件** 页，在安装来源中填入本地目录 / Git URL。源码改动后需要重启或刷新让新前端生效。

### 从发布 tarball 安装

GitHub Releases 和 npm pack 都提供 `dsh-terminal-beautify-1.4.1.tgz`。在 DSH 插件管理器中选择该 tarball 安装，或：

```powershell
dsh plugin --profile web add E:\downloads\dsh-terminal-beautify-1.4.1.tgz
```

### 从旧包迁移

旧包 `dsh-terminal-ambience` 已废弃，不再接收更新。请先在 DSH 的插件管理页移除旧插件，再按上面的步骤安装 `dsh-terminal-beautify`，不要同时启用两者。已上传的背景库、已选的 FFmpeg 路径与美化偏好沿用原来的本机存储位置，切换后无需重新导入或重新设置。

## 首次使用

1. 启动 DSH Web，打开右侧侧边栏的 **终端（pwsh / bash）**；默认背景应显示内置的 **初音未来 · 海边** 动态壁纸，无需 FFmpeg。
2. 打开左侧边栏底部的 **设置**，选择 **终端美化**，即可看到原有的美化、动态背景、氛围背景控件，以及新增的媒体工具区域。
3. 想换壁纸时点 **更换背景**：设置面板关闭，终端背景库打开；选择「添加视频 / 图片」或直接拖文件进面板，也可以点其他卡片切换。若尚未准备好 FFmpeg，背景库内会直接显示安装引导。

## 设置 → 终端美化

页面保留原有控件，并新增媒体工具区域：

- **美化**：`role="switch"`，默认开，显示「美化：开 / 美化：关」。关闭会卸载终端背景层与美化样式，恢复宿主原始终端外观；偏好保存在当前浏览器来源的 `localStorage`：`dsh-terminal-ambience:beautify`（`'on'` / `'off'`）。
- **动态背景**：仅在「美化已开启 + 右侧终端可见 + 当前为可播放视频」时可用，文案随状态在「暂停氛围 / 播放氛围」间切换。静态图片、读取中、加载失败或终端未打开时禁用，并直接说明原因。
- **氛围背景**：点「更换背景」会关闭设置并打开全屏背景库模态层。美化关闭或没有可见终端时按钮禁用。
- **媒体工具（1.4.0）**：查看 FFmpeg 是否可用、当前来源及解析到的 `ffmpeg.exe` / `ffprobe.exe` 路径；Windows x64 可在此一键下载；也可粘贴已安装的 `ffmpeg.exe` 路径或其 `bin` 目录并保存，或清除已保存的手动路径以恢复自动检测。下载、保存、清除与失败结果均以中 / 英文提示反馈；成功后可见状态立即更新，无需重开设置页。

媒体工具区域只影响新素材上传；上述核心控件与其状态不依赖 FFmpeg。

播放/暂停只控制背景视频，不会向终端输入任何按键。系统开启「减少动态效果」时默认显示静态海报且不预加载视频，点「播放氛围」才加载播放。背景库打开期间视频暂停，关闭后恢复；关闭后焦点回到仍存在的触发控件，否则回到终端输入区域。

## 终端背景库

- **缺少工具时的内联引导**：FFmpeg 未就绪时，面板内会说明只有添加新素材需要 FFmpeg、内置初音壁纸仍可使用，并提供：可用时的一键下载；手动安装指南（`ffmpeg.exe` 与 `ffprobe.exe` 同目录或 `PATH`、`DSH_TERMINAL_AMBIENCE_FFMPEG` 环境变量、[ffmpeg.org](https://ffmpeg.org/download.html) 链接）；以及已安装路径输入和保存。工具不可用或下载安装进行中时，**添加视频 / 图片**按钮与拖放新文件都会被禁用，不会开始新上传；下载或保存路径成功后状态立即更新，无需重开背景库即可继续添加。失败后引导仍可使用并显示错误。
- 只使用本机数据；上传的视频会转成静音循环壁纸。
- 工具就绪后，支持 **添加视频 / 图片** 选择（可多选）或直接拖放到面板；两者共用同一上传流程并显示上传 / 处理进度；上传成功后自动应用最后一个成功项。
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
- 上传文件先流式写入临时目录，经 `ffprobe.exe` 校验、FFmpeg 转换完成并写入最终目录后才成为当前背景；失败会清理临时文件并返回可读错误。这些处理要求 `ffmpeg.exe` 与 `ffprobe.exe` 已就绪。

## 存储与隐私

- 数据目录解析：`DSH_TERMINAL_AMBIENCE_DATA_DIR` → `<DSH_PROFILE_DIR>\terminal-ambience`（若运行环境提供 profile 目录）→ `<DSH_HOME 或 ~\.dsh>\terminal-ambience`。
- `library.json` 保存当前选中项与自定义素材元数据；`items/<id>/` 保存处理后的 `poster.webp` 与可选 `ambience.mp4`；`uploads/`、`staging/` 为临时处理区。
- 手动选择的 FFmpeg 路径保存在 `<dataDir>/tools.json`；通过一键下载托管安装的 `ffmpeg.exe` 与 `ffprobe.exe` 位于 `<dataDir>/tools/ffmpeg/...`。托管 FFmpeg 只存在于本机 DSH 数据目录，不写入插件安装目录、代码仓库或 npm 包，也不会加入 `PATH`；下载归档与暂存内容会被清理，只有用户点击下载时才会联网获取。
- 自定义素材与媒体工具不会写进插件安装目录，也不会随 npm 包或 Git 仓库发布；自定义素材不会因卸载、重装、升级插件而删除。包内媒体素材只有只读的内置初音素材，不包含任何 FFmpeg 二进制。
- 网络接口位于同源 `/terminal-ambience/api` 与 `/terminal-ambience/media`，继承 DSH WebServer 登录校验，并校验方法、路径和大小；媒体工具的状态、安装、选择与清除接口位于同一 `/terminal-ambience/api` 鉴权范围内。匿名请求不能读取或修改你的库、工具状态或路径。
- 没有遥测、远程同步或第三方素材上传；美化偏好只保存在当前浏览器 `localStorage`。用户点击一键下载时由本机 Host 访问固定 FFmpeg 构建地址并校验，浏览器不会直接下载或执行该第三方二进制。

## 兼容性与限制

- 为兼容已有安装，内部接口前缀 `/terminal-ambience/*`、环境变量 `DSH_TERMINAL_AMBIENCE_*`、本机数据目录名 `terminal-ambience` 与浏览器偏好键 `dsh-terminal-ambience:beautify` 保留旧标识；它们属于内部实现，不是当前的 npm 包名或仓库名。
- 终端美化通过 portal 在 `section[data-sidebar-terminal]` 内叠加背景层，不修改 xterm 自身节点；设置页使用 `settings.section` 槽，背景库使用 body 级固定模态层。这些依赖在 DSH `0.3.0-rc.4` 上验证；升级 DSH 大版本后建议重新回归。
- 背景始终全幅 `cover`；极端瘦高或宽扁的窗格可能裁掉素材更多边缘，这是保持原版铺满观感的取舍。
- 上传视频不支持原声、GIF 动画不保留；未遍历所有编解码格式，损坏/异常文件会返回错误提示。
- 一键下载目前仅支持 Windows x64；其他平台需手动安装并指定路径。下载依赖网络与 gyan.dev 的可访问性；校验、压缩包或安装失败时会返回错误，保留原有可用工具。
- 当前设计针对一次显示一个可见右侧终端的常见布局；若未来 DSH 支持同时显示多个并排终端，控制状态会聚合，但更换背景的定位可能需要进一步选定活动终端。

## 架构与关键文件

- **Host 入口** `index.js`：注入 DSH `webServer`，在插件生命周期内创建一个与背景库共用数据目录的媒体工具管理器；注册 `/terminal-ambience/api`（library / upload / select / delete，以及工具状态、安装、选择和清除路由）与 `/terminal-ambience/media`（manifest、当前背景、缩略图）路由，支持 GET/HEAD/Range 与 structured error codes。
- **媒体工具域** `media-tools.js`（1.4.0 新增）：解析工具（环境变量 → 手动选择 → 系统发现 → 托管安装 → 不可用）；校验、持久化及清除用户选择；Windows x64 可选托管下载（固定构建、SHA-256、暂存解压、原子发布、失败清理）；不导入浏览器代码。
- **媒体域** `media-library.js`：闭包 store；`library.json` 原子写入；上传、校验、FFmpeg 转码、原子提交；接收媒体工具管理器并保留显式工具路径覆盖用于测试；只读内置兜底。
- **浏览器半侧** `client.js`：`shell.overlay` 中每个可见终端挂一个 `AmbienceSurface` 管理渲染和播放；`settings.section` 提供控制面板与媒体工具区域；背景库新增缺少工具时的引导与上传门控。它们通过轻量指令事件与实时状态快照协作，只调用同源 JSON API，不在客户端下载或执行第三方二进制。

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

`npm run check` 检查 `index.js`、`client.js`、`media-library.js`、`media-tools.js` 四个运行时文件的语法。测试使用 Node 内置 `node:test`，不需要安装任何 npm 依赖。在原有 31 项测试（Host 路由/缓存/Range/安全、图片模式、真实 HTTP 上传-选择-删除闭环、真实 FFmpeg 素材处理、客户端合约、客户端行为与状态映射）基础上，1.4.0 新增媒体工具后端与客户端测试，覆盖：解析优先级与来源；手动路径校验、保存、替换、清除以及无效路径保留旧选择；下载成功、校验失败、压缩包或解压失败时的清理与旧工具保留；工具路由与状态合约；以及设置页/背景库的状态、引导、不可用或下载中禁用上传、成功后即时恢复。1.4.0 全量共 **63 项**测试（Host 8、图片模式 1、API 6、素材库 6、媒体工具 18、客户端合约 12、客户端行为 12），全部通过。新增工具测试不需要外网，使用模拟下载提供方；原有涉及真实 FFmpeg 素材处理的测试仍调用本机 FFmpeg，且只使用临时数据目录，不会改动真实背景库。

`npm pack` 前会自动运行 `test/package-check.mjs`，检查包名、浏览器模块 id、Cordis patch、许可证/仓库字段、tarball 文件清单以及内置 Miku 视频/海报的完整性。发布文件清单不包含任何 FFmpeg 二进制或压缩包；`release/` 和 `*.tgz` 被 `.gitignore` 忽略，发布包由 npm/GitHub Releases 分发。

## License

代码以 MIT License 发布，见 [LICENSE](LICENSE)。内置初音壁纸素材不自动纳入 MIT；FFmpeg 是独立第三方软件，自带其自身许可，也不属于本项目 MIT，本包不随包分发其二进制。来源、再分发提示与 FFmpeg 下载说明见 [NOTICE.md](NOTICE.md)。
