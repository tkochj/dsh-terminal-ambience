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
  assert.equal(registration.id, 'dsh-terminal-ambience')
  const react = { createElement() {}, Fragment: Symbol('Fragment'), useCallback() {}, useEffect() {}, useRef() {}, useState() {} }
  const reactDom = { createPortal() {} }
  const plugin = registration.factory(name => name === 'react' ? react : reactDom)
  return { plugin, registration }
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
  const { plugin } = extractPlugin()
  assert.deepEqual(plugin.inject, ['slots', 'locale'])
  assert.equal(typeof plugin.apply, 'function')
  assert.equal(plugin.__internals.BACKDROP_FIT, 'cover')
  assert.equal('mediaFitMode' in plugin.__internals, false, 'the narrow-pane contain mode is gone')
  assert.equal(typeof plugin.__internals.dispatchAmbienceCommand, 'function')
  assert.equal(typeof plugin.__internals.playbackControlState, 'function')
})

test('apply owns localization and registers the root overlay plus localized settings section', () => {
  const { locales, injects, registrations } = applyPlugin()
  assert.equal(locales.length, 1)
  assert.equal(locales[0].namespace, 'terminalAmbience')
  assert.deepEqual(Object.keys(locales[0].messages).sort(), ['en', 'zh'])
  const en = locales[0].messages.en
  const zh = locales[0].messages.zh
  const enKeys = Object.keys(en).sort()
  const zhKeys = Object.keys(zh).sort()
  assert.deepEqual(zhKeys, enKeys, 'both locales must define the same keys')
  for (const key of enKeys) {
    assert.ok(en[key].trim().length > 0, 'empty English copy: ' + key)
    assert.ok(zh[key].trim().length > 0, 'empty Chinese copy: ' + key)
  }
  assert.match(zh.settingsNav, /终端氛围/)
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
  assert.equal(section.options.label(), '终端氛围')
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
  assert.ok(!source.includes('--terminal-cursor:'), 'must leave cursor contrast selection to DSH and xterm')
  assert.ok(source.includes('background-color: rgba(133, 244, 231, .94) !important;'))
  assert.ok(source.includes('color: #04212b !important;'))
  assert.ok(BEAUTY_STYLES.includes('xterm-scrollable-element { background-color: rgba(6, 24, 34, .02) !important;'))
  assert.ok(BEAUTY_STYLES.includes('filter: saturate(1.08) contrast(1.03) brightness(.90);'))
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
  assert.equal(AMBIENCE_COMMAND_EVENT, 'dsh-terminal-ambience:command')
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
  assert.match(source, /mode === 'image' && poster !== ''/)
  assert.match(source, /return \{ mode: 'none', video: '', poster: '', sourceAspect: 0 \}/)
  assert.match(source, /const rawAspect = Number\(value\?\.sourceAspect\)/)
  assert.match(source, /previous\.sourceAspect === next\.sourceAspect/)
  assert.ok(source.includes("cache: 'no-store'"))
  assert.ok(source.includes("credentials: 'same-origin'"))
  assert.match(source, /const active = beautyOn && \(override === null \? !reducedMotion : override\)/)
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
