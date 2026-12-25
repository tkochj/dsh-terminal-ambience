window.__ModuleLoader__.load({
  id: 'dsh-terminal-beautify',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
    const h = React.createElement
    const { Fragment, useCallback, useEffect, useRef, useState } = React

    const MEDIA_BASE = '/terminal-ambience/media/'
    const API_BASE = '/terminal-ambience/api'
    const NAMESPACE = 'terminalAmbience'
    const BUILTIN_ID = 'builtin-miku'

    const MESSAGES = {
      en: {
        pauseAmbience: 'Pause ambience',
        playAmbience: 'Play ambience',
        backdropUnavailable: 'Backdrop unavailable',
        manageBackdrop: 'Backdrops',
        libraryTitle: 'Terminal backdrops',
        librarySubtitle: 'Add your own video or picture. It is fitted for the terminal automatically.',
        closeLibrary: 'Close background library',
        addMedia: 'Add video or image',
        dropHint: 'or drop files here',
        acceptedHint: 'MP4 / WebM / MOV · JPG / PNG / WebP / GIF',
        limitsPrefix: 'Up to',
        secondsShort: 's',
        uploading: 'Uploading',
        processing: 'Processing',
        applying: 'Applying',
        loadingLibrary: 'Loading backdrops…',
        libraryUnavailable: 'The library is unavailable. Close and reopen this panel to retry.',
        video: 'Video',
        stillImage: 'Picture',
        builtinBadge: 'Built-in',
        inUse: 'In use',
        useBackground: 'Use this backdrop',
        deleteShort: 'Delete',
        deleteBackground: 'Delete backdrop',
        confirmDelete: 'Confirm delete',
        confirmDeleteShort: 'Confirm',
        addedAndApplied: 'Added and applied:',
        selectedApplied: 'Applied:',
        deleted: 'Deleted:',
        actionFailed: 'That did not work.',
        errorTooLarge: 'The file is larger than the upload limit.',
        errorUnsupported: 'Only common video and picture files are supported.',
        errorEmpty: 'That file is empty.',
        errorTooLong: 'The video is longer than the allowed duration.',
        errorInvalidVideo: 'This video cannot be read.',
        errorFfmpegMissing: 'FFmpeg is unavailable, so new media cannot be processed right now.',
        errorTimeout: 'Processing took too long. Try a shorter or smaller file.',
        errorProcessing: 'This file could not be processed. Try another format or file.',
        errorNetwork: 'The upload was interrupted. Please try again.',
        builtinName: 'Miku · Seaside',
        backdropFallback: 'Backdrop',
        settingsNav: 'Terminal beautification',
        settingsTitle: 'Terminal beautification',
        settingsIntro: 'Give the right-side terminal a moving or still backdrop while keeping its text clear and readable.',
        settingsBeautifyTitle: 'Beautification',
        settingsAdaptiveTitle: 'Adaptive text contrast (experimental)',
        settingsAdaptiveDesc: 'Default text adapts by row to the brightness actually shown behind it, with a subtle contrasting outline. ANSI colors stay unchanged.',
        adaptiveOn: 'Adaptive: on',
        adaptiveOff: 'Adaptive: off',
        settingsHarmonyTitle: 'Wallpaper palette (experimental)',
        settingsHarmonyDesc: 'Extracts a stable accent palette from the wallpaper to tint default text, cursor and selection. ANSI output and the monospace font stay unchanged.',
        harmonyOn: 'Palette: on', harmonyOff: 'Palette: off',
        settingsBrightnessTitle: 'Wallpaper brightness',
        settingsBrightnessDesc: 'Default matches the original 1.5.0 softness. Drag left for a darker, calmer wallpaper or right to let more artwork through; adaptive text re-checks contrast at the brightness you choose.',
        brightnessOriginal: 'Original brightness', brightnessDarker: 'Darker', brightnessBrighter: 'Brighter',
        brightnessNeedsAdaptive: 'Turn on adaptive text first',
        brightnessNeedsBeautify: 'Turn on Beautification first',
        brightnessDark: 'Darker', brightnessLight: 'Brighter',
        settingsBeautifyDesc: 'Show the ambience backdrop in the terminal. Turn it off to restore the plain terminal.',
        beautifyOn: 'Beautify: on',
        beautifyOff: 'Beautify: off',
        beautifyEnable: 'Turn beautify on',
        beautifyOffHelp: 'Turn off beautification and restore the plain terminal',
        settingsPlaybackTitle: 'Moving backdrop',
        settingsPlaybackDescPlaying: 'The moving backdrop is playing in the right-side terminal.',
        settingsPlaybackDescPaused: 'The moving backdrop is paused. Play it to continue.',
        settingsPlaybackDescImage: 'The current backdrop is a still picture, so there is nothing to pause.',
        settingsPlaybackDescNone: 'The current backdrop has no motion to pause.',
        settingsPlaybackDescLoading: 'Reading the current backdrop…',
        settingsPlaybackDescUnavailable: 'The moving backdrop could not load. Choose another backdrop.',
        settingsPlaybackDescPartial: 'The moving backdrop is playing in some terminal panes, while another pane is unavailable or still loading.',
        settingsPlaybackDescOff: 'Turn beautification on to pause or play a moving backdrop.',
        settingsPlaybackDescNoTerminal: 'Open the right-side terminal to control its moving backdrop.',
        settingsBackdropTitle: 'Ambience backdrop',
        settingsBackdropDesc: 'Closes Settings and opens the terminal library, where you can add, switch, or delete video and picture backdrops.',
        settingsBackdropDescOff: 'Turn beautification on to change the backdrop.',
        settingsBackdropDescNoTerminal: 'Open the right-side terminal, then come back here to change its backdrop.',
        settingsSavedHint: 'Changes apply immediately and are saved automatically.',
        toolsTitle: 'Media tools',
        toolsDesc: 'FFmpeg and ffprobe are only needed to add new video or picture backdrops. The built-in Miku backdrop and existing backdrops play without them.',
        toolsLoading: 'Checking FFmpeg…',
        toolsAvailable: 'FFmpeg is available',
        toolsUnavailable: 'FFmpeg is not available',
        toolsSourceLabel: 'Source',
        toolsSourceEnv: 'Environment variable',
        toolsSourceChosen: 'Manual selection',
        toolsSourceDiscovered: 'Found on this system',
        toolsSourceManaged: 'Installed by this plugin',
        toolsPathLabel: 'FFmpeg path',
        toolsInstall: 'Download and verify',
        toolsInstalling: 'Downloading and verifying FFmpeg…',
        toolsInstallHelpUnsupported: 'One-click download is not supported on this platform. Install FFmpeg yourself or enter an installed ffmpeg path below.',
        toolsInstallHelpDownload: 'One-click download is currently unavailable. Install FFmpeg yourself or enter an installed ffmpeg path below.',
        toolsPathInputLabel: 'Installed ffmpeg path',
        toolsPathPlaceholder: 'Paste ffmpeg.exe, ffmpeg, or its folder path',
        toolsPathHint: 'You can enter ffmpeg.exe, ffmpeg, or the folder that contains it. ffprobe must be installed in the same folder.',
        toolsUsePath: 'Use this path',
        toolsCheckingPath: 'Checking this ffmpeg path…',
        toolsClearPath: 'Clear manual path',
        toolsClearHelp: 'Remove the saved manual path and restore automatic detection',
        toolsClearingPath: 'Clearing the manual path…',
        toolsRetry: 'Retry',
        toolsInstalledNotice: 'FFmpeg was downloaded and verified. New uploads are now available.',
        toolsChosenNotice: 'FFmpeg path saved. New uploads are now available.',
        toolsClearedNotice: 'Manual FFmpeg path cleared. FFmpeg is now resolved automatically.',
        toolsActionFailed: 'The media tools request failed. Please try again.',
        libraryToolsTitle: 'FFmpeg is needed to add new media',
        libraryToolsDesc: 'The built-in Miku backdrop keeps playing without FFmpeg, and existing backdrops are not affected. FFmpeg and ffprobe are only used when you add new video or picture files.',
        libraryToolsManualTitle: 'Install FFmpeg manually',
        libraryToolsManualGuide: 'Install ffmpeg.exe and ffprobe.exe in the same folder, or make both available on PATH. You can also point DSH_TERMINAL_AMBIENCE_FFMPEG to ffmpeg, then enter its path below.',
        libraryToolsDownloadSite: 'Download FFmpeg from ffmpeg.org',
        errorToolsRequest: 'Could not reach the FFmpeg tools service. Check your connection and try again.',
        errorToolInstallUnavailable: 'One-click download is not available here. Install FFmpeg manually or enter an installed path.',
        errorToolDownloadFailed: 'The FFmpeg download failed. Check your connection and try again.',
        errorToolChecksumMismatch: 'The downloaded FFmpeg package failed verification and was discarded. Please try again.',
        errorToolArchiveInvalid: 'The downloaded FFmpeg package could not be read. Please try again.',
        errorToolInstallFailed: 'FFmpeg could not be installed. Please try again.',
        errorToolInstallBusy: 'An FFmpeg install is already in progress. Wait for it to finish, then try again.',
        errorToolPathInvalid: 'Enter a valid path to an installed ffmpeg.',
        errorToolNotFound: 'No ffmpeg was found at that path.',
        errorToolInvalid: 'That file did not work like a valid ffmpeg.',
        errorToolMissingFfprobe: 'ffprobe was not found beside that ffmpeg. Install both tools in the same folder.',
      },
      zh: {
        pauseAmbience: '暂停氛围',
        playAmbience: '播放氛围',
        backdropUnavailable: '动态背景不可用',
        manageBackdrop: '更换背景',
        libraryTitle: '终端背景库',
        librarySubtitle: '添加自己的视频或图片，会自动裁成适合终端的宽屏氛围画布。',
        closeLibrary: '关闭背景库',
        addMedia: '添加视频 / 图片',
        dropHint: '也可以把文件拖到这里',
        acceptedHint: 'MP4 / WebM / MOV · JPG / PNG / WebP / GIF',
        limitsPrefix: '上限',
        secondsShort: '秒',
        uploading: '正在上传',
        processing: '正在处理',
        applying: '正在切换',
        loadingLibrary: '正在读取背景库…',
        libraryUnavailable: '暂时无法读取背景库，请关闭后重新打开重试。',
        video: '视频',
        stillImage: '图片',
        builtinBadge: '内置',
        inUse: '使用中',
        useBackground: '使用此背景',
        deleteShort: '删除',
        deleteBackground: '删除背景',
        confirmDelete: '确认删除',
        confirmDeleteShort: '确认删除',
        addedAndApplied: '已添加并应用：',
        selectedApplied: '已应用：',
        deleted: '已删除：',
        actionFailed: '操作未完成。',
        errorTooLarge: '文件太大，超过上传上限。',
        errorUnsupported: '仅支持常见的视频和图片格式。',
        errorEmpty: '这个文件是空的。',
        errorTooLong: '视频时长超过上限。',
        errorInvalidVideo: '这个视频无法读取。',
        errorFfmpegMissing: '找不到 FFmpeg，暂时无法处理新素材。',
        errorTimeout: '处理超时，请尝试更短或更小的文件。',
        errorProcessing: '这个文件处理失败，请换一种格式或文件重试。',
        errorNetwork: '上传中断了，请重试。',
        builtinName: '初音未来 · 海边',
        backdropFallback: '背景',
        settingsNav: '终端美化',
        settingsTitle: '终端美化',
        settingsIntro: '为右侧终端显示动态或静态氛围背景，同时保持文字清晰可读。',
        settingsBeautifyTitle: '美化',
        settingsAdaptiveTitle: '智能文字对比度（实验）',
        settingsAdaptiveDesc: '默认文字按所在行实际显示的背景明暗自动调整，并加细微反差描边；ANSI 彩色输出保持不变。',
        adaptiveOn: '智能适配：开',
        adaptiveOff: '智能适配：关',
        settingsHarmonyTitle: '跟随壁纸配色（实验）',
        settingsHarmonyDesc: '从壁纸提取稳定的主题色，联动默认文字、光标与选区颜色。保留 ANSI 彩色输出和等宽字体。',
        harmonyOn: '壁纸配色：开', harmonyOff: '壁纸配色：关',
        settingsBrightnessTitle: '壁纸亮度',
        settingsBrightnessDesc: '默认与原版 1.5.0 的压暗程度一致。向左更暗沉静，向右让更多壁纸透出来；智能字体按你选的亮度重新判断文字对比度。',
        brightnessOriginal: '原版亮度', brightnessDarker: '更暗', brightnessBrighter: '更亮',
        brightnessNeedsAdaptive: '先开启智能文字对比度',
        brightnessNeedsBeautify: '先开启美化',
        brightnessDark: '更暗', brightnessLight: '更亮',
        settingsBeautifyDesc: '在右侧终端显示氛围背景；关闭后恢复原始终端外观。',
        beautifyOn: '美化：开',
        beautifyOff: '美化：关',
        beautifyEnable: '开启美化',
        beautifyOffHelp: '关闭美化，恢复原始终端外观',
        settingsPlaybackTitle: '动态背景',
        settingsPlaybackDescPlaying: '动态背景正在右侧终端播放。',
        settingsPlaybackDescPaused: '动态背景已暂停，点击播放可继续。',
        settingsPlaybackDescImage: '当前背景是静态图片，没有可暂停的动态内容。',
        settingsPlaybackDescNone: '当前背景没有可暂停的动态内容。',
        settingsPlaybackDescLoading: '正在读取当前背景…',
        settingsPlaybackDescUnavailable: '动态背景不可用，请更换背景。',
        settingsPlaybackDescPartial: '动态背景正在部分终端窗格播放；另有窗格不可用或仍在加载。',
        settingsPlaybackDescOff: '开启美化后，可暂停或继续播放动态背景。',
        settingsPlaybackDescNoTerminal: '打开右侧终端后，可在这里控制动态背景。',
        settingsBackdropTitle: '氛围背景',
        settingsBackdropDesc: '会关闭设置并打开终端背景库，可添加、切换或删除视频与图片背景。',
        settingsBackdropDescOff: '开启美化后，可更换背景。',
        settingsBackdropDescNoTerminal: '打开右侧终端后，再回到这里更换背景。',
        settingsSavedHint: '更改会立即生效并自动保存。',
        toolsTitle: '媒体工具',
        toolsDesc: 'FFmpeg 与 ffprobe 仅用于添加新的视频或图片背景；内置初音背景和已有背景无需它们即可使用。',
        toolsLoading: '正在检查 FFmpeg…',
        toolsAvailable: 'FFmpeg 可用',
        toolsUnavailable: 'FFmpeg 不可用',
        toolsSourceLabel: '来源',
        toolsSourceEnv: '环境变量',
        toolsSourceChosen: '手动选择',
        toolsSourceDiscovered: '系统已安装',
        toolsSourceManaged: '插件托管',
        toolsPathLabel: 'FFmpeg 路径',
        toolsInstall: '一键下载并校验',
        toolsInstalling: '正在下载并校验 FFmpeg…',
        toolsInstallHelpUnsupported: '当前平台不支持一键下载。请手动安装 FFmpeg，或在下方填写已安装的 ffmpeg 路径。',
        toolsInstallHelpDownload: '一键下载暂不可用。请手动安装 FFmpeg，或在下方填写已安装的 ffmpeg 路径。',
        toolsPathInputLabel: '已安装的 FFmpeg 路径',
        toolsPathPlaceholder: '粘贴 ffmpeg.exe、ffmpeg 或所在目录路径',
        toolsPathHint: '可填写 ffmpeg.exe、ffmpeg 或所在目录；ffprobe 需安装在同一目录。',
        toolsUsePath: '使用此路径',
        toolsCheckingPath: '正在校验 FFmpeg 路径…',
        toolsClearPath: '清除手动路径',
        toolsClearHelp: '移除已保存的手动路径并恢复自动检测',
        toolsClearingPath: '正在清除手动路径…',
        toolsRetry: '重试',
        toolsInstalledNotice: 'FFmpeg 已下载并校验完成，现在可以上传新素材了。',
        toolsChosenNotice: 'FFmpeg 路径已保存，现在可以上传新素材了。',
        toolsClearedNotice: '已清除手动 FFmpeg 路径，现在会重新自动检测。',
        toolsActionFailed: '媒体工具操作失败，请重试。',
        libraryToolsTitle: '添加新素材需要 FFmpeg',
        libraryToolsDesc: '内置初音背景无需 FFmpeg 即可正常使用，已有背景也不受影响；FFmpeg 与 ffprobe 仅在添加新的视频或图片文件时使用。',
        libraryToolsManualTitle: '手动安装 FFmpeg',
        libraryToolsManualGuide: '请将 ffmpeg.exe 与 ffprobe.exe 安装在同一目录（或都加入 PATH）；也可以设置环境变量 DSH_TERMINAL_AMBIENCE_FFMPEG 指向 ffmpeg，再在下方填写它的路径。',
        libraryToolsDownloadSite: '前往 ffmpeg.org 下载 FFmpeg',
        errorToolsRequest: '无法连接媒体工具服务，请检查网络后重试。',
        errorToolInstallUnavailable: '这里无法一键下载，请手动安装 FFmpeg 或填写已安装路径。',
        errorToolDownloadFailed: 'FFmpeg 下载失败，请检查网络后重试。',
        errorToolChecksumMismatch: '下载的 FFmpeg 安装包校验失败，已丢弃，请重试。',
        errorToolArchiveInvalid: '下载的 FFmpeg 压缩包无法读取，请重试。',
        errorToolInstallFailed: 'FFmpeg 安装失败，请重试。',
        errorToolInstallBusy: 'FFmpeg 正在安装中，请等待当前任务完成后再试。',
        errorToolPathInvalid: '请填写有效的已安装 FFmpeg 路径。',
        errorToolNotFound: '在该路径下找不到 ffmpeg。',
        errorToolInvalid: '该文件无法作为有效的 FFmpeg 运行。',
        errorToolMissingFfprobe: '在该 ffmpeg 旁边找不到 ffprobe，请将两者安装在同一目录。',
      },
    }

    // DSH ships more UI languages than this plugin translates. Registering the
    // English dictionary as their fallback keeps real copy visible instead of
    // raw message keys; Chinese and English keep their complete dictionaries.
    for (const locale of ['ja', 'es', 'fr', 'de', 'ru', 'pt']) {
      if (MESSAGES[locale] === undefined) MESSAGES[locale] = MESSAGES.en
    }

    const BEAUTY_STYLES = `section[data-sidebar-terminal] {
  position: relative !important;
  isolation: isolate !important;
  overflow: hidden !important;
  background: #04121f !important;
  color-scheme: dark;
}

section[data-sidebar-terminal] > .dsh-ta-layer {
  position: absolute;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  background: radial-gradient(120% 90% at 50% 0%, #102b3f 0%, #061622 55%, #03101a 100%);
  color-scheme: dark;
}
.dsh-ta-poster, .dsh-ta-video {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 50% 50%;
  filter: saturate(1.08) contrast(1.03) brightness(calc(.90 * var(--dsh-ta-media-brightness, 1)));
  pointer-events: none;
  user-select: none;
}
.dsh-ta-poster { z-index: 1; }
.dsh-ta-video {
  z-index: 2;
  opacity: 0;
  transition: opacity .9s cubic-bezier(.22, .61, .36, 1);
  transform: translateZ(0) scale(1.002);
}
.dsh-ta-video[data-playing='true'] { opacity: 1; }
.dsh-ta-scrim {
  position: absolute;
  inset: 0;
  z-index: 3;
  opacity: var(--dsh-ta-scrim-opacity, 1);
  background:
    linear-gradient(rgba(2, 13, 25, .30), rgba(2, 13, 25, .30)),
    radial-gradient(112% 72% at 88% 27%, rgba(2, 15, 28, 0) 32%, rgba(2, 13, 24, .22) 100%),
    linear-gradient(180deg, rgba(2, 13, 25, .80) 0%, rgba(3, 19, 32, .39) 17%, rgba(3, 20, 35, .18) 45%, rgba(3, 19, 32, .34) 72%, rgba(1, 9, 19, .82) 100%),
    linear-gradient(90deg, rgba(2, 13, 24, .52) 0%, rgba(2, 15, 27, .24) 46%, rgba(2, 15, 27, .018) 82%, rgba(2, 15, 27, 0) 100%);
}
.dsh-ta-layer::before {
  content: '';
  position: absolute;
  z-index: 5;
  top: 0;
  left: 0;
  right: 0;
  height: 1.5px;
  background: linear-gradient(90deg, rgba(117, 249, 233, 0) 0%, rgba(117, 249, 233, .82) 25%, rgba(255, 187, 224, .86) 76%, rgba(255, 187, 224, 0) 100%);
  opacity: .78;
}
.dsh-ta-layer::after {
  content: '';
  position: absolute;
  z-index: 4;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 78px rgba(1, 8, 18, .38);
}

section[data-sidebar-terminal] > div:has(> .xterm) {
  color: #eafff9 !important;
  background:
    radial-gradient(120% 78% at 102% 0%, rgba(255, 184, 222, .085), rgba(255, 184, 222, 0) 58%),
    radial-gradient(115% 78% at 0% 102%, rgba(78, 238, 226, .085), rgba(78, 238, 226, 0) 62%),
    linear-gradient(135deg, rgba(5, 24, 39, .22), rgba(3, 15, 29, .045) 54%, rgba(2, 10, 20, .20)) !important;
  box-shadow: inset 0 1px 0 rgba(188, 255, 248, .13) !important;
}
section[data-sidebar-terminal] .xterm { background: transparent !important; }
section[data-sidebar-terminal] .xterm-viewport,
section[data-sidebar-terminal] .xterm-screen { background-color: transparent !important; background-image: none !important; }
section[data-sidebar-terminal] .xterm-scrollable-element { background-color: rgba(6, 24, 34, .02) !important; background-image: none !important; }
section[data-sidebar-terminal] .xterm-viewport { scrollbar-color: rgba(137, 244, 233, .36) transparent; }
section[data-sidebar-terminal] .xterm-rows {
  text-shadow: 0 1px 1px rgba(1, 9, 18, .95), 0 1px 8px rgba(1, 9, 18, .84);
}
/* Adaptive overrides are scoped to a sampled, visible pane. Do not recolor
   ANSI/truecolor spans, inverse-video cells or xterm selection decorations. */
section[data-sidebar-terminal][data-dsh-ta-tone] { color-scheme: var(--dsh-ta-tone); background: var(--dsh-ta-base) !important; }
section[data-sidebar-terminal][data-dsh-ta-tone] > .dsh-ta-layer { color-scheme: var(--dsh-ta-tone); }
/* Keep the classic 1.5.0 filter, scrim, top rule and vignette by default.
   The brightness preference scales the scrim/media below; adaptive text
   chooses its colour against that displayed backdrop. */
section[data-sidebar-terminal][data-dsh-ta-tone] > div:has(> .xterm) {
  color: var(--dsh-ta-fg) !important;
  background: transparent !important;
  --terminal-cursor: var(--dsh-ta-cursor, var(--dsh-ta-fg)) !important;
  --terminal-cursor-accent: var(--dsh-ta-cursor-accent, var(--dsh-ta-base)) !important;
  /* Leave --terminal-cursor-cell-foreground/background to the host: the
     blink-off phase must restore the actual ANSI/inverse cell colours. */
}
section[data-sidebar-terminal][data-dsh-ta-tone] .xterm .xterm-rows {
  color: var(--dsh-ta-fg) !important;
  text-shadow: -1px 0 var(--dsh-ta-shadow), 1px 0 var(--dsh-ta-shadow), 0 -1px var(--dsh-ta-shadow), 0 1px var(--dsh-ta-shadow);
}
section[data-sidebar-terminal][data-dsh-ta-tone] .xterm .xterm-rows > div[data-dsh-ta-row] {
  color: var(--dsh-ta-row-fg) !important;
  text-shadow: -1px 0 var(--dsh-ta-row-shadow), 1px 0 var(--dsh-ta-row-shadow), 0 -1px var(--dsh-ta-row-shadow), 0 1px var(--dsh-ta-row-shadow);
}
/* A CSS-only DOM renderer integration: explicit foreground classes and inline
   RGB styles retain the host's values. The inherited base changes only defaults. */
section[data-sidebar-terminal][data-dsh-ta-tone] .xterm .xterm-rows span[class*='xterm-fg-'],
section[data-sidebar-terminal][data-dsh-ta-tone] .xterm .xterm-rows span[style*='color:'] {
  text-shadow: -1px 0 rgba(0,0,0,.56), 1px 0 rgba(255,255,255,.5), 0 1px 1px rgba(0,0,0,.6);
}
section[data-sidebar-terminal][data-dsh-ta-harmony='true'] .xterm .xterm-selection div,
section[data-sidebar-terminal][data-dsh-ta-harmony='true'] .xterm .xterm-rows .xterm-decoration-top {
  background-color: var(--dsh-ta-selection) !important;
  color: var(--dsh-ta-selection-fg) !important;
  text-shadow: none !important;
}
section[data-sidebar-terminal][data-dsh-ta-harmony='true'] .dsh-ta-layer::before {
  background: linear-gradient(90deg, transparent, var(--dsh-ta-cursor) 28%, var(--dsh-ta-selection) 75%, transparent);
}
section[data-sidebar-terminal] .xterm-rows .xterm-decoration-top {
  background-color: rgba(133, 244, 231, .94) !important;
  color: #04212b !important;
  text-shadow: none !important;
}
`

    const STYLES = `
.dsh-ta-settings {
  color: var(--dsw-alias-label-primary);
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  max-width: 760px;
  box-sizing: border-box;
  padding: 8px 0;
  font-family: inherit;
  font-size: 13px;
  line-height: 22px;
  container-type: inline-size;
}
.dsh-ta-settings-head { display: flex; flex-direction: column; gap: 4px; }
.dsh-ta-settings-title { margin: 0; color: var(--dsw-alias-label-primary); font-size: 18px; font-weight: 600; line-height: 26px; }
.dsh-ta-settings-intro { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 20px; }
.dsh-ta-settings-card {
  box-sizing: border-box;
  border: .5px solid var(--dsw-alias-settings-card-stroke, var(--dsw-alias-border-l4));
  border-radius: var(--dsw-radius-xl);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2));
  padding: 4px 16px;
}
.dsh-ta-setting-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; box-sizing: border-box; min-height: 40px; padding: 12px 0; }
.dsh-ta-setting-row + .dsh-ta-setting-row { border-top: .5px solid var(--dsw-alias-border-l2); }
.dsh-ta-setting-copy { display: flex; flex: 1 1 auto; flex-direction: column; gap: 2px; min-width: 0; }
.dsh-ta-setting-title { color: var(--dsw-alias-label-primary); font-size: 14px; font-weight: 500; line-height: 22px; }
.dsh-ta-setting-desc { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ta-setting-control { display: inline-flex; flex: none; align-items: center; gap: 8px; }
.dsh-ta-action {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 58px;
  height: 36px;
  padding: 0 14px;
  white-space: nowrap;
  border: .5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 14px;
  font-weight: 400;
  line-height: 22px;
  cursor: pointer;
  transition: background-color .15s ease, border-color .15s ease, opacity .15s ease;
}
.dsh-ta-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.dsh-ta-action:disabled { color: var(--dsw-alias-label-tertiary); opacity: .55; cursor: default; }
.dsh-ta-action svg { display: block; flex: none; width: 14px; height: 14px; }
.dsh-ta-switch {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  padding: 0 0 0 2px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-family: inherit;
  font-size: 13px;
  font-weight: 400;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}
.dsh-ta-switch-track { position: relative; display: block; flex: none; width: 36px; height: 20px; box-sizing: border-box; border-radius: 999px; background: var(--dsw-alias-border-l3); transition: background-color .16s ease; }
.dsh-ta-switch-thumb { position: absolute; top: 2px; left: 2px; display: block; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-switch-thumb); box-shadow: var(--dsw-shadow-lv1); transition: transform .16s ease; }
.dsh-ta-switch[aria-checked='true'] .dsh-ta-switch-track { background: var(--dsw-alias-state-business-primary); }
.dsh-ta-switch[aria-checked='true'] .dsh-ta-switch-thumb { transform: translateX(16px); }
.dsh-ta-switch:hover .dsh-ta-switch-track { filter: brightness(1.06); }
.dsh-ta-switch:focus-visible, .dsh-ta-action:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dsh-ta-settings-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dsh-ta-brightness-control { display: flex; flex-direction: column; align-items: stretch; gap: 3px; width: 190px; max-width: 100%; }
.dsh-ta-brightness-state { align-self: flex-end; color: var(--dsw-alias-label-secondary, var(--dsw-alias-label-primary)); font-size: 12px; font-weight: 500; line-height: 18px; white-space: nowrap; }
.dsh-ta-brightness-slider { box-sizing: border-box; width: 100%; height: 22px; margin: 0; accent-color: var(--dsw-alias-state-business-primary); cursor: pointer; }
.dsh-ta-brightness-ends { display: flex; justify-content: space-between; gap: 8px; color: var(--dsw-alias-label-tertiary); font-size: 11px; line-height: 16px; }
.dsh-ta-brightness-control[data-disabled='true'] { opacity: .5; }
.dsh-ta-brightness-control[data-disabled='true'] .dsh-ta-brightness-slider { cursor: default; }
.dsh-ta-brightness-slider:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dsh-ta-tools-head { display: flex; flex-direction: column; gap: 2px; min-width: 0; padding: 12px 0 0; }
.dsh-ta-tools-body { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 10px 0 12px; border-top: .5px solid var(--dsw-alias-border-l2); }
.dsh-ta-tools-status { display: flex; align-items: flex-start; gap: 8px; min-width: 0; color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; }
.dsh-ta-tools-status[data-tools-state='available'] { color: var(--dsw-alias-state-business-primary); }
.dsh-ta-tools-status[data-tools-state='unavailable'] { color: var(--dsw-alias-state-warn-primary); }
.dsh-ta-tools-status-text { min-width: 0; overflow-wrap: anywhere; }
.dsh-ta-tools-spin { flex: none; box-sizing: border-box; width: 12px; height: 12px; margin-top: 4px; border-radius: 50%; border: 1.5px solid var(--dsw-alias-border-l3); border-top-color: var(--dsw-alias-state-business-primary); animation: dsh-ta-spin .8s linear infinite; }
.dsh-ta-tools-details { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.dsh-ta-tools-detail { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 10px; min-width: 0; }
.dsh-ta-tools-detail-label { flex: none; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dsh-ta-tools-detail-value { min-width: 0; color: var(--dsw-alias-label-primary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ta-tools-path { display: block; max-width: 100%; box-sizing: border-box; padding: 6px 8px; border: .5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-sm); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace; font-size: 12px; line-height: 18px; white-space: normal; overflow-wrap: anywhere; word-break: break-word; }
.dsh-ta-tools-help { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ta-tools-install-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.dsh-ta-tools-install { border-color: var(--dsw-alias-state-business-primary); }
.dsh-ta-tools-install-label { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ta-tools-form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; min-width: 0; }
.dsh-ta-tools-field { display: flex; flex: 1 1 240px; flex-direction: column; gap: 4px; min-width: 0; }
.dsh-ta-tools-field-label { color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }
.dsh-ta-tools-input { box-sizing: border-box; width: 100%; min-width: 0; height: 36px; padding: 0 10px; border: .5px solid var(--dsw-alias-border-l3); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-family: inherit; font-size: 13px; line-height: 22px; }
.dsh-ta-tools-input::placeholder { color: var(--dsw-alias-label-tertiary); }
.dsh-ta-tools-input:disabled { color: var(--dsw-alias-label-tertiary); opacity: .6; }
.dsh-ta-tools-input:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
.dsh-ta-tools-form .dsh-ta-action { flex: none; }
.dsh-ta-tools-clear-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.dsh-ta-tools-hint { margin: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; overflow-wrap: anywhere; }
.dsh-ta-tools-feedback { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; font-size: 12px; line-height: 18px; }
.dsh-ta-tools-feedback[data-tone='error'] { color: var(--dsw-alias-state-error-primary); }
.dsh-ta-tools-feedback[data-tone='ok'] { color: var(--dsw-alias-label-primary); }
.dsh-ta-tools-feedback-text { min-width: 0; overflow-wrap: anywhere; }
.dsh-ta-tools-feedback .dsh-ta-action { height: 30px; min-width: 48px; padding: 0 10px; font-size: 12px; line-height: 18px; }
@container (max-width: 430px) {
  .dsh-ta-setting-row { flex-direction: column; align-items: flex-start; gap: 10px; }
  .dsh-ta-setting-control { align-self: flex-start; }
  .dsh-ta-brightness-control { width: min(100%, 240px); }
  .dsh-ta-tools-install-row { flex-direction: column; align-items: flex-start; gap: 8px; }
  .dsh-ta-tools-form { flex-direction: column; align-items: stretch; }
  .dsh-ta-tools-field { flex: 1 1 auto; width: 100%; }
  .dsh-ta-tools-form .dsh-ta-action { align-self: flex-start; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-ta-switch-track, .dsh-ta-switch-thumb, .dsh-ta-action { transition: none; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-ta-tools-spin { animation-duration: 1.8s; }
}

.dsh-ta-manager {
  --ta-surface: rgba(3, 20, 34, .955);
  --ta-border: rgba(153, 255, 241, .34);
  --ta-border-strong: rgba(153, 255, 241, .68);
  --ta-ink: #f1fffc;
  --ta-ink-soft: rgba(232, 255, 250, .90);
  --ta-ink-muted: rgba(213, 247, 241, .81);
  --ta-cyan: #8ef7e9;
  --ta-cyan-bright: #7ef3e3;
  --ta-pink: #ffc1e2;
  --ta-pink-soft: rgba(255, 196, 228, .82);
  --ta-gold: #ffe4a8;
  --ta-ok: #aaf8e6;
  --ta-error: #ffd0e1;
  --ta-cyan-wash: rgba(86, 232, 220, .105);
  --ta-pink-wash: rgba(255, 166, 216, .085);
}
.dsh-ta-manager {
  position: fixed;
  inset: 0;
  z-index: 1100;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: max(16px, var(--dsh-frame-overlay-top, 16px)) 16px;
  color: #eafff9;
  background: transparent;
  font-family: ui-sans-serif, 'Segoe UI', 'Microsoft YaHei', 'PingFang SC', sans-serif;
  font-size: 13px;
  line-height: 1.45;
  pointer-events: auto;
  animation: dsh-ta-fade .16s ease-out;
}
.dsh-ta-manager::before {
  content: '';
  position: absolute;
  inset: var(--dsh-frame-chrome-top, 0px) 0 0;
  z-index: -1;
  pointer-events: none;
  background: linear-gradient(155deg, rgba(2, 18, 32, .7), rgba(2, 10, 22, .82));
  -webkit-backdrop-filter: blur(9px) saturate(1.1);
  backdrop-filter: blur(9px) saturate(1.1);
}
.dsh-ta-panel {
  display: flex;
  flex-direction: column;
  width: min(100%, 660px);
  max-height: 100%;
  min-height: 0;
  box-sizing: border-box;
  padding: 18px 20px;
  gap: 12px;
  border: 1px solid rgba(160, 255, 243, .23);
  border-radius: 16px;
  background:
    radial-gradient(100% 70% at 100% 0%, rgba(255, 180, 222, .10), transparent 55%),
    radial-gradient(90% 70% at 0% 100%, rgba(73, 232, 217, .10), transparent 60%),
    linear-gradient(155deg, rgba(10, 39, 55, .96), rgba(4, 20, 36, .975));
  box-shadow: 0 24px 60px rgba(0, 7, 17, .55), inset 0 1px 0 rgba(255, 255, 255, .12);
  color: #eafff9;
}
.dsh-ta-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex: none; }
.dsh-ta-heading { min-width: 0; }
.dsh-ta-title { margin: 0; font-size: 17px; line-height: 1.25; font-weight: 650; letter-spacing: .01em; color: #f2fffc; }
.dsh-ta-subtitle { margin: 5px 0 0; font-size: 12px; color: rgba(224, 253, 249, .68); line-height: 1.5; }
.dsh-ta-close { flex: none; display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border-radius: 999px; border: 1px solid rgba(159, 255, 241, .24); background: rgba(3, 18, 31, .54); color: #cffff8; cursor: pointer; transition: background-color .15s ease, border-color .15s ease; }
.dsh-ta-close:hover { background: rgba(14, 52, 64, .82); border-color: rgba(159, 255, 241, .48); }
.dsh-ta-close:disabled { opacity: .4; cursor: default; }
.dsh-ta-close svg { display: block; width: 13px; height: 13px; }
.dsh-ta-close:focus-visible, .dsh-ta-add:focus-visible, .dsh-ta-card-main:focus-visible, .dsh-ta-delete:focus-visible { outline: 2px solid #8ef7e9; outline-offset: 2px; }
.dsh-ta-tools {
  flex: none;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border: 1px solid rgba(255, 190, 220, .32);
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(255, 166, 216, .10), rgba(86, 232, 220, .07));
  color: var(--ta-ink-soft);
  font-size: 12px;
  line-height: 1.5;
}
.dsh-ta-tools-head { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.dsh-ta-tools-title { color: var(--ta-ink); font-size: 13px; font-weight: 650; line-height: 1.35; }
.dsh-ta-tools-desc, .dsh-ta-tools-guide, .dsh-ta-tools-hint, .dsh-ta-tools-help { margin: 0; color: var(--ta-ink-muted); font-size: 11.5px; line-height: 1.55; overflow-wrap: anywhere; }
.dsh-ta-tools-status { display: flex; align-items: flex-start; gap: 8px; min-width: 0; color: var(--ta-ink-soft); font-size: 12px; line-height: 1.45; }
.dsh-ta-tools-status[data-tone='ok'] { color: var(--ta-ok); }
.dsh-ta-tools-status[data-tone='warn'] { color: var(--ta-gold); }
.dsh-ta-tools-status[data-tone='busy'] { color: var(--ta-ink-soft); }
.dsh-ta-tools-status-text { min-width: 0; overflow-wrap: anywhere; }
.dsh-ta-tools-manual { display: flex; flex-direction: column; gap: 4px; min-width: 0; padding-top: 2px; border-top: 1px solid rgba(153, 255, 241, .14); }
.dsh-ta-tools-subtitle { padding-top: 8px; color: var(--ta-ink); font-size: 12px; font-weight: 600; line-height: 1.4; }
.dsh-ta-tools-link { align-self: flex-start; color: var(--ta-cyan); font-size: 11.5px; line-height: 1.5; text-decoration: underline; text-underline-offset: 2px; overflow-wrap: anywhere; }
.dsh-ta-tools-link:hover { color: var(--ta-cyan-bright); }
.dsh-ta-tools-install-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; }
.dsh-ta-tools-install { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 13px 0 10px; border: 0; border-radius: 999px; background: linear-gradient(135deg, #7ef3e3, #4bd3cf); color: #04212a; font: 650 12px/1 ui-sans-serif, 'Segoe UI', 'Microsoft YaHei', sans-serif; cursor: pointer; box-shadow: 0 6px 16px rgba(20, 199, 190, .22), inset 0 1px 0 rgba(255, 255, 255, .45); transition: transform .15s ease, filter .15s ease; }
.dsh-ta-tools-install svg { display: block; flex: none; width: 13px; height: 13px; }
.dsh-ta-tools-install:hover:not(:disabled) { filter: brightness(1.08) saturate(1.04); transform: translateY(-1px); }
.dsh-ta-tools-install:active:not(:disabled) { transform: translateY(0); }
.dsh-ta-tools-install:disabled, .dsh-ta-tools-use:disabled, .dsh-ta-tools-retry:disabled { opacity: .55; cursor: default; filter: saturate(.7); }
.dsh-ta-tools-install-label { color: var(--ta-ink-muted); font-size: 11px; line-height: 1.4; overflow-wrap: anywhere; }
.dsh-ta-tools-form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; min-width: 0; }
.dsh-ta-tools-field { display: flex; flex: 1 1 240px; flex-direction: column; gap: 4px; min-width: 0; }
.dsh-ta-tools-field-label { color: var(--ta-ink-soft); font-size: 11.5px; line-height: 1.4; }
.dsh-ta-tools-input { box-sizing: border-box; width: 100%; min-width: 0; height: 32px; padding: 0 10px; border: 1px solid var(--ta-border); border-radius: 8px; background: rgba(3, 18, 31, .72); color: var(--ta-ink); font: 400 12px/1.4 ui-sans-serif, 'Segoe UI', 'Microsoft YaHei', sans-serif; }
.dsh-ta-tools-input::placeholder { color: var(--ta-ink-muted); }
.dsh-ta-tools-input:disabled { opacity: .55; }
.dsh-ta-tools-use, .dsh-ta-tools-retry { flex: none; display: inline-flex; align-items: center; justify-content: center; height: 32px; padding: 0 12px; border: 1px solid var(--ta-border); border-radius: 8px; background: rgba(86, 232, 220, .12); color: var(--ta-ink); font: 600 12px/1 ui-sans-serif, 'Segoe UI', 'Microsoft YaHei', sans-serif; cursor: pointer; transition: background-color .15s ease, border-color .15s ease, opacity .15s ease; }
.dsh-ta-tools-use:hover:not(:disabled), .dsh-ta-tools-retry:hover:not(:disabled) { background: rgba(86, 232, 220, .2); border-color: var(--ta-border-strong); }
.dsh-ta-tools-install:focus-visible, .dsh-ta-tools-use:focus-visible, .dsh-ta-tools-retry:focus-visible, .dsh-ta-tools-link:focus-visible, .dsh-ta-tools-input:focus-visible { outline: 2px solid var(--ta-cyan); outline-offset: 2px; }
.dsh-ta-tools-feedback { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; font-size: 12px; line-height: 1.45; }
.dsh-ta-tools-feedback[data-tone='error'] { color: var(--ta-error); }
.dsh-ta-tools-feedback-text { min-width: 0; overflow-wrap: anywhere; }
.dsh-ta-drop {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px 14px;
  flex-wrap: wrap;
  padding: 11px 12px;
  border-radius: 12px;
  border: 1px dashed rgba(132, 246, 232, .36);
  background: linear-gradient(90deg, rgba(86, 232, 220, .08), rgba(255, 166, 216, .055));
  transition: border-color .15s ease, background-color .15s ease, box-shadow .15s ease;
}
.dsh-ta-manager[data-dragging='true'] .dsh-ta-drop {
  border-color: #aefcf2;
  background: linear-gradient(90deg, rgba(86, 232, 220, .2), rgba(255, 166, 216, .12));
  box-shadow: 0 0 0 1px rgba(142, 247, 233, .28), inset 0 0 24px rgba(86, 232, 220, .08);
}
.dsh-ta-add {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 32px;
  padding: 0 13px 0 10px;
  border: 0;
  border-radius: 999px;
  background: linear-gradient(135deg, #7ef3e3, #4bd3cf);
  color: #04212a;
  font: 650 12px/1 ui-sans-serif, 'Segoe UI', 'Microsoft YaHei', sans-serif;
  cursor: pointer;
  box-shadow: 0 6px 16px rgba(20, 199, 190, .22), inset 0 1px 0 rgba(255, 255, 255, .45);
  transition: transform .15s ease, filter .15s ease;
}
.dsh-ta-add svg { display: block; flex: none; width: 13px; height: 13px; }
.dsh-ta-add:hover:not(:disabled) { filter: brightness(1.08) saturate(1.04); transform: translateY(-1px); }
.dsh-ta-add:active:not(:disabled) { transform: translateY(0); }
.dsh-ta-add:disabled { opacity: .55; cursor: default; filter: saturate(.7); }
.dsh-ta-drop-copy { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.dsh-ta-drop-hint { font-size: 12px; color: rgba(231, 255, 249, .86); }
.dsh-ta-drop-types { font-size: 10.5px; line-height: 1.5; color: rgba(206, 243, 238, .52); }
.dsh-ta-status { flex: none; display: flex; align-items: flex-start; gap: 8px; padding: 0 2px; font-size: 12px; line-height: 1.45; }
.dsh-ta-status[data-tone='ok'] { color: #9ef7e7; }
.dsh-ta-status[data-tone='error'] { color: #ffc3d9; }
.dsh-ta-status[data-tone='busy'] { color: rgba(227, 255, 250, .9); }
.dsh-ta-status-text { min-width: 0; overflow-wrap: anywhere; }
.dsh-ta-spinner { flex: none; width: 13px; height: 13px; margin-top: 1px; border-radius: 50%; border: 1.5px solid rgba(151, 247, 235, .25); border-top-color: #8ef7e9; animation: dsh-ta-spin .8s linear infinite; }
.dsh-ta-gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(136px, 1fr));
  gap: 12px;
  flex: 1 1 auto;
  align-content: start;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 4px 2px 2px;
  margin-right: -2px;
  scrollbar-width: thin;
  scrollbar-color: rgba(137, 244, 233, .36) transparent;
}
.dsh-ta-empty { flex: 1 1 auto; display: flex; align-items: center; justify-content: center; gap: 9px; min-height: 92px; padding: 18px; box-sizing: border-box; border: 1px dashed rgba(153, 255, 241, .15); border-radius: 12px; color: rgba(228, 254, 248, .66); font-size: 12px; text-align: center; }
.dsh-ta-card { position: relative; min-width: 0; overflow: hidden; border-radius: 12px; border: 1px solid rgba(153, 255, 241, .15); background: rgba(4, 22, 36, .62); transition: border-color .16s ease, background-color .16s ease, box-shadow .16s ease; }
.dsh-ta-card:hover { border-color: rgba(153, 255, 241, .4); background: rgba(7, 31, 47, .78); }
.dsh-ta-card[data-active='true'] { border-color: rgba(140, 247, 232, .72); background: rgba(10, 42, 54, .86); box-shadow: 0 0 0 1px rgba(140, 247, 232, .2), 0 12px 26px rgba(0, 8, 18, .34); }
.dsh-ta-card-main { display: block; width: 100%; margin: 0; padding: 0 0 10px; border: 0; background: transparent; color: inherit; text-align: left; font: inherit; cursor: pointer; }
.dsh-ta-card[data-active='true'] .dsh-ta-card-main, .dsh-ta-card-main:disabled { cursor: default; }
.dsh-ta-thumb { position: relative; display: block; width: 100%; aspect-ratio: 16 / 9; overflow: hidden; background: radial-gradient(90% 90% at 50% 18%, rgba(62, 166, 182, .46), rgba(4, 17, 31, .9)); border-bottom: 1px solid rgba(153, 255, 241, .1); }
.dsh-ta-thumb img { display: block; width: 100%; height: 100%; object-fit: cover; opacity: .94; transition: transform .35s ease, opacity .2s ease; }
.dsh-ta-card:hover .dsh-ta-thumb img { transform: scale(1.035); opacity: 1; }
.dsh-ta-current { position: absolute; left: 8px; top: 8px; display: inline-flex; align-items: center; gap: 4px; padding: 3px 7px 3px 5px; border-radius: 999px; background: rgba(103, 244, 228, .94); color: #03212b; font-size: 10px; font-weight: 700; line-height: 1.25; letter-spacing: .03em; box-shadow: 0 3px 10px rgba(0, 12, 18, .28); }
.dsh-ta-current svg { display: block; width: 10px; height: 10px; }
.dsh-ta-kind { position: absolute; right: 8px; bottom: 8px; padding: 2px 6px; border-radius: 999px; background: rgba(4, 15, 27, .76); border: 1px solid rgba(255, 255, 255, .14); color: #e6fff9; font-size: 10px; line-height: 1.3; letter-spacing: .02em; }
.dsh-ta-card[data-kind='video'] .dsh-ta-kind { color: #ffd0e8; border-color: rgba(255, 164, 212, .28); }
.dsh-ta-body { display: flex; flex-direction: column; gap: 4px; padding: 9px 10px 0; min-width: 0; }
.dsh-ta-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #effffb; font-size: 12.5px; font-weight: 600; line-height: 1.35; }
.dsh-ta-info { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 6px; min-width: 0; color: rgba(209, 243, 239, .57); font-size: 10.5px; line-height: 1.35; }
.dsh-ta-built-in { padding: 1px 5px; border-radius: 999px; border: 1px solid rgba(208, 226, 237, .28); color: rgba(224, 247, 242, .78); font-size: 9.5px; line-height: 1.3; }
.dsh-ta-delete { position: absolute; z-index: 2; top: 7px; right: 7px; height: 22px; padding: 0 7px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, .16); background: rgba(4, 15, 27, .74); color: #e9fffa; font: 600 10px/1 ui-sans-serif, 'Segoe UI', 'Microsoft YaHei', sans-serif; cursor: pointer; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }
.dsh-ta-delete:hover { color: #ffd0e2; border-color: rgba(255, 159, 208, .5); background: rgba(59, 19, 43, .86); }
.dsh-ta-delete[data-confirm='true'] { color: #fff2f8; border-color: rgba(255, 183, 215, .8); background: rgba(167, 34, 86, .95); }
.dsh-ta-delete:disabled { opacity: .45; cursor: default; }

/* Fluid type and a contrast floor: cqw follows the actual terminal/dock width, not the browser window. */
.dsh-ta-manager {
  container-type: inline-size;
  padding: clamp(8px, 4vw, 16px);
  color: var(--ta-ink);
}
.dsh-ta-panel {
  padding: clamp(12px, 2.8cqw, 18px) clamp(12px, 3.2cqw, 20px);
  gap: clamp(8px, 1.8cqw, 12px);
  border-color: var(--ta-border);
  border-radius: clamp(12px, 2.4cqw, 16px);
  color: var(--ta-ink);
}
.dsh-ta-title { font-size: clamp(14px, 2.8cqw, 17px); color: var(--ta-ink); }
.dsh-ta-subtitle { font-size: clamp(10.5px, 1.9cqw, 12px); line-height: 1.55; color: var(--ta-ink-muted); }
.dsh-ta-close { width: clamp(26px, 4.8cqw, 28px); height: clamp(26px, 4.8cqw, 28px); border-color: var(--ta-border); background: rgba(3, 18, 31, .72); color: var(--ta-ink); }
.dsh-ta-close:hover { background: rgba(14, 52, 64, .92); border-color: var(--ta-border-strong); }
.dsh-ta-close svg { width: clamp(12px, 2.2cqw, 13px); height: clamp(12px, 2.2cqw, 13px); }
.dsh-ta-drop { gap: clamp(7px, 1.6cqw, 10px) clamp(8px, 2.2cqw, 14px); padding: clamp(8px, 1.9cqw, 11px) clamp(8px, 2.1cqw, 12px); border-color: var(--ta-border); }
.dsh-ta-add { gap: clamp(4px, 1.2cqw, 7px); height: clamp(28px, 5.4cqw, 32px); padding: 0 clamp(10px, 2.2cqw, 13px) 0 clamp(8px, 1.8cqw, 10px); font-size: clamp(10.5px, 2cqw, 12px); color: #04212a; }
.dsh-ta-add svg { width: clamp(11px, 2.3cqw, 13px); height: clamp(11px, 2.3cqw, 13px); }
.dsh-ta-drop-copy { gap: clamp(1px, .4cqw, 2px); }
.dsh-ta-drop-hint { font-size: clamp(11px, 2cqw, 12px); color: var(--ta-ink-soft); }
.dsh-ta-drop-types { font-size: clamp(10px, 1.75cqw, 10.5px); color: var(--ta-ink-muted); }
.dsh-ta-status { gap: clamp(5px, 1.4cqw, 8px); font-size: clamp(11px, 2cqw, 12px); }
.dsh-ta-status[data-tone='ok'] { color: var(--ta-ok); }
.dsh-ta-status[data-tone='error'] { color: var(--ta-error); }
.dsh-ta-status[data-tone='busy'] { color: var(--ta-ink-soft); }
.dsh-ta-spinner { width: clamp(11px, 2.2cqw, 13px); height: clamp(11px, 2.2cqw, 13px); }
.dsh-ta-gallery {
  grid-template-columns: repeat(auto-fill, minmax(min(100%, clamp(104px, 25cqw, 136px)), 1fr));
  gap: clamp(8px, 2cqw, 12px);
  padding: 2px clamp(2px, .8cqw, 4px) 2px 2px;
}
.dsh-ta-empty { min-height: clamp(84px, 18cqw, 92px); padding: clamp(12px, 3cqw, 18px); gap: clamp(6px, 1.4cqw, 9px); border-color: var(--ta-border); border-radius: clamp(10px, 1.9cqw, 12px); color: var(--ta-ink-muted); font-size: clamp(11px, 2cqw, 12px); }
.dsh-ta-card { border-radius: clamp(10px, 1.9cqw, 12px); border-color: rgba(153, 255, 241, .22); background: rgba(4, 22, 36, .78); }
.dsh-ta-card-main { padding-bottom: clamp(8px, 1.6cqw, 10px); }
.dsh-ta-thumb { border-bottom-color: var(--ta-border); }
.dsh-ta-current { left: clamp(6px, 1.2cqw, 8px); top: clamp(6px, 1.2cqw, 8px); padding: 3px clamp(6px, 1.2cqw, 7px) 3px clamp(4px, .9cqw, 5px); gap: clamp(3px, .7cqw, 4px); font-size: clamp(9.5px, 1.6cqw, 10px); }
.dsh-ta-current svg { width: clamp(9px, 1.6cqw, 10px); height: clamp(9px, 1.6cqw, 10px); }
.dsh-ta-kind { right: clamp(6px, 1.2cqw, 8px); bottom: clamp(6px, 1.2cqw, 8px); padding: 2px clamp(5px, 1cqw, 6px); font-size: clamp(9.5px, 1.6cqw, 10px); color: var(--ta-ink); }
.dsh-ta-body { gap: clamp(3px, .7cqw, 4px); padding: clamp(7px, 1.4cqw, 9px) clamp(8px, 1.6cqw, 10px) 0; }
.dsh-ta-name { font-size: clamp(11px, 1.95cqw, 12.5px); color: var(--ta-ink); }
.dsh-ta-info { gap: clamp(3px, .9cqw, 6px); font-size: clamp(10px, 1.65cqw, 10.5px); color: var(--ta-ink-muted); }
.dsh-ta-built-in { padding: 1px clamp(4px, .9cqw, 5px); border-color: var(--ta-border); color: var(--ta-ink-soft); font-size: clamp(9px, 1.5cqw, 9.5px); }
.dsh-ta-delete { top: clamp(6px, 1.2cqw, 7px); right: clamp(6px, 1.2cqw, 7px); height: clamp(24px, 4.2cqw, 26px); padding: 0 clamp(7px, 1.4cqw, 9px); border-color: var(--ta-border); background: rgba(4, 15, 27, .86); color: var(--ta-ink); font-size: clamp(9.5px, 1.65cqw, 10px); }
.dsh-ta-delete:hover { color: #ffe0ec; border-color: var(--ta-pink-soft); background: rgba(59, 19, 43, .92); }
.dsh-ta-delete[data-confirm='true'] { color: #fff5fa; border-color: rgba(255, 190, 220, .9); background: rgba(170, 35, 88, .98); }
@container (max-width: 420px) {
  .dsh-ta-subtitle, .dsh-ta-empty { color: var(--ta-ink-soft); }
  .dsh-ta-drop-types, .dsh-ta-info, .dsh-ta-built-in { color: var(--ta-ink-muted); }
  .dsh-ta-gallery { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dsh-ta-current { left: 5px; top: 5px; padding: 2px 5px 2px 4px; font-size: 9.5px; }
  .dsh-ta-kind { right: 5px; bottom: 5px; padding: 1px 5px; font-size: 9.5px; }
  .dsh-ta-delete { top: 5px; right: 5px; height: 26px; padding: 0 8px; }
  .dsh-ta-tools { padding: 10px; gap: 8px; }
  .dsh-ta-tools-install-row { flex-direction: column; align-items: flex-start; }
  .dsh-ta-tools-form { flex-direction: column; align-items: stretch; }
  .dsh-ta-tools-field { flex: 1 1 auto; width: 100%; }
  .dsh-ta-tools-use, .dsh-ta-tools-retry { align-self: flex-start; }
}
@container (max-width: 300px) {
  .dsh-ta-title { font-size: 14px; }
  .dsh-ta-subtitle { font-size: 10.5px; }
  .dsh-ta-add { width: 100%; justify-content: center; }
  .dsh-ta-drop-copy { width: 100%; }
  .dsh-ta-gallery { gap: 8px; }
  .dsh-ta-card { border-radius: 10px; }
  .dsh-ta-tools-install { width: 100%; justify-content: center; }
  .dsh-ta-tools-use, .dsh-ta-tools-retry { align-self: stretch; }
}
@container (min-width: 720px) {
  .dsh-ta-title { font-size: 18px; }
  .dsh-ta-subtitle { font-size: 12.5px; }
  .dsh-ta-drop-hint { font-size: 12.5px; }
  .dsh-ta-name { font-size: 13px; }
  .dsh-ta-info { font-size: 11px; }
}
@keyframes dsh-ta-spin { to { transform: rotate(360deg); } }
@keyframes dsh-ta-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .dsh-ta-video, .dsh-ta-manager, .dsh-ta-card, .dsh-ta-thumb img, .dsh-ta-add, .dsh-ta-tools-install, .dsh-ta-tools-use, .dsh-ta-tools-retry { transition: none; animation: none; }
  .dsh-ta-spinner { animation-duration: 1.8s; }
}
`

    const ERROR_KEYS = {
      'file-too-large': 'errorTooLarge',
      'unsupported-file': 'errorUnsupported',
      'empty-file': 'errorEmpty',
      'video-too-long': 'errorTooLong',
      'invalid-video': 'errorInvalidVideo',
      'ffmpeg-unavailable': 'errorFfmpegMissing',
      'processing-timeout': 'errorTimeout',
      'processing-failed': 'errorProcessing',
      'upload-aborted': 'errorNetwork',
      'network-error': 'errorNetwork',
      'tools-request-failed': 'errorToolsRequest',
      'tool-install-unavailable': 'errorToolInstallUnavailable',
      'tool-download-failed': 'errorToolDownloadFailed',
      'tool-checksum-mismatch': 'errorToolChecksumMismatch',
      'tool-archive-invalid': 'errorToolArchiveInvalid',
      'tool-install-failed': 'errorToolInstallFailed',
      'tool-install-busy': 'errorToolInstallBusy',
      'tool-path-invalid': 'errorToolPathInvalid',
      'tool-not-found': 'errorToolNotFound',
      'tool-invalid': 'errorToolInvalid',
      'tool-missing-ffprobe': 'errorToolMissingFfprobe',
    }

    function errorText(error, t) {
      const key = ERROR_KEYS[error?.code]
      if (key !== undefined) return t(key)
      return error?.message || t('actionFailed')
    }

    function makeError(status, payload) {
      const error = new Error(payload?.error?.message || ('HTTP ' + status))
      error.code = payload?.error?.code
      error.status = status
      return error
    }

    async function readApi(response) {
      let payload = null
      try { payload = await response.json() } catch {}
      if (!response.ok) throw makeError(response.status, payload)
      return payload
    }

    const TOOLS_BASE = API_BASE + '/tools'
    const TOOL_SOURCES = { env: 'toolsSourceEnv', chosen: 'toolsSourceChosen', discovered: 'toolsSourceDiscovered', managed: 'toolsSourceManaged' }
    const TOOL_REASONS = { 'unsupported-platform': true, 'download-unavailable': true }

    function nonEmptyString(value) {
      return typeof value === 'string' && value.trim() !== '' ? value : null
    }

    /** Normalize any tools payload into the stable field set the UI renders. */
    function normalizeToolsStatus(value) {
      const raw = value !== null && typeof value === 'object' ? value : {}
      const ffmpegPath = nonEmptyString(raw.ffmpegPath)
      const available = raw.available === true && ffmpegPath !== null
      return {
        available,
        ffmpegPath: available ? ffmpegPath : null,
        ffprobePath: available ? nonEmptyString(raw.ffprobePath) : null,
        source: available && typeof raw.source === 'string' && Object.prototype.hasOwnProperty.call(TOOL_SOURCES, raw.source) ? raw.source : null,
        chosenPath: nonEmptyString(raw.chosenPath),
        managedAvailable: raw.managedAvailable === true,
        canInstall: raw.canInstall === true,
        platform: nonEmptyString(raw.platform),
        arch: nonEmptyString(raw.arch),
        reason: typeof raw.reason === 'string' && Object.prototype.hasOwnProperty.call(TOOL_REASONS, raw.reason) ? raw.reason : null,
        installLabel: nonEmptyString(raw.installLabel),
      }
    }

    function toolsSourceKey(source) {
      return typeof source === 'string' && Object.prototype.hasOwnProperty.call(TOOL_SOURCES, source) ? TOOL_SOURCES[source] : null
    }

    /** Map tool availability and in-flight work to copy keys and disabled states. */
    function toolsControlState(tools, pending, loading) {
      const status = normalizeToolsStatus(tools)
      const action = typeof pending === 'string' && pending !== '' ? pending : null
      const checking = loading === true
      const busy = action !== null || checking
      let statusTextKey
      if (action === 'install') statusTextKey = 'toolsInstalling'
      else if (action === 'select') statusTextKey = 'toolsCheckingPath'
      else if (action === 'clear') statusTextKey = 'toolsClearingPath'
      else if (checking) statusTextKey = 'toolsLoading'
      else statusTextKey = status.available ? 'toolsAvailable' : 'toolsUnavailable'
      const installHelpKey = status.canInstall
        ? null
        : status.reason === 'unsupported-platform' ? 'toolsInstallHelpUnsupported' : 'toolsInstallHelpDownload'
      return {
        status,
        available: status.available,
        sourceKey: status.available ? toolsSourceKey(status.source) : null,
        statusTextKey,
        busy,
        installVisible: status.canInstall,
        installDisabled: !status.canInstall || busy,
        installLabelKey: action === 'install' ? 'toolsInstalling' : 'toolsInstall',
        installHelpKey,
        pathDisabled: busy,
        submitDisabled: busy,
        submitLabelKey: action === 'select' ? 'toolsCheckingPath' : 'toolsUsePath',
        clearVisible: status.source === 'chosen' || status.chosenPath !== null,
        clearDisabled: busy,
        retryDisabled: busy,
        uploadAllowed: status.available && action === null,
      }
    }

    /** Uploads (button, file input, drop) are allowed only with working tools and no tool action in flight. */
    function canUploadWithTools(input) {
      const status = normalizeToolsStatus(input?.tools)
      const pending = typeof input?.toolsPending === 'string' && input.toolsPending !== '' ? input.toolsPending : null
      return input?.busy == null && input?.libraryLoading !== true && input?.toolsLoading !== true && input?.library != null && status.available === true && pending === null
    }

    function toolErrorText(error, t) {
      const key = ERROR_KEYS[error?.code]
      if (key !== undefined) return t(key)
      return t('toolsActionFailed')
    }

    function normalizeToolsError(failure) {
      const code = typeof failure?.code === 'string' && failure.code !== '' ? failure.code : 'tools-request-failed'
      const message = typeof failure?.message === 'string' && failure.message !== '' ? failure.message : code
      const error = new Error(message)
      error.code = code
      if (typeof failure?.status === 'number') error.status = failure.status
      return error
    }

    /** Same-origin JSON client for the tools routes; injectable fetch keeps contract tests offline. */
    function createToolsApi(fetchImpl) {
      const caller = typeof fetchImpl === 'function' ? fetchImpl : (url, init) => fetch(url, init)
      const request = async (url, init) => {
        let response
        try {
          response = await caller(url, { cache: 'no-store', credentials: 'same-origin', ...init })
        } catch (failure) {
          throw normalizeToolsError(failure)
        }
        const payload = await readApi(response)
        return normalizeToolsStatus(payload?.tools)
      }
      return {
        get: () => request(TOOLS_BASE, { method: 'GET' }),
        install: () => request(TOOLS_BASE + '/install', { method: 'POST' }),
        select: (ffmpegPath, ffprobePath) => {
          const body = { ffmpegPath }
          if (typeof ffprobePath === 'string' && ffprobePath.trim() !== '') body.ffprobePath = ffprobePath.trim()
          return request(TOOLS_BASE + '/select', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        },
        clear: () => request(TOOLS_BASE + '/select', { method: 'DELETE' }),
      }
    }

    const toolsApi = createToolsApi()

    /** Shared tools status/actions for Settings and the backdrop library. */
    function useMediaTools() {
      const [tools, setTools] = useState(null)
      const [loading, setLoading] = useState(false)
      const [pending, setPending] = useState(null)
      const [error, setError] = useState(null)
      const aliveRef = useRef(false)
      const lockRef = useRef(null)

      useEffect(() => {
        aliveRef.current = true
        return () => {
          aliveRef.current = false
          lockRef.current = null
        }
      }, [])

      const refresh = useCallback(async () => {
        if (lockRef.current !== null) return null
        const token = { kind: 'refresh' }
        lockRef.current = token
        setLoading(true)
        setError(null)
        try {
          const next = await toolsApi.get()
          if (aliveRef.current) { setTools(next); setError(null) }
          return next
        } catch (failure) {
          if (aliveRef.current) {
            const shaped = normalizeToolsError(failure)
            shaped.scope = 'status'
            setError(shaped)
          }
          return null
        } finally {
          if (lockRef.current === token) {
            lockRef.current = null
            if (aliveRef.current) setLoading(false)
          }
        }
      }, [])

      const perform = useCallback(async (action, request) => {
        if (lockRef.current !== null) return null
        const token = { kind: action }
        lockRef.current = token
        setPending(action)
        setError(null)
        try {
          const next = await request()
          if (aliveRef.current) { setTools(next); setError(null) }
          return next
        } catch (failure) {
          if (aliveRef.current) {
            const shaped = normalizeToolsError(failure)
            shaped.scope = 'action'
            setError(shaped)
          }
          return null
        } finally {
          if (lockRef.current === token) {
            lockRef.current = null
            if (aliveRef.current) setPending(null)
          }
        }
      }, [])

      const install = useCallback(() => perform('install', () => toolsApi.install()), [perform])
      const select = useCallback(value => {
        if (lockRef.current !== null) return Promise.resolve(null)
        const path = typeof value === 'string' ? value.trim() : ''
        if (path === '') {
          if (aliveRef.current) setError({ code: 'tool-path-invalid', message: '', scope: 'action' })
          return Promise.resolve(null)
        }
        return perform('select', () => toolsApi.select(path))
      }, [perform])
      const clear = useCallback(() => perform('clear', () => toolsApi.clear()), [perform])

      const markUnavailable = useCallback(() => {
        setTools(previous => {
          if (previous === null) return previous
          const base = normalizeToolsStatus(previous)
          return { ...base, available: false, source: null, ffmpegPath: null, ffprobePath: null }
        })
      }, [])

      return { tools, loading, pending, error, refresh, install, select, clear, markUnavailable }
    }
    const BEAUTIFY_STORAGE_KEY = 'dsh-terminal-ambience:beautify'
    const BEAUTIFY_EVENT = 'dsh-terminal-beautify:beautify-change'

    function readBeautifyPreference() {
      if (typeof window === 'undefined') return true
      try { return window.localStorage.getItem(BEAUTIFY_STORAGE_KEY) !== 'off' } catch { return true }
    }

    function writeBeautifyPreference(value) {
      if (typeof window === 'undefined') return
      try { window.localStorage.setItem(BEAUTIFY_STORAGE_KEY, value ? 'on' : 'off') } catch {}
      try { window.dispatchEvent(new CustomEvent(BEAUTIFY_EVENT, { detail: value })) } catch {}
    }

    function useBeautifyPreference() {
      const [enabled, setEnabled] = useState(readBeautifyPreference)
      useEffect(() => {
        if (typeof window === 'undefined') return undefined
        const sync = event => {
          if (event?.type === 'storage' && event.key !== null && event.key !== BEAUTIFY_STORAGE_KEY) return
          if (event?.type === BEAUTIFY_EVENT) setEnabled(event.detail !== false)
          else setEnabled(readBeautifyPreference())
        }
        window.addEventListener('storage', sync)
        window.addEventListener(BEAUTIFY_EVENT, sync)
        return () => {
          window.removeEventListener('storage', sync)
          window.removeEventListener(BEAUTIFY_EVENT, sync)
        }
      }, [])
      return [enabled, setEnabled]
    }

    const ADAPTIVE_STORAGE_KEY = 'dsh-terminal-ambience:adaptive-text'
    const ADAPTIVE_EVENT = 'dsh-terminal-beautify:adaptive-text-change'
    function readAdaptivePreference() {
      try { return window.localStorage.getItem(ADAPTIVE_STORAGE_KEY) !== 'off' } catch { return true }
    }
    function writeAdaptivePreference(value) {
      try { window.localStorage.setItem(ADAPTIVE_STORAGE_KEY, value ? 'on' : 'off') } catch {}
      try { window.dispatchEvent(new CustomEvent(ADAPTIVE_EVENT, { detail: value })) } catch {}
    }
    function useAdaptivePreference() {
      const [enabled, setEnabled] = useState(readAdaptivePreference)
      useEffect(() => {
        const sync = event => {
          if (event.type === 'storage' && event.key !== null && event.key !== ADAPTIVE_STORAGE_KEY) return
          setEnabled(event.type === ADAPTIVE_EVENT ? event.detail !== false : readAdaptivePreference())
        }
        window.addEventListener('storage', sync)
        window.addEventListener(ADAPTIVE_EVENT, sync)
        return () => { window.removeEventListener('storage', sync); window.removeEventListener(ADAPTIVE_EVENT, sync) }
      }, [])
      return [enabled, setEnabled]
    }

    const HARMONY_STORAGE_KEY = 'dsh-terminal-ambience:wallpaper-palette'
    const HARMONY_EVENT = 'dsh-terminal-beautify:palette-change'
    function readHarmonyPreference() {
      try { return window.localStorage.getItem(HARMONY_STORAGE_KEY) !== 'off' } catch { return true }
    }
    function writeHarmonyPreference(value) {
      try { window.localStorage.setItem(HARMONY_STORAGE_KEY, value ? 'on' : 'off') } catch {}
      try { window.dispatchEvent(new CustomEvent(HARMONY_EVENT, { detail: value })) } catch {}
    }
    function useHarmonyPreference() {
      const [enabled, setEnabled] = useState(readHarmonyPreference)
      useEffect(() => {
        const sync = event => {
          if (event.type === 'storage' && event.key !== null && event.key !== HARMONY_STORAGE_KEY) return
          setEnabled(event.type === HARMONY_EVENT ? event.detail !== false : readHarmonyPreference())
        }
        window.addEventListener('storage', sync)
        window.addEventListener(HARMONY_EVENT, sync)
        return () => { window.removeEventListener('storage', sync); window.removeEventListener(HARMONY_EVENT, sync) }
      }, [])
      return [enabled, setEnabled]
    }

    // Wallpaper brightness has 21 detents (0..100, step 5).
    // 50 restores the classic 1.5.0 darkening; detents below it darken further,
    // while those above it open the scrim toward the filtered artwork. The tone
    // sampler uses the same displayed-luminance model as the CSS.
    const BRIGHTNESS_STORAGE_KEY = 'dsh-terminal-ambience:wallpaper-brightness'
    const BRIGHTNESS_EVENT = 'dsh-terminal-beautify:wallpaper-brightness-change'
    const BRIGHTNESS_DEFAULT = 50
    const BRIGHTNESS_DARKEST_FACTOR = .08
    const BRIGHTNESS_ORIGINAL_FACTOR = .15
    const BRIGHTNESS_BRIGHTEST_FACTOR = .79
    function normalizeBrightnessLevel(value) {
      const number = typeof value === 'number' ? value : Number(value)
      if (value === null || value === undefined || value === '' || !Number.isFinite(number)) return BRIGHTNESS_DEFAULT
      return Math.max(0, Math.min(100, Math.round(number / 5) * 5))
    }
    function wallpaperBrightness(value) {
      const level = normalizeBrightnessLevel(value)
      const factor = level >= BRIGHTNESS_DEFAULT
        ? BRIGHTNESS_ORIGINAL_FACTOR + (level - BRIGHTNESS_DEFAULT) / (100 - BRIGHTNESS_DEFAULT) * (BRIGHTNESS_BRIGHTEST_FACTOR - BRIGHTNESS_ORIGINAL_FACTOR)
        : BRIGHTNESS_DARKEST_FACTOR + level / BRIGHTNESS_DEFAULT * (BRIGHTNESS_ORIGINAL_FACTOR - BRIGHTNESS_DARKEST_FACTOR)
      const scrimOpacity = level >= BRIGHTNESS_DEFAULT
        ? Math.max(0, Math.min(1, (BRIGHTNESS_BRIGHTEST_FACTOR - factor) / (BRIGHTNESS_BRIGHTEST_FACTOR - BRIGHTNESS_ORIGINAL_FACTOR)))
        : 1
      const mediaBrightness = level >= BRIGHTNESS_DEFAULT ? 1 : factor / BRIGHTNESS_ORIGINAL_FACTOR
      return { level, factor, scrimOpacity, mediaBrightness }
    }
    function readBrightnessPreference() {
      try {
        const stored = window.localStorage.getItem(BRIGHTNESS_STORAGE_KEY)
        return stored === null ? BRIGHTNESS_DEFAULT : normalizeBrightnessLevel(stored)
      } catch { return BRIGHTNESS_DEFAULT }
    }
    function writeBrightnessPreference(value) {
      const level = normalizeBrightnessLevel(value)
      try { window.localStorage.setItem(BRIGHTNESS_STORAGE_KEY, String(level)) } catch {}
      try { window.dispatchEvent(new CustomEvent(BRIGHTNESS_EVENT, { detail: level })) } catch {}
      return level
    }
    function useBrightnessPreference() {
      const [level, setLevel] = useState(readBrightnessPreference)
      useEffect(() => {
        const sync = event => {
          if (event.type === 'storage' && event.key !== null && event.key !== BRIGHTNESS_STORAGE_KEY) return
          setLevel(event.type === BRIGHTNESS_EVENT ? normalizeBrightnessLevel(event.detail) : readBrightnessPreference())
        }
        window.addEventListener('storage', sync)
        window.addEventListener(BRIGHTNESS_EVENT, sync)
        return () => { window.removeEventListener('storage', sync); window.removeEventListener(BRIGHTNESS_EVENT, sync) }
      }, [])
      return [level, setLevel]
    }
    function useWallpaperBrightness(target, enabled, value) {
      const { scrimOpacity, mediaBrightness } = wallpaperBrightness(value)
      useEffect(() => {
        if (!enabled) {
          target.style.removeProperty('--dsh-ta-scrim-opacity')
          target.style.removeProperty('--dsh-ta-media-brightness')
          return undefined
        }
        if (target.style.getPropertyValue('--dsh-ta-scrim-opacity') !== String(scrimOpacity)) target.style.setProperty('--dsh-ta-scrim-opacity', String(scrimOpacity))
        if (target.style.getPropertyValue('--dsh-ta-media-brightness') !== String(mediaBrightness)) target.style.setProperty('--dsh-ta-media-brightness', String(mediaBrightness))
        return () => {
          target.style.removeProperty('--dsh-ta-scrim-opacity')
          target.style.removeProperty('--dsh-ta-media-brightness')
        }
      }, [target, enabled, scrimOpacity, mediaBrightness])
    }

    // WCAG relative luminance in linear sRGB. Treat alpha as composited over
    // the original dark fallback, not as raw transparent RGB.
    const srgbLinear = value => {
      const channel = Math.max(0, Math.min(255, value)) / 255
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4
    }
    const luminance = (r, g, b) => .2126 * srgbLinear(r) + .7152 * srgbLinear(g) + .0722 * srgbLinear(b)
    const contrastRatio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05)
    const ADAPTIVE_TONES = {
      dark: { foreground: '#f4fffb', fgLum: luminance(244, 255, 251), base: '#071722', overlay: 0, shadow: 'rgba(0,0,0,.85)' },
      light: { foreground: '#14252f', fgLum: luminance(20, 37, 47), base: '#eaf3f4', overlay: 255, shadow: 'rgba(255,255,255,.72)' },
    }
    const wrapHue = value => (value % 360 + 360) % 360
    const hueDistance = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b))
    function rgbToHsl(rgb) {
      const [r,g,b] = rgb.map(value => value / 255)
      const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max - min, l = (max + min) / 2
      if (d < .00001) return { h: 0, s: 0, l }
      const s = d / (1 - Math.abs(2*l - 1))
      const h = max === r ? (g-b)/d : max === g ? (b-r)/d+2 : (r-g)/d+4
      return { h: wrapHue(h*60), s, l }
    }
    function hslRgb(h, s, l) {
      const chroma = (1 - Math.abs(2*l-1))*s, hh = wrapHue(h)/60
      const x = chroma*(1-Math.abs(hh%2-1)), m = l-chroma/2
      const values = hh<1?[chroma,x,0]:hh<2?[x,chroma,0]:hh<3?[0,chroma,x]:hh<4?[0,x,chroma]:hh<5?[x,0,chroma]:[chroma,0,x]
      return values.map(value => Math.round((value+m)*255))
    }
    const rgbHex = rgb => '#' + rgb.map(value => value.toString(16).padStart(2,'0')).join('')
    /** Extract hues from the full POSTER, not the crop or current video frame.
        That keeps hues identical in split panes and across moving frames. */
    function extractWallpaperHues(pixels) {
      const bins = Array.from({length: 12}, () => ({weight:0,x:0,y:0}))
      let chromatic = 0
      for (const rgb of pixels) {
        const {h,s,l} = rgbToHsl(rgb)
        if (s < .15 || l < .07 || l > .94) continue
        const weight = s * (.3 + Math.sin(Math.PI*l))
        const bin = bins[Math.floor(h/30) % 12], radians = h*Math.PI/180
        bin.weight += weight; bin.x += Math.cos(radians)*weight; bin.y += Math.sin(radians)*weight; chromatic++
      }
      if (chromatic < pixels.length*.08) return null
      const ranked=bins.slice().sort((a,b)=>b.weight-a.weight), best=ranked[0]
      if (!best.weight) return null
      const hue=bin=>wrapHue(Math.atan2(bin.y,bin.x)*180/Math.PI)
      const primary=hue(best), secondary=ranked.find(bin=>bin.weight>=best.weight*.07 && hueDistance(primary,hue(bin))>=48)
      return { primary, accent: secondary ? hue(secondary) : wrapHue(primary+125) }
    }
    function wallpaperPalette(tone, hues) {
      const base=ADAPTIVE_TONES[tone]
      if (!hues) return base
      const p=hues.primary,a=hues.accent,light=tone==='light'
      // A saturated text shade and separate cursor/accent, derived from the
      // artwork but deliberately tonal-adjusted for the role's readability.
      const fg=hslRgb(p,.71,light ? .09 : .94), cursor=hslRgb(p,.82,light ? .12 : .88)
      const selected=hslRgb(a,.72,.84), selectedFg=hslRgb(a,.58,.15)
      const bg=hslRgb(p,.37,light ? .95 : .10)
      return { ...base, foreground:rgbHex(fg), fgLum:luminance(...fg), base:rgbHex(bg), cursor:rgbHex(cursor), cursorLum:luminance(...cursor), cursorAccent:rgbHex(hslRgb(p,.35,light ? .96 : .10)), selection:rgbHex(selected), selectionFg:rgbHex(selectedFg), harmony:true }
    }
    function samplePixels(bytes) {
      const result = []
      for (let i = 0; i + 3 < bytes.length; i += 4) {
        const alpha = bytes[i + 3] / 255
        result.push([bytes[i] * alpha + 7 * (1 - alpha), bytes[i + 1] * alpha + 23 * (1 - alpha), bytes[i + 2] * alpha + 34 * (1 - alpha)])
      }
      return result
    }
    // Score displayed wallpaper luminance using bounded log contrast:
    // a few extreme pixels cannot dominate a whole row. A contrasting glyph
    // outline helps on mixed regions where neither foreground alone is enough.
    function toneScore(values, palette) {
      if (!values.length) return 0
      return values.reduce((sum, bg) => sum + Math.log(Math.min(7, contrastRatio(palette.fgLum, bg))), 0) / values.length
    }
    function chooseTransparentTone(values, palettes, previous = null, now = 0) {
      const dark = toneScore(values, palettes.dark), light = toneScore(values, palettes.light)
      const proposed = light > dark ? 'light' : 'dark'
      const difference = Math.abs(light - dark)
      if (!previous) return {tone: proposed, changedAt: now}
      // Returning to the old tone, or losing the lead below the noise floor,
      // clears any pending candidate so a later reversal starts a fresh wait.
      if (proposed === previous.tone || difference < .15) {
        return previous.candidateTone === undefined ? previous : {tone: previous.tone, changedAt: previous.changedAt}
      }
      // A sharp cut switches immediately. Subtle reversals must stay the
      // preferred candidate for 500 ms, timed from when it first appeared.
      if (difference > .55) return {tone: proposed, changedAt: now}
      const candidateSince = previous.candidateTone === proposed ? previous.candidateSince : now
      if (now - candidateSince >= 500) return {tone: proposed, changedAt: now}
      return {tone: previous.tone, changedAt: previous.changedAt, candidateTone: proposed, candidateSince}
    }
    function rowSample(values, columns, rows, pane, row) {
      if (!(pane.width > 0 && pane.height > 0 && row.width > 0 && row.height > 0)) return []
      if (row.right <= pane.left || row.left >= pane.right || row.bottom <= pane.top || row.top >= pane.bottom) return []
      const x0=Math.max(0,Math.min(columns-1,Math.floor((row.left-pane.left)/pane.width*columns)))
      const x1=Math.max(x0+1,Math.min(columns,Math.ceil((row.right-pane.left)/pane.width*columns)))
      const y0=Math.max(0,Math.min(rows-1,Math.floor((row.top-pane.top)/pane.height*rows)))
      const y1=Math.max(y0+1,Math.min(rows,Math.ceil((row.bottom-pane.top)/pane.height*rows)))
      const result=[]
      for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) result.push(values[y*columns+x])
      return result
    }
    function coverCrop(sourceWidth, sourceHeight, paneWidth, paneHeight) {
      if (![sourceWidth, sourceHeight, paneWidth, paneHeight].every(value => Number.isFinite(value) && value > 0)) return null
      const ratio = paneWidth / paneHeight
      const width = Math.min(sourceWidth, sourceHeight * ratio)
      const height = Math.min(sourceHeight, sourceWidth / ratio)
      return { x: (sourceWidth - width) / 2, y: (sourceHeight - height) / 2, width, height }
    }
    const adaptiveProperties = ['--dsh-ta-tone', '--dsh-ta-base', '--dsh-ta-fg', '--dsh-ta-shadow', '--dsh-ta-cursor', '--dsh-ta-cursor-accent', '--dsh-ta-selection', '--dsh-ta-selection-fg']
    function clearRowStyle(row) {
      row.removeAttribute('data-dsh-ta-row')
      row.style.removeProperty('--dsh-ta-row-fg')
      row.style.removeProperty('--dsh-ta-row-shadow')
    }
    function clearAdaptiveStyle(target) {
      target.removeAttribute('data-dsh-ta-tone')
      target.removeAttribute('data-dsh-ta-harmony')
      for (const name of adaptiveProperties) target.style.removeProperty(name)
      for (const row of target.querySelectorAll('[data-dsh-ta-row]')) clearRowStyle(row)
    }
    function setStyle(target, property, value) {
      if (value) { if (target.style.getPropertyValue(property) !== value) target.style.setProperty(property, value) }
      else if (target.style.getPropertyValue(property)) target.style.removeProperty(property)
    }
    function applyAdaptiveStyle(target, tone, p) {
      if (p.harmony) target.setAttribute('data-dsh-ta-harmony', 'true')
      else target.removeAttribute('data-dsh-ta-harmony')
      target.setAttribute('data-dsh-ta-tone', tone)
      for (const [property,value] of [['--dsh-ta-tone',tone],['--dsh-ta-base',p.base],['--dsh-ta-fg',p.foreground],['--dsh-ta-shadow',p.shadow],['--dsh-ta-cursor',p.cursor],['--dsh-ta-cursor-accent',p.cursorAccent],['--dsh-ta-selection',p.selection],['--dsh-ta-selection-fg',p.selectionFg]]) setStyle(target,property,value)
    }
    function useAdaptiveText({ target, enabled, harmony, brightnessFactor, posterUrl, videoUrl, playing, pageVisible, posterRef, videoRef }) {
      const stateRef = useRef(null)
      const mediaKey = (posterUrl || '') + '|' + (videoUrl || '') + '|' + harmony + '|' + brightnessFactor
      useEffect(() => {
        if (!enabled || !pageVisible || !posterUrl) {
          clearAdaptiveStyle(target)
          if (!enabled) stateRef.current = null
          return undefined
        }
        if (stateRef.current?.mediaKey !== mediaKey) stateRef.current = { mediaKey, tone: null, hues: undefined }
        const state = stateRef.current
        // Transparent even while the first frame loads or sampling is blocked.
        applyAdaptiveStyle(target, state.tone?.tone || 'dark', wallpaperPalette(state.tone?.tone || 'dark', state.hues))
        const canvas = document.createElement('canvas')
        const columns=48, rows=64
        canvas.width=columns; canvas.height=rows
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return () => clearAdaptiveStyle(target)
        const poster = posterRef.current, video = videoRef.current
        const states = new WeakMap()
        let frameValues = null, palettes = null, scheduled = null
        const updateRows = () => {
          if (!frameValues || !palettes) return
          const pane = target.getBoundingClientRect(), now = performance.now()
          // Read all rectangles before writing styles to avoid layout thrashing.
          const visibleRows = [...target.querySelectorAll('.xterm-rows > div')].map(row => [row,row.getBoundingClientRect()])
          for (const [row,rect] of visibleRows) {
            const values=rowSample(frameValues,columns,rows,pane,rect)
            if (!values.length) { clearRowStyle(row); continue }
            const next=chooseTransparentTone(values,palettes,states.get(row),now)
            states.set(row,next)
            const p=palettes[next.tone]
            if (row.getAttribute('data-dsh-ta-row') !== next.tone) row.setAttribute('data-dsh-ta-row',next.tone)
            setStyle(row,'--dsh-ta-row-fg',p.foreground)
            setStyle(row,'--dsh-ta-row-shadow',p.shadow)
          }
        }
        const sample = () => {
          if (harmony && state.hues === undefined && poster?.complete && poster.naturalWidth > 0) {
            try { ctx.clearRect(0,0,columns,rows); ctx.drawImage(poster,0,0,columns,rows); state.hues=extractWallpaperHues(samplePixels(ctx.getImageData(0,0,columns,rows).data)) }
            catch { state.hues=null }
          }
          const moving=playing && video?.readyState >= 2 && video.videoWidth > 0
          const source=moving?video:poster
          if (!source || (!moving && !poster.complete)) return
          const sw=moving?video.videoWidth:poster.naturalWidth, sh=moving?video.videoHeight:poster.naturalHeight
          const rect=target.getBoundingClientRect(), crop=coverCrop(sw,sh,rect.width,rect.height)
          if (!crop) return
          try {
            ctx.clearRect(0,0,columns,rows)
            ctx.drawImage(source,crop.x,crop.y,crop.width,crop.height,0,0,columns,rows)
            frameValues=samplePixels(ctx.getImageData(0,0,columns,rows).data).map(rgb=>luminance(...rgb) * brightnessFactor)
            palettes={dark:wallpaperPalette('dark',harmony?state.hues:null),light:wallpaperPalette('light',harmony?state.hues:null)}
            state.tone=chooseTransparentTone(frameValues,palettes,state.tone,performance.now())
            applyAdaptiveStyle(target,state.tone.tone,palettes[state.tone.tone])
            updateRows()
          } catch { /* Keep the transparent default if media is not sampleable. */ }
        }
        const onRowsChanged=records=>{
          if (scheduled !== null || !records.some(record => record.target instanceof Element && (record.target.closest('.xterm-rows') || [...record.addedNodes].some(node=>node instanceof Element && (node.matches('.xterm-rows') || node.querySelector('.xterm-rows')))))) return
          scheduled=window.requestAnimationFrame(()=>{scheduled=null;updateRows()})
        }
        const observer=new MutationObserver(onRowsChanged)
        observer.observe(target,{subtree:true,childList:true})
        poster?.addEventListener('load',sample)
        video?.addEventListener('loadeddata',sample)
        const resize=typeof ResizeObserver==='function'?new ResizeObserver(sample):null
        resize?.observe(target)
        const timer=playing?window.setInterval(sample,200):null
        sample()
        return ()=>{
          observer.disconnect()
          if (scheduled!==null) window.cancelAnimationFrame(scheduled)
          poster?.removeEventListener('load',sample)
          video?.removeEventListener('loadeddata',sample)
          resize?.disconnect()
          if(timer!==null) window.clearInterval(timer)
          clearAdaptiveStyle(target)
        }
      }, [target, enabled, mediaKey, playing, pageVisible])
    }

    // Every pane width and source orientation keeps the original full-bleed look.
    // The backdrop always fills the terminal; narrow panes must not letterbox it.
    const BACKDROP_FIT = 'cover'
    const AMBIENCE_COMMAND_EVENT = 'dsh-terminal-beautify:command'
    const COMMAND_PAUSE_BACKDROP = 'pause-backdrop'
    const COMMAND_PLAY_BACKDROP = 'play-backdrop'
    const COMMAND_OPEN_LIBRARY = 'open-backdrop-library'

    function dispatchAmbienceCommand(command) {
      if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return
      try { window.dispatchEvent(new CustomEvent(AMBIENCE_COMMAND_EVENT, { detail: command })) } catch {}
    }

    function isAmbienceCommand(command) {
      return command === COMMAND_PAUSE_BACKDROP || command === COMMAND_PLAY_BACKDROP || command === COMMAND_OPEN_LIBRARY
    }

    function subscribeAmbienceCommands(handler) {
      if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || typeof handler !== 'function') return () => {}
      const listener = event => {
        if (isAmbienceCommand(event?.detail)) handler(event.detail)
      }
      window.addEventListener(AMBIENCE_COMMAND_EVENT, listener)
      return () => window.removeEventListener(AMBIENCE_COMMAND_EVENT, listener)
    }

    // The settings section lives outside every terminal portal. These tiny stores
    // relay commands one way and aggregate playback/availability the other way.
    const surfaceViews = new Map()
    const surfaceViewListeners = new Set()
    let surfaceSequence = 0
    let controlSnapshot = null

    // Pause/play is one window-wide choice, not a per-component detail. A
    // terminal tab or a split pane can be unmounted and later reopened; the
    // shared value keeps that new surface from overriding what the person
    // chose in Settings. `null` means "use the default" (play unless the
    // system asks for reduced motion), `true` means play and `false` means
    // pause. It is intentionally session memory, not a saved preference.
    const playbackPreferenceListeners = new Set()
    let playbackPreference = null

    function getAmbiencePlaybackPreference() {
      return playbackPreference
    }

    function writeAmbiencePlaybackPreference(next) {
      if (next !== null && next !== true && next !== false) return false
      if (playbackPreference === next) return false
      playbackPreference = next
      for (const listener of Array.from(playbackPreferenceListeners)) {
        try { listener(next) } catch {}
      }
      return true
    }

    function subscribeAmbiencePlaybackPreference(listener) {
      if (typeof listener !== 'function') return () => {}
      playbackPreferenceListeners.add(listener)
      return () => { playbackPreferenceListeners.delete(listener) }
    }

    function useAmbiencePlaybackPreference() {
      const [value, setValue] = useState(() => getAmbiencePlaybackPreference())
      useEffect(() => subscribeAmbiencePlaybackPreference(setValue), [])
      return value
    }

    function computeAmbienceControlSnapshot() {
      const views = Array.from(surfaceViews.values())
      const videos = views.filter(view => view.hasVideo === true)
      const playingVideos = videos.filter(view => view.playing === true)
      return Object.freeze({
        terminalReady: views.length > 0,
        hasVideo: videos.length > 0,
        videoUnavailable: videos.length > 0 && videos.every(view => view.failed === true),
        shouldPause: views.some(view => view.shouldPause === true),
        libraryOpen: views.some(view => view.managerOpen === true),
        mode: videos.length > 0
          ? 'video'
          : views.some(view => view.mode === 'image') ? 'image' : views.some(view => view.mode === 'loading') ? 'loading' : 'none',
        playing: playingVideos.length > 0,
        pausedByUser: views.some(view => view.pausedByUser === true),
        videoCount: videos.length,
        playingCount: playingVideos.length,
      })
    }

    function getAmbienceControlSnapshot() {
      if (controlSnapshot === null) controlSnapshot = computeAmbienceControlSnapshot()
      return controlSnapshot
    }

    function notifyAmbienceControl() {
      controlSnapshot = null
      const snapshot = getAmbienceControlSnapshot()
      for (const listener of Array.from(surfaceViewListeners)) {
        try { listener(snapshot) } catch {}
      }
    }

    function publishAmbienceSurface(id, next) {
      if (typeof id !== 'string' || id === '') return false
      const view = {
        hasVideo: next?.hasVideo === true,
        failed: next?.failed === true,
        shouldPause: next?.shouldPause === true,
        managerOpen: next?.managerOpen === true,
        mode: typeof next?.mode === 'string' ? next.mode : 'none',
        playing: next?.playing === true,
        pausedByUser: next?.pausedByUser === true,
      }
      const previous = surfaceViews.get(id)
      if (previous !== undefined && previous.hasVideo === view.hasVideo && previous.failed === view.failed
        && previous.shouldPause === view.shouldPause && previous.managerOpen === view.managerOpen && previous.mode === view.mode
        && previous.playing === view.playing && previous.pausedByUser === view.pausedByUser) return false
      surfaceViews.set(id, view)
      notifyAmbienceControl()
      return true
    }

    function removeAmbienceSurface(id) {
      if (!surfaceViews.delete(id)) return false
      notifyAmbienceControl()
      return true
    }

    function subscribeAmbienceControls(listener) {
      if (typeof listener !== 'function') return () => {}
      surfaceViewListeners.add(listener)
      return () => surfaceViewListeners.delete(listener)
    }

    function useAmbienceControlSnapshot() {
      const [snapshot, setSnapshot] = useState(() => getAmbienceControlSnapshot())
      useEffect(() => subscribeAmbienceControls(setSnapshot), [])
      return snapshot
    }

    // Several terminal panes may stay visible at once (for example, a horizontal
    // split or an Agent-opened terminal beside a person-opened one). One pane
    // changes the shared backdrop library; every other pane must show the new
    // backdrop immediately, without waiting for a window focus or visibility
    // event. The bus only relays server payloads and never echoes them back to
    // the surface that produced them.
    const ambiencePayloadListeners = new Set()

    function subscribeAmbiencePayloads(ownerId, listener) {
      if (typeof listener !== 'function') return () => {}
      const entry = { ownerId, listener }
      ambiencePayloadListeners.add(entry)
      return () => { ambiencePayloadListeners.delete(entry) }
    }

    function publishAmbiencePayload(ownerId, payload) {
      if (payload === null || typeof payload !== 'object') return false
      if (payload.library === undefined && payload.manifest === undefined) return false
      let delivered = false
      for (const entry of Array.from(ambiencePayloadListeners)) {
        if (entry.ownerId === ownerId) continue
        try {
          entry.listener(payload)
          delivered = true
        } catch {}
      }
      return delivered
    }

    /** Map the live terminal state to the playback action shown in Settings. */
    function playbackControlState(view, beautified) {
      const terminalReady = view?.terminalReady === true
      const hasVideo = view?.hasVideo === true
      const unavailable = view?.videoUnavailable === true
      const available = beautified === true && terminalReady && hasVideo && !unavailable
      const playing = view?.playing === true
      const pausedByUser = view?.pausedByUser === true
      const shouldPause = view?.shouldPause === true
      let descKey = 'settingsPlaybackDescOff'
      if (beautified !== true) descKey = 'settingsPlaybackDescOff'
      else if (!terminalReady) descKey = 'settingsPlaybackDescNoTerminal'
      else if (!hasVideo) {
        descKey = view?.mode === 'image' ? 'settingsPlaybackDescImage' : view?.mode === 'loading' ? 'settingsPlaybackDescLoading' : 'settingsPlaybackDescNone'
      } else if (unavailable) descKey = 'settingsPlaybackDescUnavailable'
      else if (pausedByUser) descKey = 'settingsPlaybackDescPaused'
      else if (playing) {
        const videoCount = Number(view?.videoCount)
        const playingCount = Number(view?.playingCount)
        descKey = Number.isFinite(videoCount) && Number.isFinite(playingCount) && videoCount > 1 && playingCount < videoCount
          ? 'settingsPlaybackDescPartial'
          : 'settingsPlaybackDescPlaying'
      } else descKey = 'settingsPlaybackDescPaused'
      // The pre-1.5 snapshots did not publish real playback state. Keep their
      // shouldPause-only contract working for third-party callers and fixtures.
      if (available && !pausedByUser && !playing && view?.playing === undefined && shouldPause) descKey = 'settingsPlaybackDescPlaying'
      return {
        available,
        labelKey: available
          ? (pausedByUser ? 'playAmbience' : (playing || (view?.playing === undefined && shouldPause)) ? 'pauseAmbience' : 'playAmbience')
          : 'pauseAmbience',
        descKey,
      }
    }

    /** Map the live terminal state to the backdrop-library action shown in Settings. */
    function backdropControlState(view, beautified) {
      const terminalReady = view?.terminalReady === true
      const available = beautified === true && terminalReady
      return {
        available,
        descKey: beautified !== true ? 'settingsBackdropDescOff' : !terminalReady ? 'settingsBackdropDescNoTerminal' : 'settingsBackdropDesc',
      }
    }

    /** Snapshot the FileList before clearing the input: clearing value empties the live FileList. */
    function takeSelectedFiles(event) {
      const input = event?.currentTarget || event?.target
      const files = input && input.files ? Array.from(input.files) : []
      if (input) {
        try { input.value = '' } catch {}
      }
      return files
    }

    function fileKind(file) {
      const type = String(file.type || '')
      if (type.startsWith('video/')) return 'video'
      if (type.startsWith('image/')) return 'image'
      const name = String(file.name || '').toLowerCase()
      if (/\.(mp4|m4v|mov|webm|mkv|avi|wmv|flv|mpg|mpeg|ts|3gp)$/u.test(name)) return 'video'
      if (/\.(jpg|jpeg|png|webp|bmp|gif|tif|tiff|avif)$/u.test(name)) return 'image'
      return 'auto'
    }

    function uploadOne(file, onProgress) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        const url = API_BASE + '/upload?filename=' + encodeURIComponent(file.name || 'background') + '&kind=' + encodeURIComponent(fileKind(file))
        xhr.open('POST', url, true)
        xhr.withCredentials = true
        xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream')
        xhr.upload.addEventListener('progress', event => { if (event.lengthComputable && event.total > 0) onProgress(event.loaded / event.total) })
        xhr.addEventListener('load', () => {
          let payload = null
          try { payload = JSON.parse(xhr.responseText || '{}') } catch {}
          if (xhr.status >= 200 && xhr.status < 300) { onProgress(1); resolve(payload) }
          else reject(makeError(xhr.status, payload))
        })
        xhr.addEventListener('error', () => { const error = new Error('Network error'); error.code = 'network-error'; reject(error) })
        xhr.addEventListener('abort', () => { const error = new Error('Upload cancelled'); error.code = 'upload-aborted'; reject(error) })
        xhr.addEventListener('timeout', () => { const error = new Error('Upload timed out'); error.code = 'processing-timeout'; reject(error) })
        xhr.send(file)
      })
    }

    function normalizeMedia(value) {
      const mode = value?.mode === 'video' || value?.mode === 'image' ? value.mode : 'none'
      const video = typeof value?.video === 'string' ? value.video : ''
      const poster = typeof value?.poster === 'string' ? value.poster : ''
      const rawAspect = Number(value?.sourceAspect)
      const sourceAspect = Number.isFinite(rawAspect) && rawAspect > 0 ? Math.round(rawAspect * 10000) / 10000 : 0
      if (mode === 'video' && video !== '') return { mode: 'video', video, poster, sourceAspect }
      if (mode === 'image' && poster !== '') return { mode: 'image', video: '', poster, sourceAspect }
      return { mode: 'none', video: '', poster: '', sourceAspect: 0 }
    }

    function sameMedia(previous, next) {
      return previous.mode === next.mode && previous.video === next.video && previous.poster === next.poster && previous.sourceAspect === next.sourceAspect
    }

    function normalizeLibrary(value) {
      if (!value || !Array.isArray(value.entries)) return { activeId: BUILTIN_ID, entries: [] }
      return { activeId: typeof value.activeId === 'string' ? value.activeId : BUILTIN_ID, entries: value.entries.filter(entry => entry && typeof entry.id === 'string') }
    }

    const targetKeys = new WeakMap()
    let targetSequence = 0
    function keyFor(target) {
      let key = targetKeys.get(target)
      if (key === undefined) {
        targetSequence += 1
        key = 'terminal-ambience-host-' + targetSequence
        targetKeys.set(target, key)
      }
      return key
    }

    function sameTargets(previous, next) {
      return previous.length === next.length && previous.every((target, index) => target === next[index])
    }

    function computedVisibilityHidden(target) {
      if (typeof window === 'undefined' || typeof window.getComputedStyle !== 'function') return false
      let node = target
      while (node !== null && node !== undefined && node.nodeType === 1) {
        let style = null
        try { style = window.getComputedStyle(node) } catch {}
        if (style !== null && (style.display === 'none' || style.visibility === 'hidden'
          || style.visibility === 'collapse' || style.contentVisibility === 'hidden')) return true
        node = node.parentElement
      }
      return false
    }

    // Right-sidebar collapse leaves terminal panels laid out and merely flips
    // visibility on docked ancestors. getClientRects() alone still sees those
    // off-screen panels, so use the browser's rendered-visibility check (with a
    // computed-style fallback for older engines and DOM shims).
    function isVisibleTerminalTarget(target) {
      if (target === null || typeof target !== 'object' || target.isConnected !== true) return false
      // A restored tab whose saved terminal no longer exists still renders an
      // empty-state <section data-sidebar-terminal> with a "New terminal"
      // button. That placeholder is visible but has no terminal surface, so it
      // must not mount a backdrop or count as a ready terminal in Settings.
      if (typeof target.querySelector === 'function') {
        try {
          if (target.querySelector('.xterm') === null) return false
        } catch {}
      }
      if (typeof target.getClientRects === 'function') {
        let rects = null
        try { rects = target.getClientRects() } catch {}
        if (rects !== null && rects.length === 0) return false
      }
      if (typeof target.checkVisibility === 'function') {
        try {
          if (!target.checkVisibility({
            checkVisibilityCSS: true,
            visibilityProperty: true,
            contentVisibilityAuto: true,
          })) return false
          return true
        } catch {}
      }
      return !computedVisibilityHidden(target)
    }

    function chooseAmbienceTarget(targets, activeElement = null) {
      const list = Array.from(targets || [])
      if (list.length <= 1) return list[0] || null
      if (activeElement !== null && activeElement !== undefined) {
        const focused = list.find(target => typeof target.contains === 'function' && target.contains(activeElement))
        if (focused !== undefined) return focused
      }
      // Dockkit marks the focused pane: the docked pane active on its host or a
      // raised floating pane. Its attributes are present in both Web 0.4 and the
      // Desktop 0.3 runtime.
      const active = list.find(target => typeof target.closest === 'function'
        && target.closest('[data-dockkit-pane-active], [data-dockkit-float-active]') !== null)
      return active ?? list[0] ?? null
    }

    function scanTargets() {
      if (typeof document === 'undefined') return []
      return Array.from(document.querySelectorAll('[data-sidebar-terminal]'))
        .filter(isVisibleTerminalTarget)
    }

    /** Track every mounted terminal surface without depending on a specific sidebar tab id. */
    function useTerminalTargets() {
      const [targets, setTargets] = useState([])
      useEffect(() => {
        let frame = 0
        const scan = () => {
          frame = 0
          const next = scanTargets()
          setTargets(previous => sameTargets(previous, next) ? previous : next)
        }
        const schedule = () => { if (frame === 0) frame = window.requestAnimationFrame(scan) }
        const observer = new MutationObserver(schedule)
        // The right sidebar reveals and hides docked panes through these
        // attributes, not only through `hidden` on the tab cell.
        observer.observe(document.body, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['hidden', 'aria-hidden', 'inert', 'data-sidebar-right-open'],
        })
        const onPanelTransitionEnd = event => {
          const target = event?.target
          if (target && typeof target.closest === 'function' && target.closest('[data-sidebar-right-panel]') !== null) schedule()
        }
        window.addEventListener('resize', schedule, { passive: true })
        // Closing the sidebar delays visibility:hidden until its slide finishes;
        // no observed attribute changes at that point, so scan once more when the
        // panel transition settles.
        window.addEventListener('transitionend', onPanelTransitionEnd, true)
        window.addEventListener('transitioncancel', onPanelTransitionEnd, true)
        schedule()
        return () => {
          observer.disconnect()
          window.removeEventListener('resize', schedule)
          window.removeEventListener('transitionend', onPanelTransitionEnd, true)
          window.removeEventListener('transitioncancel', onPanelTransitionEnd, true)
          if (frame !== 0) window.cancelAnimationFrame(frame)
        }
      }, [])
      return targets
    }

    function usePrefersReducedMotion() {
      const [reduced, setReduced] = useState(() =>
        typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined
        const query = window.matchMedia('(prefers-reduced-motion: reduce)')
        const update = () => setReduced(query.matches)
        update()
        query.addEventListener('change', update)
        return () => query.removeEventListener('change', update)
      }, [])
      return reduced
    }

    function usePageVisible() {
      const [visible, setVisible] = useState(() => typeof document === 'undefined' || !document.hidden)
      useEffect(() => {
        const update = () => setVisible(!document.hidden)
        update()
        document.addEventListener('visibilitychange', update)
        return () => document.removeEventListener('visibilitychange', update)
      }, [])
      return visible
    }

    function PlayIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M4.6 2.9c0-.84.92-1.36 1.65-.94l8.02 4.74c.7.41.7 1.42 0 1.83l-8.02 4.74c-.73.42-1.65-.1-1.65-.94V2.9Z', fill: 'currentColor' }))
    }

    function PauseIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
        h('rect', { x: 3.2, y: 2.6, width: 3.35, height: 10.8, rx: 1.25, fill: 'currentColor' }),
        h('rect', { x: 9.45, y: 2.6, width: 3.35, height: 10.8, rx: 1.25, fill: 'currentColor' }))
    }

    function GalleryIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('rect', { x: 1.8, y: 3, width: 12.4, height: 10, rx: 2 }),
        h('circle', { cx: 5.1, cy: 6.1, r: 1.05, fill: 'currentColor', stroke: 'none' }),
        h('path', { d: 'M2.6 11.4 5.9 8.7c.35-.27.84-.25 1.16.05l1.55 1.45 1.25-1.1c.35-.31.87-.29 1.2.04l2.1 2.15' }))
    }

    function PlusIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' },
        h('path', { d: 'M8 3v10M3 8h10' }))
    }

function DownloadIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M8 2.4v8.2' }),
        h('path', { d: 'M4.8 7.6 8 10.8l3.2-3.2' }),
        h('path', { d: 'M2.8 13.2h10.4' }))
    }

    function CloseIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' },
        h('path', { d: 'M4 4l8 8M12 4l-8 8' }))
    }

    function CheckIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 2.1, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M3.2 8.4l3 2.8 6.4-6.6' }))
    }

    function SparkleIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false', fill: 'none', stroke: 'currentColor', strokeWidth: 1.35, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M7 2.1 8.3 5.9 12.1 7.2 8.3 8.5 7 12.3 5.7 8.5 1.9 7.2 5.7 5.9 7 2.1Z' }),
        h('path', { d: 'm12.5 10.1.55 1.55 1.55.55-1.55.55-.55 1.55-.55-1.55-1.55-.55 1.55-.55.55-1.55Z' }))
    }

    /** One ambient backdrop and its self-service library attached to one xterm surface. */
    function AmbienceSurface({ t, target, beautified }) {
      const [media, setMedia] = useState(null)
      const [inView, setInView] = useState(false)
      const [readyFor, setReadyFor] = useState('')
      const [failedFor, setFailedFor] = useState('')
      const [blockedFor, setBlockedFor] = useState('')
      const [playingFor, setPlayingFor] = useState('')
      const [managerOpen, setManagerOpen] = useState(false)
      const [library, setLibrary] = useState(null)
      const [limits, setLimits] = useState(null)
      const [libraryLoading, setLibraryLoading] = useState(false)
      const [notice, setNotice] = useState(null)
      const [busy, setBusy] = useState(null)
      const [confirmId, setConfirmId] = useState(null)
      const [dragActive, setDragActive] = useState(false)
      const [toolsPath, setToolsPath] = useState('')
      const surfaceIdRef = useRef(null)
      if (surfaceIdRef.current === null) {
        surfaceSequence += 1
        surfaceIdRef.current = 'ambience-surface-' + surfaceSequence
      }
      const videoRef = useRef(null)
      const posterRef = useRef(null)
      const [adaptive] = useAdaptivePreference()
      const [harmony] = useHarmonyPreference()
      const [brightness] = useBrightnessPreference()
      const fileInputRef = useRef(null)
      const returnFocusRef = useRef(null)
      const closeButtonRef = useRef(null)
      const dragDepth = useRef(0)
      const reducedMotion = usePrefersReducedMotion()
      const pageVisible = usePageVisible()
      const text = useCallback(key => typeof t === 'function' ? t(key) : key, [t])
      const mediaTools = useMediaTools()
      const ambienceControl = useAmbienceControlSnapshot()
      const libraryOpenAnywhere = ambienceControl.libraryOpen === true
      const playbackPreference = useAmbiencePlaybackPreference()

      const posterUrl = media?.poster ? MEDIA_BASE + 'poster.webp?v=' + encodeURIComponent(media.poster) : null
      const videoUrl = media?.mode === 'video' && media.video ? MEDIA_BASE + 'ambience.mp4?v=' + encodeURIComponent(media.video) : null
      const ready = videoUrl !== null && readyFor === videoUrl
      const failed = videoUrl !== null && failedFor === videoUrl
      const blocked = videoUrl !== null && blockedFor === videoUrl
      const playing = videoUrl !== null && playingFor === videoUrl
      const beautyOn = beautified === true
      const brightnessView = wallpaperBrightness(brightness)
      useWallpaperBrightness(target, beautyOn && adaptive, brightness)
      useAdaptiveText({ target, enabled: beautyOn && adaptive, harmony, brightnessFactor: brightnessView.factor, posterUrl, videoUrl, playing, pageVisible, posterRef, videoRef })
      const active = beautyOn && (playbackPreference === null ? !reducedMotion : playbackPreference)
      const shouldPause = beautyOn && active && !blocked && !failed
      const toolsControl = toolsControlState(mediaTools.tools, mediaTools.pending, mediaTools.loading)
      const canUpload = canUploadWithTools({ busy, libraryLoading, toolsLoading: mediaTools.loading, library, tools: mediaTools.tools, toolsPending: mediaTools.pending })

      // Publish the facts the Settings section can observe. The terminal itself stays
      // the owner of playback so commands never reach into its DOM.
      useEffect(() => {
        publishAmbienceSurface(surfaceIdRef.current, {
          hasVideo: videoUrl !== null,
          failed,
          shouldPause,
          managerOpen,
          mode: media?.mode ?? 'none',
          playing,
          pausedByUser: playbackPreference === false,
        })
      }, [videoUrl, failed, shouldPause, managerOpen, media?.mode, playing, playbackPreference])

      useEffect(() => () => { removeAmbienceSurface(surfaceIdRef.current) }, [])

      const applyPayload = (payload, broadcast = true) => {
        if (payload?.limits) setLimits(payload.limits)
        if (payload?.library) setLibrary(normalizeLibrary(payload.library))
        if (payload?.manifest) {
          const next = normalizeMedia(payload.manifest)
          setMedia(previous => previous !== null && sameMedia(previous, next) ? previous : next)
        }
        if (broadcast) publishAmbiencePayload(surfaceIdRef.current, payload)
      }

      // Apply a change made in another visible terminal pane (split view, an
      // Agent-opened terminal or another active Surface) without re-broadcasting.
      useEffect(() => subscribeAmbiencePayloads(surfaceIdRef.current, payload => {
        applyPayload(payload, false)
      }), [])

      useEffect(() => {
        let disposed = false
        let controller = null
        const load = async () => {
          controller?.abort()
          const current = new AbortController()
          controller = current
          try {
            const response = await fetch(MEDIA_BASE + 'manifest.json', { cache: 'no-store', credentials: 'same-origin', signal: current.signal })
            const payload = await readApi(response)
            if (disposed || current.signal.aborted) return
            // `/media/manifest.json` returns the media object directly, unlike
            // the library payload which nests it under `manifest`. Normalize it
            // here instead of feeding it to applyPayload (that would wait forever
            // for a missing `.manifest` field). Refreshes also stay local: every
            // surface gets the same focus/visibility event and reloads its own.
            const next = normalizeMedia(payload)
            setMedia(previous => previous !== null && sameMedia(previous, next) ? previous : next)
          } catch (error) {
            if (disposed || error?.name === 'AbortError') return
            setMedia(previous => previous === null ? { mode: 'none', video: '', poster: '', sourceAspect: 0 } : previous)
          }
        }
        const onFocus = () => { void load() }
        const onVisibility = () => { if (!document.hidden) void load() }
        void load()
        window.addEventListener('focus', onFocus)
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          disposed = true
          controller?.abort()
          window.removeEventListener('focus', onFocus)
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [])

      useEffect(() => {
        if (beautified) return
        setManagerOpen(false)
        setConfirmId(null)
        setDragActive(false)
        dragDepth.current = 0
        setReadyFor('')
        setPlayingFor('')
        setBlockedFor('')
        setFailedFor('')
        const video = videoRef.current
        if (video !== null) video.pause()
      }, [beautified])

      useEffect(() => {
        const video = videoRef.current
        if (video !== null) { video.muted = true; video.defaultMuted = true }
      }, [videoUrl, beautified])

      useEffect(() => {
        const video = videoRef.current
        if (video === null || typeof IntersectionObserver !== 'function') { setInView(video !== null); return undefined }
        setInView(false)
        const observer = new IntersectionObserver(entries => {
          const entry = entries[entries.length - 1]
          setInView(entry !== undefined && entry.isIntersecting && entry.intersectionRatio > 0)
        }, { threshold: [0, 0.01] })
        observer.observe(video)
        return () => observer.disconnect()
      }, [videoUrl, beautified])

      useEffect(() => {
        const video = videoRef.current
        if (video === null || videoUrl === null) return undefined
        if (!active || !inView || !pageVisible || managerOpen || !ready || failed || libraryOpenAnywhere) {
          video.pause()
          return undefined
        }
        let current = true
        const promise = video.play()
        if (promise !== undefined && typeof promise.then === 'function') {
          promise.then(() => { if (current) { setPlayingFor(videoUrl); setBlockedFor('') } }).catch(error => {
            if (current && error?.name !== 'AbortError') { setPlayingFor(''); setBlockedFor(videoUrl) }
          })
        }
        return () => { current = false }
      }, [active, inView, pageVisible, managerOpen, ready, failed, videoUrl, libraryOpenAnywhere])

      const pausePlayback = useCallback(() => {
        const video = videoRef.current
        if (video === null || videoUrl === null || failed || !beautified) return
        writeAmbiencePlaybackPreference(false)
        video.pause()
      }, [beautified, failed, videoUrl])

      const playPlayback = useCallback(() => {
        const video = videoRef.current
        if (video === null || videoUrl === null || failed || !beautified) return
        writeAmbiencePlaybackPreference(true)
        setBlockedFor('')
        const promise = video.play()
        if (promise !== undefined && typeof promise.catch === 'function') {
          promise.catch(error => { if (error?.name !== 'AbortError') setBlockedFor(videoUrl) })
        }
      }, [beautified, failed, videoUrl])

      const openLibraryFromCommand = useCallback(() => {
        if (!beautified || managerOpen) return
        if (typeof document !== 'undefined') {
          const visibleTargets = scanTargets()
          if (!visibleTargets.includes(target)) return
          // A split sidebar can show two terminals at once. Only the pane the
          // person is working in opens the shared modal; a command that reaches
          // every surface must not stack two dialog layers on top of each other.
          if (visibleTargets.length > 1 && target !== chooseAmbienceTarget(visibleTargets, document.activeElement)) return
          const focused = document.activeElement
          returnFocusRef.current = focused !== null && focused !== undefined && focused !== document.body ? focused : null
        }
        setConfirmId(null)
        setNotice(null)
        setManagerOpen(true)
      }, [beautified, managerOpen, target])

      useEffect(() => subscribeAmbienceCommands(command => {
        if (command === COMMAND_PAUSE_BACKDROP) pausePlayback()
        else if (command === COMMAND_PLAY_BACKDROP) playPlayback()
        else if (command === COMMAND_OPEN_LIBRARY) openLibraryFromCommand()
      }), [pausePlayback, playPlayback, openLibraryFromCommand])

      const restoreFocusAfterLibrary = useCallback(() => {
        const previous = returnFocusRef.current
        returnFocusRef.current = null
        window.requestAnimationFrame(() => {
          if (previous && previous.isConnected === true && typeof previous.focus === 'function') { previous.focus(); return }
          const fallback = typeof target.querySelector === 'function' ? target.querySelector('.xterm-helper-textarea') : null
          if (fallback && typeof fallback.focus === 'function') fallback.focus()
        })
      }, [target])

      useEffect(() => {
        if (!beautified || !managerOpen) return undefined
        let alive = true
        const controller = new AbortController()
        setLibraryLoading(true)
        fetch(API_BASE + '/library', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal })
          .then(response => readApi(response))
          .then(payload => {
            if (!alive) return
            applyPayload(payload)
          })
          .catch(error => {
            if (!alive || error?.name === 'AbortError') return
            setNotice({ tone: 'error', text: errorText(error, text) })
          })
          .finally(() => { if (alive) setLibraryLoading(false) })
        return () => { alive = false; controller.abort() }
      }, [managerOpen, beautified])

      useEffect(() => {
        if (!beautified || !managerOpen) return undefined
        void mediaTools.refresh()
        return undefined
      }, [managerOpen, beautified, mediaTools.refresh])

      useEffect(() => {
        if (beautified && managerOpen) { closeButtonRef.current?.focus() }
      }, [managerOpen, beautified])

      useEffect(() => {
        if (!beautified || !managerOpen) return undefined
        const onKeyDown = event => {
          if (event.key !== 'Escape') return
          event.preventDefault(); event.stopPropagation()
          if (confirmId !== null) { setConfirmId(null); return }
          setManagerOpen(false)
          restoreFocusAfterLibrary()
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => window.removeEventListener('keydown', onKeyDown, true)
      }, [managerOpen, confirmId, beautified, restoreFocusAfterLibrary])

      const displayName = entry => entry.origin === 'builtin' ? text('builtinName') : (entry.name || entry.originalName || text('backdropFallback'))

      const closeManager = () => {
        setManagerOpen(false)
        setConfirmId(null)
        setDragActive(false)
        dragDepth.current = 0
        restoreFocusAfterLibrary()
      }

async function handleInstallTools() {
        setConfirmId(null)
        setNotice(null)
        const next = await mediaTools.install()
        if (next !== null) setNotice({ tone: 'ok', text: text('toolsInstalledNotice') })
      }

      async function handleUseToolsPath(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        setConfirmId(null)
        setNotice(null)
        const next = await mediaTools.select(toolsPath)
        if (next !== null) {
          setToolsPath('')
          setNotice({ tone: 'ok', text: text('toolsChosenNotice') })
        }
      }

      const handleRetryTools = () => {
        setNotice(null)
        void mediaTools.refresh()
      }

      async function handleFiles(fileList) {
        const files = Array.from(fileList || [])
        if (files.length === 0 || !canUpload) return
        setConfirmId(null)
        setNotice(null)
        const failures = []
        let lastAdded = ''
        let toolsLost = false
        for (let index = 0; index < files.length; index += 1) {
          const file = files[index]
          if (file.size === 0) { failures.push((file.name || 'file') + ': ' + text('errorEmpty')); continue }
          if (limits?.maxUploadBytes && file.size > limits.maxUploadBytes) { failures.push((file.name || 'file') + ': ' + text('errorTooLarge')); continue }
          setBusy({ action: 'upload', name: file.name || 'background', index, total: files.length, progress: 0, phase: 'uploading' })
          try {
            const payload = await uploadOne(file, ratio => {
              setBusy(previous => previous && previous.action === 'upload' ? { ...previous, progress: ratio, phase: ratio >= 1 ? 'processing' : 'uploading' } : previous)
            })
            applyPayload(payload)
            lastAdded = payload?.entry?.name || file.name || ''
          } catch (error) {
            failures.push((file.name || 'file') + ': ' + errorText(error, text))
            if (error?.code === 'ffmpeg-unavailable') toolsLost = true
          }
        }
        setBusy(null)
        if (toolsLost) {
          mediaTools.markUnavailable()
          void mediaTools.refresh()
        }
        if (failures.length > 0) {
          setNotice({ tone: 'error', text: failures.join('  ·  ') + (lastAdded ? '  ·  ' + text('addedAndApplied') + ' ' + lastAdded : '') })
        } else if (lastAdded) {
          setNotice({ tone: 'ok', text: text('addedAndApplied') + ' ' + lastAdded })
        }
      }

      async function handleSelect(entry) {
        if (busy !== null || library?.activeId === entry.id) return
        const name = displayName(entry)
        setConfirmId(null)
        setNotice(null)
        setBusy({ action: 'select', name })
        try {
          const response = await fetch(API_BASE + '/select', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: entry.id }) })
          const payload = await readApi(response)
          applyPayload(payload)
          setNotice({ tone: 'ok', text: text('selectedApplied') + ' ' + name })
        } catch (error) {
          setNotice({ tone: 'error', text: errorText(error, text) })
        } finally { setBusy(null) }
      }

      async function handleDelete(entry) {
        if (busy !== null || entry.origin === 'builtin') return
        if (confirmId !== entry.id) { setConfirmId(entry.id); setNotice(null); return }
        const name = displayName(entry)
        setNotice(null)
        setBusy({ action: 'delete', name })
        try {
          const response = await fetch(API_BASE + '/delete?id=' + encodeURIComponent(entry.id), { method: 'DELETE', credentials: 'same-origin' })
          const payload = await readApi(response)
          applyPayload(payload)
          setConfirmId(null)
          setNotice({ tone: 'ok', text: text('deleted') + ' ' + name })
        } catch (error) {
          setNotice({ tone: 'error', text: errorText(error, text) })
        } finally { setBusy(null) }
      }

      const hasDraggedFiles = event => Array.from(event.dataTransfer?.types || []).includes('Files')
      const onDrop = event => {
        event.preventDefault()
        dragDepth.current = 0
        setDragActive(false)
        if (!canUpload) return
        void handleFiles(Array.from(event.dataTransfer?.files || []))
      }

      let statusNode = null
      if (busy !== null) {
        let message
        if (busy.action === 'upload') {
          const percent = Math.round((busy.progress || 0) * 100)
          const batch = busy.total > 1 ? ' (' + (busy.index + 1) + '/' + busy.total + ')' : ''
          message = (percent >= 100 || busy.phase === 'processing')
            ? text('processing') + ' ' + busy.name + batch
            : text('uploading') + ' ' + busy.name + ' ' + percent + '%' + batch
        } else if (busy.action === 'select') {
          message = text('applying') + ' ' + busy.name
        } else {
          message = text('processing') + ' ' + busy.name
        }
        statusNode = h('div', { className: 'dsh-ta-status', 'data-tone': 'busy', role: 'status', 'aria-live': 'polite' }, h('span', { className: 'dsh-ta-spinner', 'aria-hidden': 'true' }), h('span', { className: 'dsh-ta-status-text' }, message))
      } else if (libraryLoading && notice === null) {
        statusNode = h('div', { className: 'dsh-ta-status', 'data-tone': 'busy', role: 'status', 'aria-live': 'polite' }, h('span', { className: 'dsh-ta-spinner', 'aria-hidden': 'true' }), h('span', { className: 'dsh-ta-status-text' }, text('loadingLibrary')))
      } else if (notice !== null) {
        statusNode = h('div', { className: 'dsh-ta-status', 'data-tone': notice.tone, role: notice.tone === 'error' ? 'alert' : 'status', 'aria-live': 'polite' }, h('span', { className: 'dsh-ta-status-text' }, notice.text))
      }

      let galleryNode
      if (library === null) {
        galleryNode = h('div', { className: 'dsh-ta-empty' },
          libraryLoading && h('span', { className: 'dsh-ta-spinner', 'aria-hidden': 'true' }),
          h('span', null, libraryLoading ? text('loadingLibrary') : text('libraryUnavailable')))
      } else {
        galleryNode = h('div', { className: 'dsh-ta-gallery', role: 'list' },
          library.entries.map(entry => {
            const isActive = entry.id === library.activeId
            const name = displayName(entry)
            const confirming = confirmId === entry.id
            const infoParts = [text(entry.kind === 'video' ? 'video' : 'stillImage')]
            if (entry.kind === 'video' && Number.isFinite(Number(entry.durationSec))) infoParts.push((Math.round(Number(entry.durationSec) * 10) / 10) + ' ' + text('secondsShort'))
            if (entry.width && entry.height) infoParts.push(entry.width + '×' + entry.height)
            const infoChildren = []
            infoParts.forEach((part, index) => {
              if (index > 0) infoChildren.push(h('span', { key: 'sep-' + index, 'aria-hidden': 'true' }, '·'))
              infoChildren.push(h('span', { key: 'part-' + index }, part))
            })
            if (entry.origin === 'builtin') {
              if (infoChildren.length > 0) infoChildren.push(h('span', { key: 'sep-builtin', 'aria-hidden': 'true' }, '·'))
              infoChildren.push(h('span', { key: 'builtin', className: 'dsh-ta-built-in' }, text('builtinBadge')))
            }
            return h('div', {
              key: entry.id,
              className: 'dsh-ta-card',
              role: 'listitem',
              'data-active': isActive ? 'true' : 'false',
              'data-kind': entry.kind,
              'data-origin': entry.origin,
            },
            h('button', {
              type: 'button',
              className: 'dsh-ta-card-main',
              disabled: isActive || busy !== null,
              title: isActive ? text('inUse') : text('useBackground'),
              'aria-label': (isActive ? text('inUse') : text('useBackground')) + ': ' + name,
              'aria-pressed': isActive,
              onClick: () => { void handleSelect(entry) },
            },
            h('span', { className: 'dsh-ta-thumb' },
              entry.posterUrl !== null && entry.posterUrl !== undefined && h('img', { src: entry.posterUrl, alt: '', loading: 'lazy', draggable: false }),
              isActive && h('span', { className: 'dsh-ta-current' }, h(CheckIcon), h('span', null, text('inUse'))),
              h('span', { className: 'dsh-ta-kind' }, text(entry.kind === 'video' ? 'video' : 'stillImage')),
            ),
            h('span', { className: 'dsh-ta-body' },
              h('span', { className: 'dsh-ta-name', title: name }, name),
              h('span', { className: 'dsh-ta-info' }, infoChildren),
            )),
            entry.origin !== 'builtin' && h('button', {
              type: 'button',
              className: 'dsh-ta-delete',
              'data-confirm': confirming ? 'true' : 'false',
              disabled: busy !== null,
              title: confirming ? text('confirmDelete') : text('deleteBackground'),
              'aria-label': (confirming ? text('confirmDelete') : text('deleteBackground')) + ': ' + name,
              onClick: event => { event.stopPropagation(); void handleDelete(entry) },
            }, confirming ? text('confirmDeleteShort') : text('deleteShort')))
          })
        )
      }

      const limitsLine = limits !== null
        ? text('acceptedHint') + '  ·  ' + text('limitsPrefix') + ' ' + limits.maxUploadMB + ' MB / ' + limits.maxVideoDurationSec + ' ' + text('secondsShort')
        : text('acceptedHint')

      const toolsStatus = toolsControl.status
      const showToolsSetup = toolsStatus.available !== true
      const toolsStateAttr = mediaTools.pending !== null ? mediaTools.pending : mediaTools.loading ? 'loading' : toolsStatus.available ? 'available' : 'unavailable'
      const toolsToneAttr = toolsControl.busy ? 'busy' : toolsStatus.available ? 'ok' : 'warn'
      const toolsPanel = (!toolsStatus.available || mediaTools.error !== null) && h('div', {
        className: 'dsh-ta-tools',
        'data-tools-available': toolsStatus.available ? 'true' : 'false',
        'data-tools-source': toolsStatus.source ?? 'none',
        'data-tools-pending': mediaTools.pending ?? 'none',
        'data-tools-installing': mediaTools.pending === 'install' ? 'true' : 'false',
      },
        showToolsSetup && h('div', { className: 'dsh-ta-tools-head' },
          h('div', { className: 'dsh-ta-tools-title' }, text('libraryToolsTitle')),
          h('p', { className: 'dsh-ta-tools-desc' }, text('libraryToolsDesc')),
        ),
        h('div', { className: 'dsh-ta-tools-status', role: 'status', 'aria-live': 'polite', 'data-tools-state': toolsStateAttr, 'data-tone': toolsToneAttr },
          toolsControl.busy && h('span', { className: 'dsh-ta-spinner', 'aria-hidden': 'true' }),
          h('span', { className: 'dsh-ta-tools-status-text' }, text(toolsControl.statusTextKey)),
        ),
        showToolsSetup && !mediaTools.loading && toolsControl.installHelpKey !== null && h('p', { className: 'dsh-ta-tools-help' }, text(toolsControl.installHelpKey)),
        showToolsSetup && toolsControl.installVisible && h('div', { className: 'dsh-ta-tools-install-row' },
          h('button', {
            type: 'button',
            className: 'dsh-ta-tools-install',
            disabled: toolsControl.installDisabled,
            'aria-busy': mediaTools.pending === 'install' ? 'true' : 'false',
            title: text(toolsControl.installLabelKey),
            'aria-label': text(toolsControl.installLabelKey),
            onClick: () => { void handleInstallTools() },
          }, h(DownloadIcon), h('span', { 'aria-hidden': 'true' }, text(toolsControl.installLabelKey))),
          toolsStatus.installLabel !== null && h('span', { className: 'dsh-ta-tools-install-label' }, toolsStatus.installLabel),
        ),
        showToolsSetup && h('div', { className: 'dsh-ta-tools-manual' },
          h('div', { className: 'dsh-ta-tools-subtitle' }, text('libraryToolsManualTitle')),
          h('p', { className: 'dsh-ta-tools-guide' }, text('libraryToolsManualGuide')),
          h('a', { className: 'dsh-ta-tools-link', href: 'https://ffmpeg.org/download.html', target: '_blank', rel: 'noopener noreferrer' }, text('libraryToolsDownloadSite')),
        ),
        showToolsSetup && h(Fragment, null,
          h('form', { className: 'dsh-ta-tools-form', onSubmit: handleUseToolsPath },
            h('label', { className: 'dsh-ta-tools-field' },
              h('span', { className: 'dsh-ta-tools-field-label' }, text('toolsPathInputLabel')),
              h('input', {
                type: 'text',
                className: 'dsh-ta-tools-input',
                name: 'ffmpegPath',
                value: toolsPath,
                placeholder: text('toolsPathPlaceholder'),
                disabled: toolsControl.pathDisabled,
                autoComplete: 'off',
                spellCheck: false,
                onChange: event => setToolsPath(typeof event?.target?.value === 'string' ? event.target.value : ''),
              }),
            ),
            h('button', {
              type: 'submit',
              className: 'dsh-ta-tools-use',
              disabled: toolsControl.submitDisabled,
              title: text(toolsControl.submitLabelKey),
              'aria-label': text(toolsControl.submitLabelKey),
            }, h('span', { 'aria-hidden': 'true' }, text(toolsControl.submitLabelKey))),
          ),
          h('p', { className: 'dsh-ta-tools-hint' }, text('toolsPathHint')),
        ),
        mediaTools.error !== null && h('div', { className: 'dsh-ta-tools-feedback', 'data-tone': 'error', role: 'alert', 'aria-live': 'polite' },
          h('span', { className: 'dsh-ta-tools-feedback-text' }, toolErrorText(mediaTools.error, text)),
          mediaTools.error?.scope === 'status' && h('button', {
            type: 'button',
            className: 'dsh-ta-tools-retry',
            disabled: toolsControl.retryDisabled,
            onClick: handleRetryTools,
          }, h('span', null, text('toolsRetry'))),
        ),
      )

      const manager = beautified && managerOpen && h('div', {
        className: 'dsh-ta-manager',
        'data-dragging': dragActive ? 'true' : 'false',
        onMouseDown: event => { if (event.target === event.currentTarget) closeManager() },
        onDragEnter: event => { if (!hasDraggedFiles(event)) return; event.preventDefault(); dragDepth.current += 1; if (canUpload) setDragActive(true) },
        onDragOver: event => { if (!hasDraggedFiles(event)) return; event.preventDefault(); if (canUpload) event.dataTransfer.dropEffect = 'copy' },
        onDragLeave: event => { if (!hasDraggedFiles(event)) return; dragDepth.current = Math.max(0, dragDepth.current - 1); if (dragDepth.current === 0) setDragActive(false) },
        onDrop,
      },
      h('section', { className: 'dsh-ta-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': text('libraryTitle') },
        h('header', { className: 'dsh-ta-head' },
          h('div', { className: 'dsh-ta-heading' },
            h('h2', { className: 'dsh-ta-title' }, text('libraryTitle')),
            h('p', { className: 'dsh-ta-subtitle' }, text('librarySubtitle')),
          ),
          h('button', { ref: closeButtonRef, type: 'button', className: 'dsh-ta-close', title: text('closeLibrary'), 'aria-label': text('closeLibrary'), onClick: closeManager }, h(CloseIcon)),
        ),
        h('div', { className: 'dsh-ta-drop' },
          h('input', { ref: fileInputRef, type: 'file', accept: 'video/*,image/*', multiple: true, style: { display: 'none' }, tabIndex: -1, onChange: event => { const files = takeSelectedFiles(event); if (files.length > 0) void handleFiles(files) } }),
          h('button', { type: 'button', className: 'dsh-ta-add', disabled: !canUpload, onClick: () => fileInputRef.current?.click() }, h(PlusIcon), h('span', null, text('addMedia'))),
          h('div', { className: 'dsh-ta-drop-copy' },
            h('span', { className: 'dsh-ta-drop-hint' }, text('dropHint')),
            h('span', { className: 'dsh-ta-drop-types' }, limitsLine),
          ),
        ),
        toolsPanel,
        statusNode,
        galleryNode,
      ))

      const videoNode = beautified && videoUrl !== null && h('video', {
        key: videoUrl,
        ref: videoRef,
        className: 'dsh-ta-video',
        src: videoUrl,
        muted: true,
        loop: true,
        playsInline: true,
        preload: active ? 'auto' : 'none',
        tabIndex: -1,
        'aria-hidden': 'true',
        disablePictureInPicture: true,
        'data-playing': playing ? 'true' : 'false',
        'data-ready': ready && !failed ? 'true' : 'false',
        'data-state': failed ? 'failed' : blocked ? 'blocked' : active ? 'active' : 'paused',
        onCanPlay: () => setReadyFor(videoUrl),
        onPlaying: () => { setPlayingFor(videoUrl); setBlockedFor('') },
        onPause: () => { setPlayingFor(previous => previous === videoUrl ? '' : previous) },
        onError: () => { setFailedFor(videoUrl); setReadyFor(''); setPlayingFor('') },
      })

      // The library is a body-level modal so it can sit above Settings after the
      // terminal and its backdrop are visible again.
      const managerPortal = manager && typeof document !== 'undefined' && document.body !== null
        ? createPortal(manager, document.body)
        : null

      return h(Fragment, null,
        beautified && h('div', { className: 'dsh-ta-layer', 'data-mode': media?.mode ?? 'loading', 'data-fit': BACKDROP_FIT },
          posterUrl !== null && h('img', { ref: posterRef, className: 'dsh-ta-poster', src: posterUrl, alt: '', draggable: false, 'aria-hidden': 'true' }),
          videoNode,
          h('div', { className: 'dsh-ta-scrim', 'aria-hidden': 'true' }),
        ),
        managerPortal,
      )
    }

    /** Native-looking settings page: the only visible ambience controls. */
    function AmbienceSettingsSection({ t, close }) {
      const [beautified, setBeautified] = useBeautifyPreference()
      const [adaptive, setAdaptive] = useAdaptivePreference()
      const [harmony, setHarmony] = useHarmonyPreference()
      const [brightness, setBrightness] = useBrightnessPreference()
      const view = useAmbienceControlSnapshot()
      const text = useCallback(key => typeof t === 'function' ? t(key) : key, [t])
      const mediaTools = useMediaTools()
      const toolsControl = toolsControlState(mediaTools.tools, mediaTools.pending, mediaTools.loading)
      const toolsStatus = toolsControl.status
      const [toolsPath, setToolsPath] = useState('')
      const [toolsNotice, setToolsNotice] = useState(null)
      useEffect(() => {
        void mediaTools.refresh()
        return undefined
      }, [mediaTools.refresh])

      const playback = playbackControlState(view, beautified)
      const backdrop = backdropControlState(view, beautified)
      const titleId = 'dsh-ta-settings-title'
      const brightnessActive = beautified && adaptive
      const brightnessKey = !beautified ? 'brightnessNeedsBeautify' : !adaptive ? 'brightnessNeedsAdaptive' : brightness < BRIGHTNESS_DEFAULT ? 'brightnessDarker' : brightness > BRIGHTNESS_DEFAULT ? 'brightnessBrighter' : 'brightnessOriginal'

      const installTools = async () => {
        setToolsNotice(null)
        const next = await mediaTools.install()
        if (next !== null) setToolsNotice('toolsInstalledNotice')
      }

      const submitToolsPath = async event => {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        setToolsNotice(null)
        const next = await mediaTools.select(toolsPath)
        if (next !== null) {
          setToolsPath('')
          setToolsNotice('toolsChosenNotice')
        }
      }

      const clearToolsPath = async () => {
        setToolsNotice(null)
        const next = await mediaTools.clear()
        if (next !== null) setToolsNotice('toolsClearedNotice')
      }

      const retryTools = () => {
        setToolsNotice(null)
        void mediaTools.refresh()
      }

      const toggleBeautify = () => {
        const next = !beautified
        writeBeautifyPreference(next)
        setBeautified(next)
      }

      const pauseOrPlay = () => {
        if (!playback.available) return
        // The button already reflects actual playback (and the shared pause
        // choice), so its action follows the same label. shouldPause alone can
        // still be true while a newly mounted pane is waiting to play.
        dispatchAmbienceCommand(playback.labelKey === 'pauseAmbience' ? COMMAND_PAUSE_BACKDROP : COMMAND_PLAY_BACKDROP)
      }

      const openLibrary = () => {
        if (!backdrop.available) return
        // Settings is itself a modal with its own focus trap. Close it first,
        // then open the library above the restored terminal as the only modal.
        if (typeof close === 'function') close()
        dispatchAmbienceCommand(COMMAND_OPEN_LIBRARY)
      }

      return h('section', { className: 'dsh-ta-settings', 'aria-labelledby': titleId },
        h('header', { className: 'dsh-ta-settings-head' },
          h('h2', { id: titleId, className: 'dsh-ta-settings-title' }, text('settingsTitle')),
          h('p', { className: 'dsh-ta-settings-intro' }, text('settingsIntro')),
        ),
        h('div', { className: 'dsh-ta-settings-card' },
          h('div', { className: 'dsh-ta-setting-row' },
            h('div', { className: 'dsh-ta-setting-copy' },
              h('div', { className: 'dsh-ta-setting-title' }, text('settingsBeautifyTitle')),
              h('div', { className: 'dsh-ta-setting-desc' }, text('settingsBeautifyDesc')),
            ),
            h('div', { className: 'dsh-ta-setting-control' },
              h('button', {
                type: 'button',
                className: 'dsh-ta-switch dsh-ta-beautify',
                role: 'switch',
                'aria-checked': beautified,
                'aria-label': text('settingsBeautifyTitle'),
                title: beautified ? text('beautifyOffHelp') : text('beautifyEnable'),
                'data-on': beautified ? 'true' : 'false',
                onClick: toggleBeautify,
              },
              h('span', { className: 'dsh-ta-switch-track', 'aria-hidden': 'true' }, h('span', { className: 'dsh-ta-switch-thumb' })),
              h('span', { className: 'dsh-ta-switch-state', 'aria-hidden': 'true' }, text(beautified ? 'beautifyOn' : 'beautifyOff'))),
            ),
          ),
          h('div', { className: 'dsh-ta-setting-row' },
            h('div', { className: 'dsh-ta-setting-copy' },
              h('div', { className: 'dsh-ta-setting-title' }, text('settingsAdaptiveTitle')),
              h('div', { className: 'dsh-ta-setting-desc' }, text('settingsAdaptiveDesc')),
            ),
            h('div', { className: 'dsh-ta-setting-control' },
              h('button', { type: 'button', className: 'dsh-ta-switch', role: 'switch',
                'aria-label': text('settingsAdaptiveTitle'), 'aria-checked': adaptive,
                'data-on': adaptive ? 'true' : 'false', disabled: !beautified,
                onClick: () => { writeAdaptivePreference(!adaptive); setAdaptive(!adaptive) },
              }, h('span', { className: 'dsh-ta-switch-track', 'aria-hidden': 'true' }, h('span', { className: 'dsh-ta-switch-thumb' })),
              h('span', { className: 'dsh-ta-switch-state', 'aria-hidden': 'true' }, text(adaptive ? 'adaptiveOn' : 'adaptiveOff'))),
            ),
          ),
          h('div', { className: 'dsh-ta-setting-row' },
            h('div', { className: 'dsh-ta-setting-copy' },
              h('div', { className: 'dsh-ta-setting-title' }, text('settingsHarmonyTitle')),
              h('div', { className: 'dsh-ta-setting-desc' }, text('settingsHarmonyDesc'))),
            h('div', { className: 'dsh-ta-setting-control' }, h('button', {
              type:'button', className:'dsh-ta-switch', role:'switch', 'aria-label':text('settingsHarmonyTitle'), 'aria-checked':harmony,
              'data-on':harmony?'true':'false', disabled:!beautified || !adaptive,
              onClick:()=>{ writeHarmonyPreference(!harmony);setHarmony(!harmony) }
            }, h('span',{className:'dsh-ta-switch-track','aria-hidden':'true'},h('span',{className:'dsh-ta-switch-thumb'})),h('span',{className:'dsh-ta-switch-state','aria-hidden':'true'},text(harmony?'harmonyOn':'harmonyOff'))))
          ),
          h('div', { className: 'dsh-ta-setting-row' },
            h('div', { className: 'dsh-ta-setting-copy' },
              h('div', { className: 'dsh-ta-setting-title' }, text('settingsBrightnessTitle')),
              h('div', { className: 'dsh-ta-setting-desc' }, text('settingsBrightnessDesc')),
            ),
            h('div', { className: 'dsh-ta-setting-control' },
              h('div', { className: 'dsh-ta-brightness-control', 'data-disabled': brightnessActive ? 'false' : 'true', 'data-level': brightness },
                h('span', { className: 'dsh-ta-brightness-state', 'aria-hidden': 'true' }, text(brightnessKey)),
                h('input', {
                  type: 'range',
                  className: 'dsh-ta-brightness-slider',
                  min: 0, max: 100, step: 5,
                  value: brightness,
                  'aria-label': text('settingsBrightnessTitle'),
                  'aria-valuetext': text(brightnessKey),
                  disabled: !brightnessActive,
                  onChange: event => {
                    const next = normalizeBrightnessLevel(event?.target?.value)
                    writeBrightnessPreference(next)
                    setBrightness(next)
                  },
                }),
                h('span', { className: 'dsh-ta-brightness-ends', 'aria-hidden': 'true' },
                  h('span', null, text('brightnessDark')),
                  h('span', null, text('brightnessLight'))),
              ),
            ),
          ),
          h('div', { className: 'dsh-ta-setting-row', 'data-available': playback.available ? 'true' : 'false' },
            h('div', { className: 'dsh-ta-setting-copy' },
              h('div', { className: 'dsh-ta-setting-title' }, text('settingsPlaybackTitle')),
              h('div', { className: 'dsh-ta-setting-desc' }, text(playback.descKey)),
            ),
            h('div', { className: 'dsh-ta-setting-control' },
              h('button', {
                type: 'button',
                className: 'dsh-ta-action dsh-ta-pause',
                disabled: !playback.available,
                title: playback.available ? text(playback.labelKey) : text(playback.descKey),
                'aria-label': text(playback.labelKey),
                onClick: pauseOrPlay,
              },
              playback.labelKey === 'playAmbience' ? h(PlayIcon) : h(PauseIcon),
              h('span', { 'aria-hidden': 'true' }, text(playback.labelKey))),
            ),
          ),
          h('div', { className: 'dsh-ta-setting-row', 'data-available': backdrop.available ? 'true' : 'false' },
            h('div', { className: 'dsh-ta-setting-copy' },
              h('div', { className: 'dsh-ta-setting-title' }, text('settingsBackdropTitle')),
              h('div', { className: 'dsh-ta-setting-desc' }, text(backdrop.descKey)),
            ),
            h('div', { className: 'dsh-ta-setting-control' },
              h('button', {
                type: 'button',
                className: 'dsh-ta-action dsh-ta-manage',
                disabled: !backdrop.available,
                title: backdrop.available ? text('manageBackdrop') : text(backdrop.descKey),
                'aria-label': text('manageBackdrop'),
                'aria-haspopup': 'dialog',
                onClick: openLibrary,
              },
              h(GalleryIcon),
              h('span', { 'aria-hidden': 'true' }, text('manageBackdrop'))),
            ),
          ),
        ),
        h('div', { className: 'dsh-ta-settings-card dsh-ta-tools', 'data-tools-available': toolsStatus.available ? 'true' : 'false', 'data-tools-source': toolsStatus.source ?? 'none' },
          h('div', { className: 'dsh-ta-tools-head' },
            h('div', { className: 'dsh-ta-setting-title' }, text('toolsTitle')),
            h('div', { className: 'dsh-ta-setting-desc' }, text('toolsDesc')),
          ),
          h('div', { className: 'dsh-ta-tools-body', 'aria-busy': toolsControl.busy ? 'true' : 'false' },
            h('div', {
              className: 'dsh-ta-tools-status',
              role: 'status',
              'aria-live': 'polite',
              'data-tools-state': mediaTools.pending !== null ? mediaTools.pending : mediaTools.loading ? 'loading' : toolsStatus.available ? 'available' : 'unavailable',
            },
              toolsControl.busy && h('span', { className: 'dsh-ta-tools-spin', 'aria-hidden': 'true' }),
              h('span', { className: 'dsh-ta-tools-status-text' }, text(toolsControl.statusTextKey)),
            ),
            toolsStatus.available && h('div', { className: 'dsh-ta-tools-details' },
              toolsControl.sourceKey !== null && h('div', { className: 'dsh-ta-tools-detail' },
                h('span', { className: 'dsh-ta-tools-detail-label' }, text('toolsSourceLabel')),
                h('span', { className: 'dsh-ta-tools-detail-value', 'data-source': toolsStatus.source ?? 'none' }, text(toolsControl.sourceKey)),
              ),
              toolsStatus.ffmpegPath !== null && h('div', { className: 'dsh-ta-tools-detail' },
                h('span', { className: 'dsh-ta-tools-detail-label' }, text('toolsPathLabel')),
                h('code', { className: 'dsh-ta-tools-path', 'data-ffmpeg-path': toolsStatus.ffmpegPath }, toolsStatus.ffmpegPath),
              ),
            ),
            !toolsStatus.available && !mediaTools.loading && toolsControl.installHelpKey !== null && h('p', { className: 'dsh-ta-tools-help' }, text(toolsControl.installHelpKey)),
            toolsControl.installVisible && h('div', { className: 'dsh-ta-tools-install-row' },
              h('button', {
                type: 'button',
                className: 'dsh-ta-action dsh-ta-tools-install',
                disabled: toolsControl.installDisabled,
                'aria-busy': mediaTools.pending === 'install' ? 'true' : 'false',
                title: text(toolsControl.installLabelKey),
                'aria-label': text(toolsControl.installLabelKey),
                onClick: () => { void installTools() },
              },
                h(DownloadIcon),
                h('span', { 'aria-hidden': 'true' }, text(toolsControl.installLabelKey)),
              ),
              toolsStatus.installLabel !== null && h('span', { className: 'dsh-ta-tools-install-label' }, toolsStatus.installLabel),
            ),
            h('form', { className: 'dsh-ta-tools-form', onSubmit: submitToolsPath },
              h('label', { className: 'dsh-ta-tools-field' },
                h('span', { className: 'dsh-ta-tools-field-label' }, text('toolsPathInputLabel')),
                h('input', {
                  type: 'text',
                  className: 'dsh-ta-tools-input',
                  name: 'ffmpegPath',
                  value: toolsPath,
                  placeholder: text('toolsPathPlaceholder'),
                  disabled: toolsControl.pathDisabled,
                  autoComplete: 'off',
                  spellCheck: false,
                  onChange: event => setToolsPath(typeof event?.target?.value === 'string' ? event.target.value : ''),
                }),
              ),
              h('button', {
                type: 'submit',
                className: 'dsh-ta-action dsh-ta-tools-use',
                disabled: toolsControl.submitDisabled,
                title: text(toolsControl.submitLabelKey),
                'aria-label': text(toolsControl.submitLabelKey),
              }, h('span', { 'aria-hidden': 'true' }, text(toolsControl.submitLabelKey))),
            ),
            h('p', { className: 'dsh-ta-tools-hint' }, text('toolsPathHint')),
            toolsControl.clearVisible && h('div', { className: 'dsh-ta-tools-clear-row' },
              h('button', {
                type: 'button',
                className: 'dsh-ta-action dsh-ta-tools-clear',
                disabled: toolsControl.clearDisabled,
                title: text('toolsClearHelp'),
                'aria-label': text('toolsClearHelp'),
                'aria-busy': mediaTools.pending === 'clear' ? 'true' : 'false',
                onClick: () => { void clearToolsPath() },
              }, h('span', { 'aria-hidden': 'true' }, text('toolsClearPath'))),
            ),
            mediaTools.error !== null && h('div', { className: 'dsh-ta-tools-feedback', 'data-tone': 'error', role: 'alert', 'aria-live': 'polite' },
              h('span', { className: 'dsh-ta-tools-feedback-text' }, toolErrorText(mediaTools.error, text)),
              mediaTools.error?.scope === 'status' && h('button', {
                type: 'button',
                className: 'dsh-ta-action dsh-ta-tools-retry',
                disabled: toolsControl.retryDisabled,
                onClick: retryTools,
              }, h('span', null, text('toolsRetry'))),
            ),
            toolsNotice !== null && h('div', { className: 'dsh-ta-tools-feedback', 'data-tone': 'ok', role: 'status', 'aria-live': 'polite' },
              h('span', { className: 'dsh-ta-tools-feedback-text' }, text(toolsNotice)),
            ),
          ),
        ),
        h('p', { className: 'dsh-ta-settings-hint' }, text('settingsSavedHint')),
      )
    }

    /** Root-scoped overlay that portals one ambience surface into each mounted xterm terminal. */
    function TerminalAmbienceOverlay({ t }) {
      const targets = useTerminalTargets()
      const [beautified] = useBeautifyPreference()
      return h(Fragment, null,
        h('style', { dangerouslySetInnerHTML: { __html: STYLES } }),
        beautified && h('style', { 'data-terminal-ambience-beauty': 'true', dangerouslySetInnerHTML: { __html: BEAUTY_STYLES } }),
        targets.map(target => h(Fragment, { key: keyFor(target) },
          createPortal(h(AmbienceSurface, { t, target, beautified }), target))))
    }

    return {
      inject: ['slots', 'locale'],
      /** Read-only helpers exposed for the package's contract/behavior tests. */
      __internals: {
        STYLES, BEAUTY_STYLES, MESSAGES, TOOLS_BASE,
        BEAUTIFY_STORAGE_KEY, BEAUTIFY_EVENT, BACKDROP_FIT,
        AMBIENCE_COMMAND_EVENT, COMMAND_PAUSE_BACKDROP, COMMAND_PLAY_BACKDROP, COMMAND_OPEN_LIBRARY,
        dispatchAmbienceCommand, subscribeAmbienceCommands,
        publishAmbienceSurface, removeAmbienceSurface, getAmbienceControlSnapshot, subscribeAmbienceControls,
        subscribeAmbiencePayloads, publishAmbiencePayload, isVisibleTerminalTarget, chooseAmbienceTarget, scanTargets,
        getAmbiencePlaybackPreference, writeAmbiencePlaybackPreference, subscribeAmbiencePlaybackPreference,
        playbackControlState, backdropControlState,
        normalizeToolsStatus, toolsSourceKey, toolsControlState, canUploadWithTools, toolErrorText, normalizeToolsError, createToolsApi,
        readBeautifyPreference, writeBeautifyPreference,
        takeSelectedFiles, fileKind, normalizeMedia, sameMedia,
        extractWallpaperHues, wallpaperPalette, rgbToHsl, hslRgb, luminance, contrastRatio, samplePixels, chooseTransparentTone, toneScore, rowSample, coverCrop,
        normalizeBrightnessLevel, wallpaperBrightness, readBrightnessPreference, writeBrightnessPreference,
      },
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NAMESPACE, MESSAGES), 'terminal-ambience: locale copy')
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'terminal-ambience',
          order: 250,
          locale: NAMESPACE,
        }, TerminalAmbienceOverlay))
        const boundText = typeof ctx.locale.bind === 'function' ? ctx.locale.bind(NAMESPACE) : null
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'terminal-ambience',
          order: 30,
          label: () => boundText !== null ? boundText('settingsNav') : MESSAGES.zh.settingsNav,
          locale: NAMESPACE,
        }, AmbienceSettingsSection))
      },
    }
  },
})
