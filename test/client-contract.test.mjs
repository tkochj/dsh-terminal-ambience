import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))
const source = await readFile(join(root, '..', 'client.js'), 'utf8')

function extractPlugin() {
  let registration
  const window = { __ModuleLoader__: { load(value) { registration = value } } }
  new Function('window', source)(window)
  assert.equal(registration.id, 'dsh-terminal-beautify')
  const react = { createElement() {}, Fragment: Symbol('Fragment'), useCallback() {}, useEffect() {}, useRef() {}, useState() {} }
  const reactDom = { createPortal() {} }
  const requested = []
  const modules = { react, 'react-dom': reactDom }
  const plugin = registration.factory(name => {
    requested.push(name)
    // Only host-provided modules are allowed: a typo or a new dependency must fail loudly
    // instead of silently receiving the react-dom stub.
    if (!Object.hasOwn(modules, name)) throw new Error('unexpected client module: ' + name)
    return modules[name]
  })
  return { plugin, registration, requested }
}

function applyPlugin() {
  const { plugin } = extractPlugin()
  const locales = []
  const localeMessages = new Map()
  const effects = []
  const injects = []
  const registrations = []
  const ctx = {
    effect(factory, label) { const dispose = factory(); effects.push({ label, dispose }); return dispose },
    locale: {
      register(namespace, messages) { locales.push({ namespace, messages }); localeMessages.set(namespace, messages); return () => {} },
      bind(namespace) { return key => localeMessages.get(namespace)?.zh?.[key] ?? key },
    },
    slots: {
      inject(name, factory) { injects.push(name); factory() },
      register(options, component) { registrations.push({ options, component }); return () => {} },
    },
  }
  plugin.apply(ctx)
  return { locales, effects, injects, registrations, plugin }
}

test('client module registers under the package id and exports a Cordis client plugin', () => {
  const { plugin, requested } = extractPlugin()
  assert.deepEqual(requested, ['react', 'react-dom'], 'the bundle only requires the host-provided React modules, in order')
  assert.deepEqual(plugin.inject, ['slots', 'locale'])
  assert.equal(typeof plugin.apply, 'function')
  assert.equal(plugin.__internals.BACKDROP_FIT, 'cover')
  assert.equal('mediaFitMode' in plugin.__internals, false, 'the narrow-pane contain mode is gone')
  assert.equal(typeof plugin.__internals.dispatchAmbienceCommand, 'function')
  assert.equal(typeof plugin.__internals.playbackControlState, 'function')
  for (const name of ['getAmbiencePlaybackPreference', 'writeAmbiencePlaybackPreference', 'subscribeAmbiencePlaybackPreference', 'isVisibleTerminalTarget', 'chooseAmbienceTarget', 'scanTargets', 'subscribeAmbiencePayloads', 'publishAmbiencePayload']) {
    assert.equal(typeof plugin.__internals[name], 'function', 'missing exported regression helper: ' + name)
  }
})

test('apply owns localization and registers the root overlay plus localized settings section', () => {
  const { locales, injects, registrations } = applyPlugin()
  assert.equal(locales.length, 1)
  assert.equal(locales[0].namespace, 'terminalAmbience')
  const messages = locales[0].messages
  const builtinLocales = ['de', 'en', 'es', 'fr', 'ja', 'pt', 'ru', 'zh']
  assert.deepEqual(Object.keys(messages).sort(), builtinLocales, 'DSH built-in UI locales all receive a dictionary')
  const en = messages.en
  const zh = messages.zh
  const enKeys = Object.keys(en).sort()
  const zhKeys = Object.keys(zh).sort()
  assert.deepEqual(zhKeys, enKeys, 'English and Chinese must define the same keys')
  assert.ok(enKeys.includes('settingsPlaybackDescPartial'), 'partial-playback copy belongs to the shared dictionary')
  for (const locale of builtinLocales) {
    const dictionary = messages[locale]
    assert.ok(dictionary !== null && typeof dictionary === 'object', 'missing built-in locale: ' + locale)
    assert.deepEqual(Object.keys(dictionary).sort(), enKeys, 'every built-in locale exposes the complete key set: ' + locale)
    for (const key of enKeys) {
      assert.equal(typeof dictionary[key], 'string', 'locale value must be text: ' + locale + '.' + key)
      assert.ok(dictionary[key].trim().length > 0, 'empty copy: ' + locale + '.' + key)
      assert.notEqual(dictionary[key], key, 'raw message key leaked: ' + locale + '.' + key)
    }
  }
  for (const locale of ['ja', 'es', 'fr', 'de', 'ru', 'pt']) {
    assert.equal(messages[locale], en, 'untranslated DSH locales reuse the English dictionary: ' + locale)
  }
  assert.match(zh.settingsNav, /终端美化/)
  assert.equal(en.settingsNav, 'Terminal beautification')
  assert.match(zh.settingsIntro, /右侧终端/)
  assert.match(zh.settingsSavedHint, /自动保存/)
  assert.match(zh.addMedia, /视频.*图片/)
  assert.match(zh.manageBackdrop, /更换背景/)
  assert.match(zh.beautifyOn, /美化/)
  assert.match(zh.beautifyOff, /美化/)
  assert.match(zh.beautifyEnable, /开启美化/)
  assert.ok(zh.beautifyOffHelp.length > 0)
  assert.equal(registrations.length, 2)
  assert.deepEqual([...injects].sort(), ['settings.section', 'shell.overlay'])

  const overlay = registrations.find(entry => entry.options.name === 'shell.overlay')
  assert.equal(overlay.options.id, 'terminal-ambience')
  assert.equal(overlay.options.locale, 'terminalAmbience')
  assert.equal(typeof overlay.component, 'function')

  const section = registrations.find(entry => entry.options.name === 'settings.section')
  assert.equal(section.options.id, 'terminal-ambience')
  assert.equal(section.options.order, 30)
  assert.equal(section.options.locale, 'terminalAmbience')
  assert.equal(section.options.label(), '终端美化')
  assert.equal(typeof section.component, 'function')
  assert.ok(section.component !== overlay.component, 'settings page is a separate surface from the terminal overlay')
})

test('style sheet scopes to real terminal DOM and keeps backdrop readability guarantees', () => {
  const { BEAUTY_STYLES } = extractPlugin().plugin.__internals
  assert.match(source, /section\[data-sidebar-terminal\] > div:has\(> \.xterm\)/)
  assert.ok(!source.includes('section[data-sidebar-terminal] > .screen'), 'must not rely on the CSS-module hashed screen class')
  assert.match(source, /background-color: transparent !important/)
  assert.match(source, /prefers-reduced-motion: reduce/)
  assert.ok(source.includes("MEDIA_BASE + 'ambience.mp4"))
  assert.ok(source.includes("preload: active ? 'auto' : 'none'"))
  assert.ok(source.includes('--terminal-cursor: var(--dsh-ta-cursor'), 'palette tint is limited to the preferred cursor fill')
  assert.ok(!source.includes('--terminal-cursor-cell-foreground:'), 'must leave blink-off cell foreground to DSH and xterm')
  assert.ok(!source.includes('--terminal-cursor-cell-background:'), 'must leave blink-off cell background to DSH and xterm')
  assert.ok(source.includes('background-color: rgba(133, 244, 231, .94) !important;'))
  assert.ok(source.includes('color: #04212b !important;'))
  assert.ok(BEAUTY_STYLES.includes('xterm-scrollable-element { background-color: rgba(6, 24, 34, .02) !important;'))
  assert.ok(BEAUTY_STYLES.includes('filter: saturate(1.08) contrast(1.03) brightness(calc(.90 * var(--dsh-ta-media-brightness, 1)));'), 'the original softness stays the default and follows the brightness preference')
  assert.ok(BEAUTY_STYLES.includes('opacity: var(--dsh-ta-scrim-opacity, 1);'), 'the scrim remains visible by default and scales with brightness')
  assert.ok(!source.includes('.dsh-ta-scrim { display: none; }'), 'adaptive text must not hide the original scrim')
  assert.ok(!BEAUTY_STYLES.includes('padding-bottom'), 'no terminal footer is reserved after removing the floating dock')
  assert.ok(!source.includes('padding-bottom: 48px'), 'host terminal padding is left untouched')
  assert.ok(!source.includes('dsh-ta-blur') && !BEAUTY_STYLES.includes('.dsh-ta-blur'), 'the narrow-pane blurred fill is removed')
  assert.ok(!BEAUTY_STYLES.includes('object-fit: contain'), 'backdrop art is never letterboxed')
  assert.match(BEAUTY_STYLES, /\.dsh-ta-poster, \.dsh-ta-video \{[\s\S]*?object-fit: cover;[\s\S]*?object-position: 50% 50%;/, 'every backdrop uses full-bleed cover')
  assert.ok(!source.includes('NARROW_PANE_MAX_WIDTH'), 'no pane width threshold remains')
  assert.ok(!source.includes("data-fit': 'contain'") && !source.includes('NARROW_PANE_MAX_WIDTH'), 'no width or aspect gate may letterbox the backdrop')
  assert.ok(!source.includes('useFrameRect') && !source.includes('frameFor'), 'the pane measuring observer is no longer needed')
  assert.match(source, /const BACKDROP_FIT = 'cover'/)
  assert.match(source, /className: 'dsh-ta-layer', 'data-mode': media\?\.mode \?\? 'loading', 'data-fit': BACKDROP_FIT/)
})

test('ambience controls live only in a native settings section, not a floating terminal dock', () => {
  const { STYLES, AMBIENCE_COMMAND_EVENT, COMMAND_PAUSE_BACKDROP, COMMAND_PLAY_BACKDROP, COMMAND_OPEN_LIBRARY } = extractPlugin().plugin.__internals
  assert.equal(AMBIENCE_COMMAND_EVENT, 'dsh-terminal-beautify:command')
  assert.equal(COMMAND_PAUSE_BACKDROP, 'pause-backdrop')
  assert.equal(COMMAND_PLAY_BACKDROP, 'play-backdrop')
  assert.equal(COMMAND_OPEN_LIBRARY, 'open-backdrop-library')
  assert.ok(!source.includes('dsh-ta-dock'), 'the floating toolbar is removed')
  assert.ok(!source.includes('dsh-ta-toggle'), 'the old dock button styles and markup are removed')
  assert.ok(!source.includes("role: 'toolbar'"), 'there is no terminal toolbar role left')
  assert.ok(!/aria-label': text\('ambienceTools'\)/.test(source))

  assert.match(STYLES, /\.dsh-ta-settings \{\n  color: var\(--dsw-alias-label-primary\);\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  width: 100%;\n  max-width: 760px;/ )
  assert.match(STYLES, /\.dsh-ta-settings \{[\s\S]*?container-type: inline-size;/ )
  assert.match(STYLES, /\.dsh-ta-settings-card \{[\s\S]*?--dsw-alias-settings-card-stroke[\s\S]*?--dsw-alias-settings-card-fill/)
  assert.match(STYLES, /\.dsh-ta-action \{[\s\S]*?height: 36px;[\s\S]*?border-radius: var\(--dsw-radius-md\);/)
  assert.match(STYLES, /\.dsh-ta-switch \{[\s\S]*?display: inline-flex;/)

  assert.match(source, /ctx\.slots\.inject\('settings\.section', \(\) => ctx\.slots\.register\(\{\n\s+name: 'settings\.section',\n\s+id: 'terminal-ambience',\n\s+order: 30,/)
  assert.match(source, /className: 'dsh-ta-settings', 'aria-labelledby': titleId/)
  assert.match(source, /className: 'dsh-ta-switch dsh-ta-beautify',\n\s+role: 'switch',\n\s+'aria-checked': beautified,/)
  assert.match(source, /className: 'dsh-ta-action dsh-ta-pause',/)
  assert.match(source, /playback\.labelKey === 'playAmbience' \? h\(PlayIcon\) : h\(PauseIcon\)/, 'the icon follows the same state as the visible label and action')
  assert.match(source, /className: 'dsh-ta-action dsh-ta-manage',/)
  assert.match(source, /'aria-haspopup': 'dialog',\n\s+onClick: openLibrary,/)
  assert.match(source, /'data-available': playback\.available \? 'true' : 'false'/)
  assert.match(source, /'data-available': backdrop\.available \? 'true' : 'false'/)
  assert.match(source, /if \(typeof close === 'function'\) close\(\)\n\s+dispatchAmbienceCommand\(COMMAND_OPEN_LIBRARY\)/)
  assert.match(source, /createPortal\(h\(AmbienceSurface, \{ t, target, beautified \}\), target\)/, 'the terminal overlay no longer receives a beautify setter or renders the dock')
})

test('backdrop manager provides accessible upload, selection, confirmation, and feedback controls', () => {
  assert.ok(source.includes("accept: 'video/*,image/*'"))
  assert.match(source, /type: 'file'[^\n]*multiple: true/)
  assert.match(source, /role: 'dialog', 'aria-modal': 'true'/)
  assert.match(source, /type: 'button', className: 'dsh-ta-add'/)
  assert.match(source, /onDragEnter:/)
  assert.match(source, /onDrop,/)
  assert.match(source, /'aria-pressed': isActive/)
  assert.match(source, /role: notice\.tone === 'error' \? 'alert' : 'status'/)
  assert.match(source, /const onKeyDown = event => \{\n          if \(event\.key !== 'Escape'\) return/)
  assert.ok(source.includes('const confirming = confirmId === entry.id'))
  assert.ok(source.includes('confirmDeleteShort'))
  assert.ok(source.includes("text('builtinName')"), 'built-in title should be localized')
  assert.match(source, /onChange: event => \{ const files = takeSelectedFiles\(event\); if \(files\.length > 0\) void handleFiles\(files\) \}/)
  assert.match(source, /void handleFiles\(Array\.from\(event\.dataTransfer\?\.files \|\| \[\]\)\)/)
})

test('library network workflow covers upload progress, video and image modes, selection and deletion', () => {
  assert.ok(source.includes("const API_BASE = '/terminal-ambience/api'"))
  assert.ok(source.includes("API_BASE + '/upload?filename='"))
  assert.ok(source.includes("API_BASE + '/select'"))
  assert.ok(source.includes("API_BASE + '/delete?id='"))
  assert.ok(source.includes("API_BASE + '/library'"))
  assert.ok(source.includes('xhr.withCredentials = true'), 'authenticated same-origin upload must carry cookies')
  assert.ok(source.includes("xhr.upload.addEventListener('progress'"))
  assert.match(source, /mode === 'video' && video !== ''/)
  const manifestLoad = source.slice(
    source.indexOf("fetch(MEDIA_BASE + 'manifest.json'"),
    source.indexOf('const onFocus = () => { void load() }', source.indexOf("fetch(MEDIA_BASE + 'manifest.json'")),
  )
  assert.match(manifestLoad, /const next = normalizeMedia\(payload\)/, 'the raw manifest endpoint response must be normalized directly')
  assert.ok(!manifestLoad.includes('applyPayload(payload'), 'a bare manifest has no .manifest wrapper; routing it through the library payload handler leaves the terminal blank')
  assert.match(source, /mode === 'image' && poster !== ''/)
  assert.match(source, /return \{ mode: 'none', video: '', poster: '', sourceAspect: 0 \}/)
  assert.match(source, /const rawAspect = Number\(value\?\.sourceAspect\)/)
  assert.match(source, /previous\.sourceAspect === next\.sourceAspect/)
  assert.ok(source.includes("cache: 'no-store'"))
  assert.ok(source.includes("credentials: 'same-origin'"))
  assert.match(source, /const active = beautyOn && \(playbackPreference === null \? !reducedMotion : playbackPreference\)/)
  assert.match(source, /managerOpen \|\| !ready \|\| failed/)
  assert.match(source, /createPortal\(manager, document\.body\)/, 'the library can sit above Settings after this closes')
  assert.match(source, /const managerPortal = manager && typeof document !== 'undefined' && document\.body !== null/)
})

test('beautify switch mounts and removes the scoped terminal stylesheet without a dock', () => {
  const { STYLES, BEAUTY_STYLES } = extractPlugin().plugin.__internals
  assert.ok(BEAUTY_STYLES.includes('section[data-sidebar-terminal] > div:has(> .xterm)'))
  assert.ok(BEAUTY_STYLES.includes('text-shadow: 0 1px 1px'))
  assert.ok(BEAUTY_STYLES.includes('background-color: transparent !important;'))
  assert.ok(!STYLES.includes('section[data-sidebar-terminal]'), 'settings styles must not restyle the terminal when beauty is off')
  assert.match(source, /beautified && h\('style', \{ 'data-terminal-ambience-beauty': 'true', dangerouslySetInnerHTML: \{ __html: BEAUTY_STYLES \} \}\)/)
  assert.match(source, /beautified && h\('div', \{ className: 'dsh-ta-layer'/)
  assert.match(source, /if \(!beautified \|\| !managerOpen\) return undefined/)
  assert.match(source, /const next = !beautified\n\s+writeBeautifyPreference\(next\)\n\s+setBeautified\(next\)/)
  assert.match(STYLES, /\.dsh-ta-switch\[aria-checked='true'\] \.dsh-ta-switch-track \{ background: var\(--dsw-alias-state-business-primary\); \}/)
  assert.match(STYLES, /\.dsh-ta-action:disabled \{ color: var\(--dsw-alias-label-tertiary\); opacity: \.55; cursor: default; \}/)
})

test('settings UI uses host theme tokens while the library keeps its responsive container styles', () => {
  const { STYLES } = extractPlugin().plugin.__internals
  const settingsCss = STYLES.slice(STYLES.indexOf('.dsh-ta-settings {'), STYLES.indexOf('.dsh-ta-manager {'))
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(settingsCss), 'settings chrome uses host tokens instead of literal palette colors')
  assert.match(settingsCss, /var\(--dsw-alias-label-primary\)/)
  assert.match(settingsCss, /var\(--dsw-alias-label-tertiary\)/)
  assert.match(settingsCss, /var\(--dsw-alias-border-l3\)/)
  assert.match(settingsCss, /var\(--dsw-focus-ring-width\)/)
  assert.match(settingsCss, /@container \(max-width: 430px\) \{[\s\S]*?\.dsh-ta-setting-row \{ flex-direction: column; align-items: flex-start; gap: 10px; \}/)
  assert.match(settingsCss, /@media \(prefers-reduced-motion: reduce\) \{\n  \.dsh-ta-switch-track, \.dsh-ta-switch-thumb, \.dsh-ta-action \{ transition: none; \}/)
  assert.match(STYLES, /--ta-ink-soft: rgba\(232, 255, 250, \.90\)/)
  assert.match(STYLES, /--ta-ink-muted: rgba\(213, 247, 241, \.81\)/)
  assert.match(STYLES, /\.dsh-ta-manager \{\n  position: fixed;\n  inset: 0;\n  z-index: 1100;\n  display: flex;\n  align-items: center;\n  justify-content: center;/, 'the library is a full-viewport fixed body modal')
  assert.ok(!/;\s*r\s*\{/.test(STYLES), 'no stray selector text from the dock replacement survives')
  assert.equal((STYLES.match(/\{/g) || []).length, (STYLES.match(/\}/g) || []).length, 'style braces are balanced')
  assert.match(STYLES, /\.dsh-ta-manager \{[\s\S]*?container-type: inline-size;/)
  assert.match(STYLES, /@container \(max-width: 420px\) \{[\s\S]*?\.dsh-ta-gallery \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\); \}/)
  assert.match(STYLES, /@container \(max-width: 300px\) \{[\s\S]*?\.dsh-ta-add \{ width: 100%; justify-content: center; \}/)
})


test('beautify backdrop stays below host overlays so terminal takeover controls remain clickable', () => {
  const { BEAUTY_STYLES } = extractPlugin().plugin.__internals
  assert.ok(!/section\[data-sidebar-terminal\]\s*>\s*:not\(/.test(BEAUTY_STYLES), 'no blanket sibling override may reset takeover buttons to relative z-index')
  assert.ok(!BEAUTY_STYLES.includes(':not(.dsh-ta-layer):not(.dsh-ta-manager)'), 'the old blanket sibling rule is gone')
  assert.match(BEAUTY_STYLES, /section\[data-sidebar-terminal\] \{\n  position: relative !important;\n  isolation: isolate !important;\n  overflow: hidden !important;/)
  assert.match(BEAUTY_STYLES, /section\[data-sidebar-terminal\] > \.dsh-ta-layer \{\n  position: absolute;\n  inset: 0;\n  z-index: -1;/)
  assert.ok(!BEAUTY_STYLES.includes('z-index: 0;'), 'the backdrop layer no longer paints above host siblings')
  const xtermRule = BEAUTY_STYLES.match(/section\[data-sidebar-terminal\] > div:has\(> \.xterm\) \{[^}]*\}/)
  assert.ok(xtermRule !== null, 'the xterm wrapper still receives its translucent terminal colors')
  assert.ok(!/z-index|position\s*:/.test(xtermRule[0]), 'the host screen wrapper must not be promoted above the takeover controls')
  assert.ok(xtermRule[0].includes('background:'), 'the wrapper still only carries paint and padding rules')
  assert.equal((BEAUTY_STYLES.match(/\{/g) || []).length, (BEAUTY_STYLES.match(/\}/g) || []).length, 'beautify style braces are balanced')
})

test('media-tool copy is complete in both locales and covers availability, install, manual paths, and errors', () => {
  const { locales } = applyPlugin()
  const en = locales[0].messages.en
  const zh = locales[0].messages.zh
  const toolKeys = [
    'toolsTitle', 'toolsDesc', 'toolsLoading', 'toolsAvailable', 'toolsUnavailable', 'toolsSourceLabel',
    'toolsSourceEnv', 'toolsSourceChosen', 'toolsSourceDiscovered', 'toolsSourceManaged', 'toolsPathLabel',
    'toolsInstall', 'toolsInstalling', 'toolsInstallHelpUnsupported', 'toolsInstallHelpDownload',
    'toolsPathInputLabel', 'toolsPathPlaceholder', 'toolsPathHint', 'toolsUsePath', 'toolsCheckingPath',
    'toolsClearPath', 'toolsClearHelp', 'toolsClearingPath', 'toolsRetry', 'toolsInstalledNotice',
    'toolsChosenNotice', 'toolsClearedNotice', 'toolsActionFailed', 'libraryToolsTitle', 'libraryToolsDesc',
    'libraryToolsManualTitle', 'libraryToolsManualGuide', 'libraryToolsDownloadSite',
    'errorToolsRequest', 'errorToolInstallUnavailable', 'errorToolDownloadFailed', 'errorToolChecksumMismatch',
    'errorToolArchiveInvalid', 'errorToolInstallFailed', 'errorToolInstallBusy', 'errorToolPathInvalid',
    'errorToolNotFound', 'errorToolInvalid', 'errorToolMissingFfprobe',
  ]
  for (const key of toolKeys) {
    assert.ok(typeof en[key] === 'string' && en[key].trim().length > 0, 'missing English media-tool copy: ' + key)
    assert.ok(typeof zh[key] === 'string' && zh[key].trim().length > 0, 'missing Chinese media-tool copy: ' + key)
  }
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), 'media-tool keys are mirrored in both locales')
  assert.match(en.toolsTitle, /Media tools/i)
  assert.match(zh.toolsTitle, /媒体工具/)
  assert.match(en.toolsInstall, /download/i)
  assert.match(en.toolsInstall, /verify/i)
  assert.match(zh.toolsInstall, /一键下载/)
  assert.match(zh.toolsInstall, /校验/)
  assert.match(zh.toolsUsePath, /使用此路径/)
  assert.match(en.toolsUsePath, /use this path/i)
  assert.match(zh.toolsClearPath, /清除手动路径/)
  assert.match(zh.toolsClearHelp, /恢复自动检测/)
  assert.match(en.toolsPathHint, /ffprobe/)
  assert.match(zh.toolsPathHint, /ffprobe/)
  assert.match(zh.toolsSourceManaged, /插件托管/)
  assert.match(en.toolsSourceEnv, /Environment/i)
  assert.match(zh.libraryToolsTitle, /FFmpeg/)
  assert.match(en.libraryToolsDesc, /built-in Miku backdrop.*without FFmpeg/i)
  assert.match(zh.libraryToolsDesc, /内置初音.*不受影响/)
  assert.match(zh.libraryToolsDesc, /仅.*新/)
  assert.match(en.libraryToolsDesc, /only used when you add new/i)
  assert.ok(en.libraryToolsManualGuide.includes('DSH_TERMINAL_AMBIENCE_FFMPEG'))
  assert.ok(zh.libraryToolsManualGuide.includes('DSH_TERMINAL_AMBIENCE_FFMPEG'))
  assert.ok(en.libraryToolsManualGuide.includes('PATH'))
  assert.ok(zh.libraryToolsManualGuide.includes('PATH'))
  assert.match(en.libraryToolsManualGuide, /ffmpeg\.exe and ffprobe\.exe in the same folder/i)
  assert.match(zh.libraryToolsManualGuide, /ffmpeg\.exe 与 ffprobe\.exe 安装在同一目录/)
  assert.match(en.libraryToolsManualGuide, /PATH/)
  assert.match(zh.errorToolMissingFfprobe, /ffprobe/)
  assert.match(zh.errorToolChecksumMismatch, /校验失败/)
  assert.match(en.errorToolInstallBusy, /already in progress/i)
  assert.match(zh.errorToolInstallBusy, /正在安装/)
})

test('client wires all four JSON tools routes and renders the Settings media-tools area with host tokens', () => {
  const { STYLES, TOOLS_BASE } = extractPlugin().plugin.__internals
  assert.equal(TOOLS_BASE, '/terminal-ambience/api/tools')
  assert.ok(source.includes("const TOOLS_BASE = API_BASE + '/tools'"))
  assert.ok(source.includes("get: () => request(TOOLS_BASE, { method: 'GET' })"))
  assert.ok(source.includes("install: () => request(TOOLS_BASE + '/install', { method: 'POST' })"))
  assert.ok(source.includes("select: (ffmpegPath, ffprobePath) => {"))
  assert.ok(source.includes("request(TOOLS_BASE + '/select', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })"))
  assert.ok(source.includes("clear: () => request(TOOLS_BASE + '/select', { method: 'DELETE' })"))
  assert.match(source, /cache: 'no-store', credentials: 'same-origin', \.\.\.init/)

  const settingsSource = source.slice(source.indexOf('function AmbienceSettingsSection'), source.indexOf('function TerminalAmbienceOverlay'))
  assert.ok(settingsSource.indexOf("className: 'dsh-ta-settings-card dsh-ta-tools'") > settingsSource.indexOf("className: 'dsh-ta-action dsh-ta-manage'"), 'media tools sit below the three existing settings rows')
  assert.ok(settingsSource.includes("void mediaTools.refresh()"))
  assert.match(settingsSource, /const mediaTools = useMediaTools\(\)/)
  assert.match(settingsSource, /const toolsControl = toolsControlState\(mediaTools\.tools, mediaTools\.pending, mediaTools\.loading\)/)
  assert.match(settingsSource, /className: 'dsh-ta-tools-status',\n\s+role: 'status',\n\s+'aria-live': 'polite'/)
  assert.match(settingsSource, /role: 'alert', 'aria-live': 'polite'/)
  assert.ok(settingsSource.includes("text('toolsSourceLabel')"))
  assert.ok(settingsSource.includes("text('toolsPathLabel')"))
  assert.ok(settingsSource.includes("'data-ffmpeg-path': toolsStatus.ffmpegPath"))
  assert.ok(settingsSource.includes("'data-source': toolsStatus.source ?? 'none'"))
  assert.match(settingsSource, /className: 'dsh-ta-action dsh-ta-tools-install',\n\s+disabled: toolsControl\.installDisabled,\n\s+'aria-busy': mediaTools\.pending === 'install' \? 'true' : 'false'/)
  assert.match(settingsSource, /onClick: \(\) => \{ void installTools\(\) \}/)
  assert.ok(settingsSource.includes("text('toolsInstall')") || settingsSource.includes("toolsControl.installLabelKey"))
  assert.match(settingsSource, /className: 'dsh-ta-tools-form', onSubmit: submitToolsPath/)
  assert.match(settingsSource, /className: 'dsh-ta-action dsh-ta-tools-use',\n\s+disabled: toolsControl\.submitDisabled/)
  assert.match(settingsSource, /className: 'dsh-ta-tools-input',[\s\S]*?disabled: toolsControl\.pathDisabled/)
  assert.ok(settingsSource.includes("text('toolsPathPlaceholder')"))
  assert.match(settingsSource, /toolsControl\.clearVisible && h\('div', \{ className: 'dsh-ta-tools-clear-row' \}/)
  assert.match(settingsSource, /className: 'dsh-ta-action dsh-ta-tools-clear',\n\s+disabled: toolsControl\.clearDisabled/)
  assert.match(settingsSource, /className: 'dsh-ta-action dsh-ta-tools-retry'/)
  assert.ok(settingsSource.includes("toolErrorText(mediaTools.error, text)"))
  assert.ok(settingsSource.includes("setToolsNotice('toolsInstalledNotice')"))
  assert.ok(settingsSource.includes("setToolsNotice('toolsChosenNotice')"))
  assert.ok(settingsSource.includes("setToolsNotice('toolsClearedNotice')"))
  assert.ok(settingsSource.includes("'data-tools-available': toolsStatus.available ? 'true' : 'false'"))

  const settingsCss = STYLES.slice(STYLES.indexOf('.dsh-ta-settings {'), STYLES.indexOf('.dsh-ta-manager {'))
  assert.match(settingsCss, /\.dsh-ta-tools-head \{[\s\S]*?color: var\(--dsw-alias-label-tertiary\)/)
  assert.match(settingsCss, /\.dsh-ta-tools-status \{[\s\S]*?color: var\(--dsw-alias-label-primary\)/)
  assert.match(settingsCss, /\.dsh-ta-tools-status\[data-tools-state='available'\] \{ color: var\(--dsw-alias-state-business-primary\); \}/)
  assert.match(settingsCss, /\.dsh-ta-tools-status\[data-tools-state='unavailable'\] \{ color: var\(--dsw-alias-state-warn-primary\); \}/)
  assert.match(settingsCss, /\.dsh-ta-tools-install \{ border-color: var\(--dsw-alias-state-business-primary\); \}/)
  assert.match(settingsCss, /\.dsh-ta-tools-input \{[\s\S]*?border: \.5px solid var\(--dsw-alias-border-l3\);[\s\S]*?background: var\(--dsw-alias-bg-layer-2\);[\s\S]*?color: var\(--dsw-alias-label-primary\);/)
  assert.match(settingsCss, /\.dsh-ta-tools-feedback\[data-tone='error'\] \{ color: var\(--dsw-alias-state-error-primary\); \}/)
  assert.match(settingsCss, /\.dsh-ta-tools-path \{[\s\S]*?overflow-wrap: anywhere;/)
  assert.match(settingsCss, /@container \(max-width: 430px\) \{[\s\S]*?\.dsh-ta-tools-form \{ flex-direction: column; align-items: stretch; \}/)
  assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(settingsCss), 'settings chrome uses host tokens instead of literal palette colors')
  assert.ok(!/rgba?\(/.test(settingsCss), 'settings tools chrome contains no literal color functions')
  assert.ok(!/color:\s*(?:white|black|red|green|blue|gray|grey|silver|orange|yellow|purple|pink)\b/i.test(settingsCss), 'settings tools chrome contains no named palette colors')
})

test('backdrop library renders the FFmpeg setup panel and gates uploads on tools availability', () => {
  const { STYLES } = extractPlugin().plugin.__internals
  const surfaceSource = source.slice(source.indexOf('function AmbienceSurface'), source.indexOf('function AmbienceSettingsSection'))
  assert.ok(surfaceSource.includes("const mediaTools = useMediaTools()"))
  assert.match(surfaceSource, /const toolsControl = toolsControlState\(mediaTools\.tools, mediaTools\.pending, mediaTools\.loading\)/)
  assert.match(surfaceSource, /const canUpload = canUploadWithTools\(\{ busy, libraryLoading, toolsLoading: mediaTools\.loading, library, tools: mediaTools\.tools, toolsPending: mediaTools\.pending \}\)/)
  assert.match(surfaceSource, /disabled: !canUpload, onClick: \(\) => fileInputRef\.current\?\.click\(\)/)
  assert.match(surfaceSource, /if \(files\.length === 0 \|\| !canUpload\) return/)
  assert.match(surfaceSource, /const onDrop = event => \{[\s\S]*?if \(!canUpload\) return\n\s+void handleFiles/)
  assert.match(surfaceSource, /if \(canUpload\) setDragActive\(true\)/)
  assert.match(surfaceSource, /if \(canUpload\) event\.dataTransfer\.dropEffect = 'copy'/)
  assert.match(surfaceSource, /void mediaTools\.refresh\(\)[\s\S]*?\[managerOpen, beautified, mediaTools\.refresh\]/, 'opening the library fetches tool status')

  assert.ok(surfaceSource.includes("className: 'dsh-ta-tools'"))
  assert.ok(surfaceSource.includes("text('libraryToolsTitle')"))
  assert.ok(surfaceSource.includes("text('libraryToolsDesc')"))
  assert.ok(surfaceSource.includes("text('libraryToolsManualTitle')"))
  assert.ok(surfaceSource.includes("text('libraryToolsManualGuide')"))
  assert.ok(surfaceSource.includes("className: 'dsh-ta-tools-link', href: 'https://ffmpeg.org/download.html', target: '_blank', rel: 'noopener noreferrer'"))
  assert.ok(surfaceSource.includes("text('libraryToolsDownloadSite')"))
  assert.match(surfaceSource, /'data-tools-available': toolsStatus\.available \? 'true' : 'false'/)
  assert.match(surfaceSource, /'data-tools-installing': mediaTools\.pending === 'install' \? 'true' : 'false'/)
  assert.match(surfaceSource, /'data-tools-state': toolsStateAttr, 'data-tone': toolsToneAttr/)
  assert.match(surfaceSource, /role: 'status', 'aria-live': 'polite'/)
  assert.match(surfaceSource, /role: 'alert', 'aria-live': 'polite'/)
  assert.match(surfaceSource, /className: 'dsh-ta-tools-install',\n\s+disabled: toolsControl\.installDisabled,\n\s+'aria-busy': mediaTools\.pending === 'install' \? 'true' : 'false'/)
  assert.match(surfaceSource, /onClick: \(\) => \{ void handleInstallTools\(\) \}/)
  assert.match(surfaceSource, /className: 'dsh-ta-tools-form', onSubmit: handleUseToolsPath/)
  assert.match(surfaceSource, /className: 'dsh-ta-tools-input',[\s\S]*?disabled: toolsControl\.pathDisabled/)
  assert.match(surfaceSource, /className: 'dsh-ta-tools-use',\n\s+disabled: toolsControl\.submitDisabled/)
  assert.match(surfaceSource, /className: 'dsh-ta-tools-retry',\n\s+disabled: toolsControl\.retryDisabled/)
  assert.ok(surfaceSource.includes("toolErrorText(mediaTools.error, text)"))
  assert.match(surfaceSource, /const next = await mediaTools\.install\(\)[\s\S]*?if \(next !== null\) setNotice\(\{ tone: 'ok', text: text\('toolsInstalledNotice'\) \}\)/)
  assert.match(surfaceSource, /const next = await mediaTools\.select\(toolsPath\)[\s\S]*?setToolsPath\(''\)[\s\S]*?text\('toolsChosenNotice'\)/)
  assert.match(surfaceSource, /if \(error\?\.code === 'ffmpeg-unavailable'\) toolsLost = true/)
  assert.match(surfaceSource, /if \(toolsLost\) \{\n\s+mediaTools\.markUnavailable\(\)\n\s+void mediaTools\.refresh\(\)\n\s+\}/)
  const dropIndex = surfaceSource.indexOf("h('div', { className: 'dsh-ta-drop' }")
  const panelUseIndex = surfaceSource.indexOf('        toolsPanel,\n        statusNode,')
  assert.ok(dropIndex > 0 && panelUseIndex > dropIndex, 'the setup panel is rendered in the upload area right after the drop zone')
  assert.ok(surfaceSource.includes('statusNode,') && surfaceSource.includes('galleryNode,') && surfaceSource.includes('toolsPanel,'))

  const managerCss = STYLES.slice(STYLES.indexOf('.dsh-ta-manager {'))
  assert.match(managerCss, /\.dsh-ta-tools \{[\s\S]*?color: var\(--ta-ink-soft\)/)
  assert.match(managerCss, /\.dsh-ta-tools-install \{[\s\S]*?background: linear-gradient\(135deg, #7ef3e3, #4bd3cf\)/)
  assert.match(managerCss, /\.dsh-ta-tools-link \{[\s\S]*?color: var\(--ta-cyan\)/)
  assert.match(managerCss, /\.dsh-ta-tools-input \{[\s\S]*?border: 1px solid var\(--ta-border\)/)
  assert.match(managerCss, /@container \(max-width: 420px\) \{[\s\S]*?\.dsh-ta-tools-form \{ flex-direction: column; align-items: stretch; \}/)
  assert.match(managerCss, /@container \(max-width: 420px\) \{[\s\S]*?\.dsh-ta-tools-install-row \{ flex-direction: column; align-items: flex-start; \}/)
  assert.match(managerCss, /@container \(max-width: 300px\) \{[\s\S]*?\.dsh-ta-tools-install \{ width: 100%; justify-content: center; \}/)
  assert.match(managerCss, /@container \(max-width: 300px\) \{[\s\S]*?\.dsh-ta-tools-use, \.dsh-ta-tools-retry \{ align-self: stretch; \}/)
})

test('backdrop manager reserves desktop title-bar safe areas and keeps its blur on a pseudo-element', () => {
  const { STYLES } = extractPlugin().plugin.__internals
  const managerRule = STYLES.match(/\.dsh-ta-manager\s*\{[^}]*position:\s*fixed;[^}]*\}/)?.[0] ?? ''
  assert.ok(managerRule !== '', 'the fixed manager rule is emitted')
  assert.ok(managerRule.includes('padding: max(16px, var(--dsh-frame-overlay-top, 16px)) 16px;'), 'Desktop title-bar overlays reserve top padding; Web falls back to 16px')
  assert.ok(managerRule.includes('background: transparent;'), 'the manager itself no longer paints the dim/blur surface')
  assert.ok(!managerRule.includes('backdrop-filter'), 'backdrop-filter moved off the padded manager box')
  const beforeRule = STYLES.match(/\.dsh-ta-manager::before\s*\{[^}]*\}/)?.[0] ?? ''
  assert.ok(beforeRule !== '', 'the manager pseudo-element carries the backdrop surface')
  assert.ok(beforeRule.includes("content: '';"))
  assert.ok(beforeRule.includes('position: absolute;'))
  assert.ok(beforeRule.includes('inset: var(--dsh-frame-chrome-top, 0px) 0 0;'), 'the surface starts below Desktop chrome and covers Web edge-to-edge')
  assert.ok(beforeRule.includes('z-index: -1;'), 'the surface stays behind the manager content')
  assert.ok(beforeRule.includes('pointer-events: none;'))
  assert.ok(beforeRule.includes('background: linear-gradient('))
  assert.ok(beforeRule.includes('-webkit-backdrop-filter: blur(9px) saturate(1.1);'))
  assert.ok(beforeRule.includes('backdrop-filter: blur(9px) saturate(1.1);'))
})
