import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))
const source = await readFile(join(root, '..', 'client.js'), 'utf8')

let lastRequestedModules = []

function loadInternals(fakeWindow = {}) {
  let registration
  const windowObject = { __ModuleLoader__: { load(value) { registration = value } }, ...fakeWindow }
  new Function('window', source)(windowObject)
  const react = { createElement() {}, Fragment: Symbol('Fragment'), useCallback() {}, useEffect() {}, useRef() {}, useState() {} }
  const reactDom = { createPortal() {} }
  const requested = []
  const modules = { react, 'react-dom': reactDom }
  const internals = registration.factory(name => {
    requested.push(name)
    if (!Object.hasOwn(modules, name)) throw new Error('unexpected client module: ' + name)
    return modules[name]
  }).__internals
  lastRequestedModules = requested
  return internals
}

function makeEventWindow(extra = {}) {
  const listeners = new Map()
  return {
    addEventListener(type, listener) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(listener) },
    removeEventListener(type, listener) { listeners.get(type)?.delete(listener) },
    dispatchEvent(event) { for (const listener of [...(listeners.get(event.type) ?? [])]) listener(event); return true },
    ...extra,
  }
}

test('selected files are snapshotted before the file input is cleared', () => {
  const { takeSelectedFiles } = loadInternals()
  let value = 'C:\\fakepath\\accept.png'
  let files = [{ name: 'accept.png', size: 42, type: 'image/png' }, { name: 'clip.mp4', size: 84, type: 'video/mp4' }]
  const input = {
    get files() { return files },
    set files(next) { files = next },
    get value() { return value },
    set value(next) { value = next; if (next === '') files.length = 0 },
  }
  const live = input.files
  input.value = ''
  assert.equal(live.length, 0, 'the old live FileList really becomes empty after clearing the input')
  input.value = 'C:\\fakepath\\accept.png'
  input.files = [{ name: 'accept.png', size: 42, type: 'image/png' }, { name: 'clip.mp4', size: 84, type: 'video/mp4' }]

  const snapshot = takeSelectedFiles({ currentTarget: input })
  assert.ok(Array.isArray(snapshot), 'returns a real array, not the live FileList')
  assert.deepEqual(snapshot.map(file => file.name), ['accept.png', 'clip.mp4'])
  assert.equal(input.value, '', 'input is still reset so the same file can be selected again')
  assert.equal(input.files.length, 0)
  assert.equal(snapshot[1].name, 'clip.mp4', 'the snapshot survives the reset')
  assert.deepEqual(takeSelectedFiles(null), [])
  assert.equal(takeSelectedFiles({ target: {} }).length, 0)
})

test('all backdrops keep the original full-bleed cover at every pane width', () => {
  const internals = loadInternals()
  assert.equal(internals.BACKDROP_FIT, 'cover')
  assert.equal('mediaFitMode' in internals, false, 'no aspect or width branch can turn the backdrop into a letterboxed band')
  assert.equal('NARROW_PANE_MAX_WIDTH' in internals, false)
  assert.ok(!('frameFor' in internals) && !('sameFrame' in internals), 'the range observer was removed with the contain mode')
})

test('settings commands reach the terminal surfaces through one event channel and can be unsubscribed', () => {
  const eventWindow = makeEventWindow()
  const {
    dispatchAmbienceCommand, subscribeAmbienceCommands,
    AMBIENCE_COMMAND_EVENT, COMMAND_PAUSE_BACKDROP, COMMAND_PLAY_BACKDROP, COMMAND_OPEN_LIBRARY,
  } = loadInternals(eventWindow)
  const seen = []
  const off = subscribeAmbienceCommands(command => seen.push(command))
  assert.equal(eventWindow.dispatchEvent(new CustomEvent(AMBIENCE_COMMAND_EVENT, { detail: 'unrelated-action' })) && seen.length, 0, 'unknown commands are ignored')
  dispatchAmbienceCommand(COMMAND_PAUSE_BACKDROP)
  dispatchAmbienceCommand(COMMAND_PLAY_BACKDROP)
  dispatchAmbienceCommand(COMMAND_OPEN_LIBRARY)
  assert.deepEqual(seen, ['pause-backdrop', 'play-backdrop', 'open-backdrop-library'])
  off()
  dispatchAmbienceCommand(COMMAND_PAUSE_BACKDROP)
  assert.deepEqual(seen, ['pause-backdrop', 'play-backdrop', 'open-backdrop-library'], 'unsubscribed handlers stop receiving commands')
  assert.doesNotThrow(() => dispatchAmbienceCommand(COMMAND_PAUSE_BACKDROP), 'missing browser dispatch support is a no-op')
  const mod = loadInternals()
  const noop = mod.subscribeAmbienceCommands(() => { assert.fail('not called') })
  assert.equal(typeof noop, 'function')
  noop()
  assert.doesNotThrow(() => mod.dispatchAmbienceCommand(mod.COMMAND_PLAY_BACKDROP))
})

test('surface state is aggregated for Settings and subscribers hear only real changes', () => {
  const {
    getAmbienceControlSnapshot, subscribeAmbienceControls, publishAmbienceSurface, removeAmbienceSurface,
  } = loadInternals()
  const seen = []
  const off = subscribeAmbienceControls(snapshot => seen.push(snapshot))
  assert.deepEqual(getAmbienceControlSnapshot(), { terminalReady: false, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'none', playing: false, pausedByUser: false, videoCount: 0, playingCount: 0 })

  assert.equal(publishAmbienceSurface('a', { hasVideo: true, failed: false, shouldPause: true, managerOpen: false, mode: 'video' }), true)
  assert.deepEqual(getAmbienceControlSnapshot(), { terminalReady: true, hasVideo: true, videoUnavailable: false, shouldPause: true, libraryOpen: false, mode: 'video', playing: false, pausedByUser: false, videoCount: 1, playingCount: 0 })
  assert.equal(seen.length, 1)
  assert.equal(publishAmbienceSurface('a', { hasVideo: true, failed: false, shouldPause: true, managerOpen: false, mode: 'video' }), false, 'identical state does not wake Settings')
  assert.equal(seen.length, 1)
  assert.equal(publishAmbienceSurface('', { mode: 'video' }), false, 'a surface without an id is ignored')

  publishAmbienceSurface('a', { hasVideo: true, failed: false, shouldPause: false, managerOpen: true, mode: 'video' })
  assert.equal(seen.at(-1).shouldPause, false)
  assert.equal(getAmbienceControlSnapshot().libraryOpen, true)
  assert.deepEqual(getAmbienceControlSnapshot(), seen.at(-1))

  assert.equal(removeAmbienceSurface('a'), true)
  assert.deepEqual(seen.at(-1), { terminalReady: false, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'none', playing: false, pausedByUser: false, videoCount: 0, playingCount: 0 })
  assert.equal(removeAmbienceSurface('a'), false)

  publishAmbienceSurface('image', { hasVideo: false, failed: false, shouldPause: false, managerOpen: false, mode: 'image' })
  assert.deepEqual(getAmbienceControlSnapshot(), { terminalReady: true, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'image', playing: false, pausedByUser: false, videoCount: 0, playingCount: 0 })
  publishAmbienceSurface('image', { hasVideo: false, failed: false, shouldPause: false, managerOpen: false, mode: 'loading' })
  assert.equal(getAmbienceControlSnapshot().mode, 'loading')
  publishAmbienceSurface('bad-video', { hasVideo: true, failed: true, shouldPause: false, managerOpen: false, mode: 'video' })
  assert.equal(getAmbienceControlSnapshot().videoUnavailable, true)
  publishAmbienceSurface('bad-video', { hasVideo: true, failed: false, shouldPause: false, managerOpen: false, mode: 'video' })
  assert.equal(getAmbienceControlSnapshot().videoUnavailable, false, 'a successful retry makes playback available again')

  const countBeforeUnsubscribe = seen.length
  off()
  removeAmbienceSurface('image')
  assert.equal(seen.length, countBeforeUnsubscribe, 'unsubscribed Settings components are not notified')
})

test('playback control reflects terminal availability, beautification, media mode and errors', () => {
  const { playbackControlState } = loadInternals()
  const videoPlaying = { terminalReady: true, hasVideo: true, videoUnavailable: false, shouldPause: true, libraryOpen: false, mode: 'video' }
  assert.deepEqual(playbackControlState(videoPlaying, true), { available: true, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescPlaying' })
  assert.deepEqual(playbackControlState({ ...videoPlaying, shouldPause: false }, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' }, 'paused videos offer Play ambience')
  assert.deepEqual(playbackControlState({ ...videoPlaying, shouldPause: false, mode: 'video', terminalReady: true }, true).descKey, 'settingsPlaybackDescPaused')
  assert.deepEqual(playbackControlState(videoPlaying, false), { available: false, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescOff' }, 'beautify off disables playback')
  assert.deepEqual(playbackControlState({ terminalReady: false, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'none' }, true), { available: false, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescNoTerminal' })
  assert.equal(playbackControlState({ ...videoPlaying, videoUnavailable: true, shouldPause: false }, true).descKey, 'settingsPlaybackDescUnavailable')
  assert.equal(playbackControlState({ ...videoPlaying, hasVideo: false, videoUnavailable: false, shouldPause: false, mode: 'image' }, true).descKey, 'settingsPlaybackDescImage')
  assert.equal(playbackControlState({ ...videoPlaying, hasVideo: false, videoUnavailable: false, shouldPause: false, mode: 'loading' }, true).descKey, 'settingsPlaybackDescLoading')
  assert.equal(playbackControlState({ ...videoPlaying, hasVideo: false, videoUnavailable: false, shouldPause: false, mode: 'none' }, true).descKey, 'settingsPlaybackDescNone')
  assert.equal(playbackControlState({ ...videoPlaying, hasVideo: false, mode: 'image' }, true).available, false, 'a still image has no pause affordance')
})

test('backdrop control requires beautification and an open terminal, and explains why when disabled', () => {
  const { backdropControlState } = loadInternals()
  const ready = { terminalReady: true, hasVideo: true, videoUnavailable: false, shouldPause: true, libraryOpen: false, mode: 'video' }
  assert.deepEqual(backdropControlState(ready, true), { available: true, descKey: 'settingsBackdropDesc' })
  assert.deepEqual(backdropControlState({ ...ready, hasVideo: false, mode: 'image' }, true), { available: true, descKey: 'settingsBackdropDesc' }, 'the library is available for still images too')
  assert.deepEqual(backdropControlState(ready, false), { available: false, descKey: 'settingsBackdropDescOff' })
  assert.deepEqual(backdropControlState({ ...ready, terminalReady: false }, true), { available: false, descKey: 'settingsBackdropDescNoTerminal' })
})

test('manifest source aspect is normalized and part of media identity', () => {
  const { normalizeMedia, sameMedia } = loadInternals()
  const wide = normalizeMedia({ mode: 'video', video: 'v1', poster: 'p1', sourceAspect: 1.777777 })
  assert.deepEqual(wide, { mode: 'video', video: 'v1', poster: 'p1', sourceAspect: 1.7778 })
  assert.deepEqual(normalizeMedia({ mode: 'image', video: null, poster: 'p1', sourceAspect: '0.5625' }), { mode: 'image', video: '', poster: 'p1', sourceAspect: 0.5625 })
  assert.deepEqual(normalizeMedia({ mode: 'video', video: 'v1', poster: 'p1' }), { mode: 'video', video: 'v1', poster: 'p1', sourceAspect: 0 })
  assert.deepEqual(normalizeMedia({ mode: 'video', video: 'v1', poster: 'p1', sourceAspect: -1 }), { mode: 'video', video: 'v1', poster: 'p1', sourceAspect: 0 })
  assert.deepEqual(normalizeMedia(null), { mode: 'none', video: '', poster: '', sourceAspect: 0 })
  assert.equal(sameMedia(wide, { ...wide }), true)
  assert.equal(sameMedia(wide, { ...wide, sourceAspect: 2 }), false, 'rotation or source changes require a new fit')
  assert.equal(sameMedia(wide, { ...wide, video: 'v2' }), false)
})

test('beautify preference defaults on, persists off/on, and announces changes', () => {
  const key = 'dsh-terminal-ambience:beautify'
  const store = new Map()
  const events = []
  const fakeWindow = {
    localStorage: {
      getItem(name) { return store.has(name) ? store.get(name) : null },
      setItem(name, value) { store.set(name, String(value)) },
    },
    dispatchEvent(event) { events.push(event); return true },
  }
  const { readBeautifyPreference, writeBeautifyPreference, BEAUTIFY_STORAGE_KEY, BEAUTIFY_EVENT } = loadInternals(fakeWindow)
  assert.equal(BEAUTIFY_STORAGE_KEY, key)
  assert.equal(BEAUTIFY_EVENT, 'dsh-terminal-beautify:beautify-change')
  assert.equal(readBeautifyPreference(), true, 'fresh profiles are beautified by default')
  writeBeautifyPreference(false)
  assert.equal(store.get(key), 'off')
  assert.equal(events.at(-1).type, BEAUTIFY_EVENT)
  assert.equal(events.at(-1).detail, false)
  assert.equal(readBeautifyPreference(), false)
  writeBeautifyPreference(true)
  assert.equal(store.get(key), 'on')
  assert.equal(events.at(-1).detail, true)
  assert.equal(readBeautifyPreference(), true)
  const broken = loadInternals({ localStorage: { getItem() { throw new Error('blocked') } } })
  assert.equal(broken.readBeautifyPreference(), true, 'storage failures must not break the surface')
})


test('media-tools API calls all four same-origin no-store JSON routes with mocked fetch', async () => {
  const { createToolsApi, TOOLS_BASE, normalizeToolsStatus } = loadInternals()
  assert.equal(TOOLS_BASE, '/terminal-ambience/api/tools')
  const calls = []
  const toolsPayload = {
    available: true,
    ffmpegPath: 'C:\\tools\\ffmpeg\\bin\\ffmpeg.exe',
    ffprobePath: 'C:\\tools\\ffmpeg\\bin\\ffprobe.exe',
    source: 'managed',
    chosenPath: null,
    managedAvailable: true,
    canInstall: true,
    platform: 'win32',
    arch: 'x64',
    reason: null,
    installLabel: 'FFmpeg 8.1.2 essentials · Windows x64',
  }
  const fakeFetch = async (url, init) => {
    calls.push({ url, init })
    return { ok: true, status: 200, async json() { return { tools: toolsPayload } } }
  }
  const api = createToolsApi(fakeFetch)

  const got = await api.get()
  assert.equal(calls.at(-1).url, '/terminal-ambience/api/tools')
  assert.equal(calls.at(-1).init.method, 'GET')
  assert.equal(got.available, true)
  assert.equal(got.source, 'managed')
  assert.equal(got.ffmpegPath, toolsPayload.ffmpegPath)
  assert.equal(got.ffprobePath, toolsPayload.ffprobePath)
  assert.equal(got.installLabel, toolsPayload.installLabel)

  const installed = await api.install()
  assert.equal(installed.source, 'managed')
  assert.equal(calls.at(-1).url, '/terminal-ambience/api/tools/install')
  assert.equal(calls.at(-1).init.method, 'POST')
  assert.equal(calls.at(-1).init.body, undefined, 'install needs no JSON body')

  await api.select('C:\\ffmpeg\\bin\\ffmpeg.exe')
  assert.equal(calls.at(-1).url, '/terminal-ambience/api/tools/select')
  assert.equal(calls.at(-1).init.method, 'POST')
  assert.equal(calls.at(-1).init.headers['Content-Type'], 'application/json')
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { ffmpegPath: 'C:\\ffmpeg\\bin\\ffmpeg.exe' })

  await api.select('C:\\ffmpeg\\bin\\ffmpeg.exe', 'C:\\probe\\ffprobe.exe')
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { ffmpegPath: 'C:\\ffmpeg\\bin\\ffmpeg.exe', ffprobePath: 'C:\\probe\\ffprobe.exe' })

  await api.select('C:\\ffmpeg\\bin\\ffmpeg.exe', '   ')
  assert.deepEqual(JSON.parse(calls.at(-1).init.body), { ffmpegPath: 'C:\\ffmpeg\\bin\\ffmpeg.exe' }, 'a blank ffprobe override is omitted')

  const cleared = await api.clear()
  assert.equal(cleared.available, true)
  assert.equal(calls.at(-1).url, '/terminal-ambience/api/tools/select')
  assert.equal(calls.at(-1).init.method, 'DELETE')

  for (const call of calls) {
    assert.equal(call.init.cache, 'no-store', 'every tools call bypasses the cache')
    assert.equal(call.init.credentials, 'same-origin', 'every tools call carries same-origin credentials')
  }

  assert.deepEqual(normalizeToolsStatus(null), {
    available: false, ffmpegPath: null, ffprobePath: null, source: null, chosenPath: null,
    managedAvailable: false, canInstall: false, platform: null, arch: null, reason: null, installLabel: null,
  })
})

test('media-tools error envelopes map to localized messages and stay retryable', async () => {
  const { createToolsApi, toolErrorText, MESSAGES } = loadInternals()
  const errors = [
    ['tool-install-unavailable', 400, 'errorToolInstallUnavailable'],
    ['tool-download-failed', 502, 'errorToolDownloadFailed'],
    ['tool-checksum-mismatch', 422, 'errorToolChecksumMismatch'],
    ['tool-archive-invalid', 422, 'errorToolArchiveInvalid'],
    ['tool-install-failed', 500, 'errorToolInstallFailed'],
    ['tool-install-busy', 409, 'errorToolInstallBusy'],
    ['tool-path-invalid', 400, 'errorToolPathInvalid'],
    ['tool-not-found', 404, 'errorToolNotFound'],
    ['tool-invalid', 422, 'errorToolInvalid'],
    ['tool-missing-ffprobe', 422, 'errorToolMissingFfprobe'],
  ]
  const actions = ['get', 'install', 'select', 'clear']
  for (const [code, status, key] of errors) {
    const api = createToolsApi(async () => ({ ok: false, status, async json() { return { error: { code, message: 'server text for ' + code } } } }))
    for (const action of actions) {
      const run = () => action === 'get' ? api.get() : action === 'install' ? api.install() : action === 'clear' ? api.clear() : api.select('C:\\ffmpeg\\bin\\ffmpeg.exe')
      await assert.rejects(run, error => {
        assert.equal(error.code, code, 'envelope code is preserved through the client')
        assert.equal(error.status, status)
        const en = toolErrorText(error, name => MESSAGES.en[name] ?? name)
        const zh = toolErrorText(error, name => MESSAGES.zh[name] ?? name)
        assert.equal(en, MESSAGES.en[key], 'English copy for ' + code)
        assert.equal(zh, MESSAGES.zh[key], 'Chinese copy for ' + code)
        assert.ok(!en.includes('server text') && !zh.includes('server text'), 'known error codes never leak the raw server message')
        return true
      })
    }
    assert.ok(MESSAGES.en[key].length > 0 && MESSAGES.zh[key].length > 0)
  }

  const unknown = createToolsApi(async () => ({ ok: false, status: 418, async json() { return { error: { code: 'some-new-code', message: 'raw server text' } } } }))
  await assert.rejects(unknown.get(), error => {
    assert.equal(error.code, 'some-new-code')
    assert.equal(toolErrorText(error, name => MESSAGES.en[name] ?? name), MESSAGES.en.toolsActionFailed)
    assert.equal(toolErrorText(error, name => MESSAGES.zh[name] ?? name), MESSAGES.zh.toolsActionFailed)
    return true
  })

  const offline = createToolsApi(async () => { throw new TypeError('fetch failed') })
  await assert.rejects(offline.install(), error => {
    assert.equal(error.code, 'tools-request-failed')
    assert.equal(toolErrorText(error, name => MESSAGES.en[name] ?? name), MESSAGES.en.errorToolsRequest)
    assert.equal(toolErrorText(error, name => MESSAGES.zh[name] ?? name), MESSAGES.zh.errorToolsRequest)
    return true
  })

  assert.equal(toolErrorText({ code: 'ffmpeg-unavailable' }, name => MESSAGES.en[name] ?? name), MESSAGES.en.errorFfmpegMissing, 'existing upload error mapping is unchanged')
  assert.equal(toolErrorText(null, name => MESSAGES.zh[name] ?? name), MESSAGES.zh.toolsActionFailed)
})

test('tools status normalization and control mapping drive source labels, buttons, busy states, and errors', () => {
  const { normalizeToolsStatus, toolsSourceKey, toolsControlState, MESSAGES } = loadInternals()
  const managed = {
    available: true,
    ffmpegPath: 'C:\\Users\\me\\.dsh\\terminal-ambience\\tools\\ffmpeg\\8.1.2-win64\\bin\\ffmpeg.exe',
    ffprobePath: 'C:\\Users\\me\\.dsh\\terminal-ambience\\tools\\ffmpeg\\8.1.2-win64\\bin\\ffprobe.exe',
    source: 'managed',
    chosenPath: null,
    managedAvailable: true,
    canInstall: true,
    platform: 'win32',
    arch: 'x64',
    reason: null,
    installLabel: 'FFmpeg 8.1.2 essentials · Windows x64',
  }
  const missing = {
    available: false,
    ffmpegPath: null,
    ffprobePath: null,
    source: null,
    chosenPath: null,
    managedAvailable: false,
    canInstall: true,
    platform: 'win32',
    arch: 'x64',
    reason: null,
    installLabel: 'FFmpeg 8.1.2 essentials · Windows x64',
  }

  assert.equal(normalizeToolsStatus({ available: true, ffmpegPath: '', source: 'managed' }).available, false, 'available without a resolved path is treated as unavailable')
  assert.equal(normalizeToolsStatus({ available: false, ffmpegPath: 'C:\\ffmpeg.exe', source: 'managed' }).source, null)
  assert.equal(normalizeToolsStatus({ available: false, ffmpegPath: 'C:\\ffmpeg.exe', source: 'managed' }).ffmpegPath, null)
  assert.equal(normalizeToolsStatus({ available: true, ffmpegPath: 'C:\\ffmpeg.exe', source: 'made-up' }).source, null)
  assert.equal(normalizeToolsStatus({ available: true, ffmpegPath: 'C:\\ffmpeg.exe', reason: 'made-up' }).reason, null)
  assert.equal(normalizeToolsStatus({ available: false, chosenPath: 'C:\\ffmpeg.exe' }).chosenPath, 'C:\\ffmpeg.exe', 'a saved manual path survives an unavailable resolution')
  assert.equal(normalizeToolsStatus({ available: true, ffmpegPath: 'C:\\ffmpeg.exe', chosenPath: '   ' }).chosenPath, null)
  assert.equal(normalizeToolsStatus({ available: true, ffmpegPath: 'C:\\ffmpeg.exe', reason: 'unsupported-platform' }).reason, 'unsupported-platform')

  let state = toolsControlState(managed, null, false)
  assert.equal(state.available, true)
  assert.equal(state.status.source, 'managed')
  assert.equal(state.sourceKey, 'toolsSourceManaged')
  assert.equal(state.statusTextKey, 'toolsAvailable')
  assert.equal(state.busy, false)
  assert.equal(state.installVisible, true)
  assert.equal(state.installDisabled, false)
  assert.equal(state.installLabelKey, 'toolsInstall')
  assert.equal(state.installHelpKey, null)
  assert.equal(state.submitLabelKey, 'toolsUsePath')
  assert.equal(state.pathDisabled, false)
  assert.equal(state.submitDisabled, false)
  assert.equal(state.clearVisible, false)
  assert.equal(state.clearDisabled, false)
  assert.equal(state.retryDisabled, false)
  assert.equal(state.uploadAllowed, true)

  const sources = [['env', 'toolsSourceEnv'], ['chosen', 'toolsSourceChosen'], ['discovered', 'toolsSourceDiscovered'], ['managed', 'toolsSourceManaged']]
  for (const [source, key] of sources) {
    assert.equal(toolsSourceKey(source), key)
    assert.equal(toolsControlState({ ...managed, source }, null, false).sourceKey, key)
    assert.ok(MESSAGES.en[key].length > 0 && MESSAGES.zh[key].length > 0)
  }
  assert.equal(toolsSourceKey(null), null)
  assert.equal(toolsSourceKey('nope'), null)

  state = toolsControlState(missing, null, false)
  assert.equal(state.available, false)
  assert.equal(state.sourceKey, null)
  assert.equal(state.statusTextKey, 'toolsUnavailable')
  assert.equal(state.installVisible, true)
  assert.equal(state.installDisabled, false, 'one-click download is offered when the provider can install')
  assert.equal(state.installHelpKey, null)
  assert.equal(state.uploadAllowed, false)

  state = toolsControlState(missing, 'install', false)
  assert.equal(state.statusTextKey, 'toolsInstalling')
  assert.equal(state.installLabelKey, 'toolsInstalling')
  assert.equal(state.busy, true)
  assert.equal(state.installDisabled, true, 'download/verify button is disabled while installing')
  assert.equal(state.pathDisabled, true)
  assert.equal(state.submitDisabled, true)
  assert.equal(state.clearDisabled, true)
  assert.equal(state.retryDisabled, true)
  assert.equal(state.uploadAllowed, false)
  for (const key of ['toolsInstalling', 'toolsInstall', 'toolsUnavailable']) {
    assert.ok(MESSAGES.en[key].length > 0 && MESSAGES.zh[key].length > 0)
  }

  state = toolsControlState(managed, 'select', false)
  assert.equal(state.statusTextKey, 'toolsCheckingPath')
  assert.equal(state.submitLabelKey, 'toolsCheckingPath')
  assert.equal(state.installDisabled, true)
  assert.equal(state.pathDisabled, true)
  assert.equal(state.submitDisabled, true)
  assert.equal(state.uploadAllowed, false)
  assert.ok(MESSAGES.en.toolsCheckingPath.length > 0 && MESSAGES.zh.toolsCheckingPath.length > 0)

  state = toolsControlState({ ...managed, source: 'chosen', chosenPath: managed.ffmpegPath }, 'clear', false)
  assert.equal(state.statusTextKey, 'toolsClearingPath')
  assert.equal(state.clearVisible, true)
  assert.equal(state.clearDisabled, true)
  assert.equal(state.uploadAllowed, false)
  assert.ok(MESSAGES.en.toolsClearingPath.length > 0 && MESSAGES.zh.toolsClearingPath.length > 0)

  assert.equal(toolsControlState({ ...managed, source: 'chosen', chosenPath: managed.ffmpegPath }, null, false).clearVisible, true, 'chosen source offers clearing the manual path')
  assert.equal(toolsControlState({ ...managed, source: 'chosen', chosenPath: null }, null, false).clearVisible, true, 'chosen source offers clearing even if chosenPath is omitted')
  assert.equal(toolsControlState({ ...managed, source: 'env', chosenPath: managed.ffmpegPath }, null, false).clearVisible, true, 'a saved manual path behind an env override can still be cleared')
  assert.equal(toolsControlState({ ...managed, source: 'env', chosenPath: null }, null, false).clearVisible, false)
  assert.equal(toolsControlState({ ...managed, source: 'discovered', chosenPath: null }, null, false).clearVisible, false)
  assert.equal(toolsControlState({ ...missing, chosenPath: managed.ffmpegPath }, null, false).clearVisible, true, 'an unavailable saved path can still be cleared')

  state = toolsControlState({ ...missing, canInstall: false, reason: 'unsupported-platform', installLabel: null }, null, false)
  assert.equal(state.installVisible, false, 'no download button when the platform has no provider')
  assert.equal(state.installDisabled, true)
  assert.equal(state.installHelpKey, 'toolsInstallHelpUnsupported')
  state = toolsControlState({ ...missing, canInstall: false, reason: 'download-unavailable' }, null, false)
  assert.equal(state.installVisible, false)
  assert.equal(state.installHelpKey, 'toolsInstallHelpDownload')

  state = toolsControlState(null, null, true)
  assert.equal(state.statusTextKey, 'toolsLoading')
  assert.equal(state.busy, true)
  assert.equal(state.installDisabled, true)
  assert.equal(state.submitDisabled, true)
  assert.equal(state.uploadAllowed, false)
  assert.ok(MESSAGES.en.toolsLoading.length > 0 && MESSAGES.zh.toolsLoading.length > 0)
  assert.equal(toolsControlState(null, null, false).statusTextKey, 'toolsUnavailable')

  for (const key of [state.statusTextKey, 'toolsAvailable', 'toolsUnavailable', 'toolsInstall', 'toolsUsePath', 'toolsClearPath', 'toolsRetry', 'toolsSourceManaged']) {
    assert.ok(MESSAGES.en[key].trim().length > 0, 'English copy missing: ' + key)
    assert.ok(MESSAGES.zh[key].trim().length > 0, 'Chinese copy missing: ' + key)
  }
})

test('upload gating requires available tools, no tool action in flight, and recovers after install or selection', () => {
  const { canUploadWithTools, toolsControlState, normalizeToolsStatus } = loadInternals()
  const available = {
    available: true,
    ffmpegPath: 'C:\\ffmpeg\\bin\\ffmpeg.exe',
    ffprobePath: 'C:\\ffmpeg\\bin\\ffprobe.exe',
    source: 'chosen',
    chosenPath: 'C:\\ffmpeg\\bin\\ffmpeg.exe',
    canInstall: true,
  }
  const missing = { available: false, ffmpegPath: null, ffprobePath: null, source: null, chosenPath: null, canInstall: true }
  const base = { busy: null, libraryLoading: false, toolsLoading: false, library: { activeId: 'builtin-miku', entries: [] }, tools: available, toolsPending: null }

  assert.equal(canUploadWithTools(base), true, 'available tools enable uploads immediately')
  assert.equal(canUploadWithTools({ ...base, tools: missing }), false, 'missing FFmpeg blocks button, file input, and drop')
  assert.equal(canUploadWithTools({ ...base, tools: null }), false, 'unknown tool status blocks uploads')
  assert.equal(canUploadWithTools({ ...base, tools: normalizeToolsStatus(missing) }), false)
  assert.equal(canUploadWithTools({ ...base, toolsPending: 'install' }), false, 'installing blocks uploads even with a stale available status')
  assert.equal(canUploadWithTools({ ...base, tools: missing, toolsPending: 'install' }), false)
  assert.equal(canUploadWithTools({ ...base, toolsPending: 'select' }), false)
  assert.equal(canUploadWithTools({ ...base, toolsPending: 'clear' }), false)
  assert.equal(canUploadWithTools({ ...base, tools: { ...available, available: false, ffmpegPath: null } }), false)
  assert.equal(canUploadWithTools({ ...base, toolsLoading: true }), false, 'refreshing tool status blocks uploads until tools are known again')
  assert.equal(canUploadWithTools({ ...base, busy: { action: 'upload' } }), false)
  assert.equal(canUploadWithTools({ ...base, busy: { action: 'select' } }), false)
  assert.equal(canUploadWithTools({ ...base, libraryLoading: true }), false)
  assert.equal(canUploadWithTools({ ...base, library: null }), false)
  assert.equal(canUploadWithTools(null), false)

  // Successful one-click install returns source managed and available; pending clears in the same update.
  const installed = { ...base, tools: { ...missing, ...available, source: 'managed', chosenPath: null }, toolsPending: null, toolsLoading: false }
  assert.equal(canUploadWithTools(installed), true, 'upload is enabled without reopening the library after install')
  assert.equal(toolsControlState(missing, 'install', false).uploadAllowed, false)
  assert.equal(toolsControlState(installed.tools, null, false).uploadAllowed, true)
  assert.equal(toolsControlState(installed.tools, null, false).sourceKey, 'toolsSourceManaged')

  // Successful path selection returns source chosen and available; pending clears.
  const chosen = { ...base, tools: { ...available, source: 'chosen', chosenPath: available.ffmpegPath }, toolsPending: null, toolsLoading: false }
  assert.equal(canUploadWithTools(chosen), true, 'upload is enabled without reopening the library after selecting a path')
  assert.equal(toolsControlState(chosen.tools, null, false).uploadAllowed, true)
  assert.equal(toolsControlState(chosen.tools, null, false).sourceKey, 'toolsSourceChosen')

  // A failed install keeps the missing state and re-enables the retry controls once pending clears.
  const failed = toolsControlState(missing, null, false)
  assert.equal(failed.uploadAllowed, false)
  assert.equal(failed.installVisible, true)
  assert.equal(failed.installDisabled, false)
  assert.equal(failed.pathDisabled, false)
  assert.equal(failed.submitDisabled, false)

  // After an upload reports ffmpeg-unavailable, clearing availability returns the library to the missing panel.
  const lost = normalizeToolsStatus({ ...available, available: false, source: null, ffmpegPath: null, ffprobePath: null, canInstall: true })
  assert.equal(lost.available, false)
  assert.equal(lost.canInstall, true)
  assert.equal(canUploadWithTools({ ...base, tools: lost }), false)
  assert.equal(toolsControlState(lost, null, false).statusTextKey, 'toolsUnavailable')
})

// --- Multi-terminal compatibility regressions ---------------------------------

function controlSnapshot(overrides = {}) {
  return {
    terminalReady: false,
    hasVideo: false,
    videoUnavailable: false,
    shouldPause: false,
    libraryOpen: false,
    mode: 'none',
    playing: false,
    pausedByUser: false,
    videoCount: 0,
    playingCount: 0,
    ...overrides,
  }
}

function videoView(overrides = {}) {
  return { hasVideo: true, failed: false, shouldPause: false, managerOpen: false, mode: 'video', playing: false, pausedByUser: false, ...overrides }
}

function imageView(overrides = {}) {
  return { hasVideo: false, failed: false, shouldPause: false, managerOpen: false, mode: 'image', playing: false, pausedByUser: false, ...overrides }
}

function loadingView(overrides = {}) {
  return { hasVideo: false, failed: false, shouldPause: false, managerOpen: false, mode: 'loading', playing: false, pausedByUser: false, ...overrides }
}

const EMPTY_SNAPSHOT = controlSnapshot()

test('the client factory requires only the host-provided React modules', () => {
  loadInternals()
  assert.deepEqual(lastRequestedModules, ['react', 'react-dom'])
})

test('shared playback preference is tri-state, notifies only real changes, and is inherited by later surfaces', () => {
  const {
    getAmbiencePlaybackPreference, writeAmbiencePlaybackPreference, subscribeAmbiencePlaybackPreference,
  } = loadInternals()
  assert.equal(getAmbiencePlaybackPreference(), null, 'null lets the default follow the reduced-motion setting')

  const seen = []
  const off = subscribeAmbiencePlaybackPreference(value => seen.push(value))
  const noop = subscribeAmbiencePlaybackPreference(null)
  assert.equal(typeof noop, 'function')
  noop()

  assert.equal(writeAmbiencePlaybackPreference(null), false, 'writing the current default does not notify')
  assert.equal(seen.length, 0)
  assert.equal(writeAmbiencePlaybackPreference(false), true, 'an explicit pause is a real change')
  assert.deepEqual(seen, [false])
  assert.equal(getAmbiencePlaybackPreference(), false)
  assert.equal(writeAmbiencePlaybackPreference(false), false, 'the same pause again does not notify')
  assert.equal(seen.length, 1)
  assert.equal(writeAmbiencePlaybackPreference(true), true)
  assert.deepEqual(seen, [false, true])
  assert.equal(getAmbiencePlaybackPreference(), true)
  assert.equal(writeAmbiencePlaybackPreference(null), true, 'returning to the default is a real change')
  assert.deepEqual(seen, [false, true, null])
  assert.equal(getAmbiencePlaybackPreference(), null)

  // Invalid values are rejected without changing the shared choice.
  for (const invalid of [undefined, 0, 1, 'true', 'false', '', {}, [], () => true]) {
    assert.equal(writeAmbiencePlaybackPreference(invalid), false, 'rejects non-tri-state value: ' + String(invalid))
  }
  assert.equal(getAmbiencePlaybackPreference(), null)
  assert.equal(seen.length, 3)

  assert.equal(writeAmbiencePlaybackPreference(false), true)
  // A newly mounted surface or split pane reads the shared pause instead of autoplaying.
  const laterSurface = []
  const offLater = subscribeAmbiencePlaybackPreference(value => laterSurface.push(value))
  assert.equal(getAmbiencePlaybackPreference(), false, 'a later surface inherits the explicit pause')
  assert.equal(writeAmbiencePlaybackPreference(true), true)
  assert.deepEqual(laterSurface, [true], 'the new surface hears subsequent shared changes')
  assert.deepEqual(seen.at(-1), true)
  offLater()
  off()
  assert.equal(writeAmbiencePlaybackPreference(null), true)
  assert.deepEqual(laterSurface, [true], 'unsubscribed surfaces are no longer notified')

  // A throwing subscriber does not block the others.
  const robust = loadInternals()
  const heard = []
  robust.subscribeAmbiencePlaybackPreference(() => { throw new Error('broken playback subscriber') })
  robust.subscribeAmbiencePlaybackPreference(value => heard.push(value))
  assert.equal(robust.writeAmbiencePlaybackPreference(false), true)
  assert.deepEqual(heard, [false])
})

function elementNode(style = {}, parentElement = null) {
  return { nodeType: 1, parentElement, __style: style }
}

function terminalTarget(extra = {}) {
  return {
    isConnected: true,
    querySelector(selector) { return selector === '.xterm' ? { className: 'xterm' } : null },
    getClientRects() { return [{}] },
    ...extra,
  }
}

function styledTarget(style, parentElement = null, extra = {}) {
  return terminalTarget({ ...elementNode(style, parentElement), ...extra })
}

function makeStyleWindow() {
  const calls = []
  return {
    calls,
    getComputedStyle(node) {
      calls.push(node)
      if (node.__styleError) throw new Error('computed style unavailable')
      return node.__style || {}
    },
  }
}

test('isVisibleTerminalTarget hides placeholders, disconnected, unlaid-out, and visibility-hidden terminals', () => {
  const styleWindow = makeStyleWindow()
  const { isVisibleTerminalTarget } = loadInternals(styleWindow)

  assert.equal(isVisibleTerminalTarget(null), false)
  assert.equal(isVisibleTerminalTarget(undefined), false)
  assert.equal(isVisibleTerminalTarget('section'), false)

  // A connected, laid-out, supposedly visible placeholder without an xterm is still excluded.
  const placeholderQueries = []
  const placeholder = terminalTarget({
    querySelector(selector) { placeholderQueries.push(selector); return null },
    checkVisibility() { return true },
  })
  assert.equal(isVisibleTerminalTarget(placeholder), false, 'restored tabs without an xterm are not terminal targets')
  assert.deepEqual(placeholderQueries, ['.xterm'])

  // A querySelector that throws is ignored like the other optional DOM probes.
  const throwingQuery = styledTarget({ visibility: 'visible' }, null, { querySelector() { throw new Error('detached placeholder') } })
  assert.equal(isVisibleTerminalTarget(throwingQuery), true, 'a failing querySelector falls through to layout and visibility')

  // Targets without querySelector (lightweight shims) skip only the xterm probe.
  const withoutQuery = { isConnected: true, getClientRects() { return [{}] }, checkVisibility() { return true } }
  assert.equal(isVisibleTerminalTarget(withoutQuery), true)
  assert.equal(isVisibleTerminalTarget(terminalTarget()), true, 'a laid-out, visible terminal is a target')

  assert.equal(isVisibleTerminalTarget(terminalTarget({ isConnected: false, checkVisibility() { return true } })), false, 'disconnected terminals are never targets')
  assert.equal(isVisibleTerminalTarget(terminalTarget({ getClientRects() { return [] }, checkVisibility() { return true } })), false, 'zero layout rects hide a docked pane even when checkVisibility alone is true')

  const queried = []
  const hiddenByCheck = terminalTarget({ ...elementNode({ visibility: 'visible' }), checkVisibility(options) { queried.push(options); return false } })
  assert.equal(isVisibleTerminalTarget(hiddenByCheck), false, 'checkVisibility=false (visibility:hidden) hides a laid-out terminal')
  assert.deepEqual(queried, [{ checkVisibilityCSS: true, visibilityProperty: true, contentVisibilityAuto: true }])
  assert.equal(isVisibleTerminalTarget(terminalTarget({ checkVisibility() { return true } })), true)

  // checkVisibility exceptions fall back to computed style on the target and its ancestors.
  const checkThrowsVisible = styledTarget({ visibility: 'visible' }, null, { checkVisibility() { throw new Error('unsupported options') } })
  assert.equal(isVisibleTerminalTarget(checkThrowsVisible), true, 'an unsupported checkVisibility falls back to computed style')
  const checkThrowsHidden = styledTarget({ visibility: 'hidden' }, null, { checkVisibility() { throw new Error('unsupported options') } })
  assert.equal(isVisibleTerminalTarget(checkThrowsHidden), false)

  // Without checkVisibility the computed-style fallback walks the target and every element ancestor.
  for (const [style, label] of [
    [{ visibility: 'hidden' }, 'visibility:hidden on the target'],
    [{ visibility: 'collapse' }, 'visibility:collapse on the target'],
    [{ display: 'none' }, 'display:none on the target'],
    [{ contentVisibility: 'hidden' }, 'content-visibility:hidden on the target'],
  ]) {
    assert.equal(isVisibleTerminalTarget(styledTarget(style)), false, label + ' must hide the terminal')
  }
  assert.equal(isVisibleTerminalTarget(styledTarget({ visibility: 'visible', display: 'block' })), true, 'visible computed style is accepted')

  assert.equal(isVisibleTerminalTarget(styledTarget({ visibility: 'visible' }, elementNode({ visibility: 'hidden' }))), false, 'a visibility:hidden docked ancestor hides the terminal without checkVisibility')
  const outerHidden = elementNode({ display: 'none' })
  const middle = elementNode({ visibility: 'visible' }, outerHidden)
  assert.equal(isVisibleTerminalTarget(styledTarget({ visibility: 'visible' }, middle)), false, 'display:none is inherited from any ancestor')
  assert.equal(isVisibleTerminalTarget(styledTarget({ visibility: 'visible' }, elementNode({ visibility: 'visible' }, elementNode({ contentVisibility: 'hidden' })))), false, 'content-visibility:hidden on an ancestor hides the terminal')
  assert.equal(isVisibleTerminalTarget(styledTarget({ visibility: 'visible' }, elementNode({ display: 'block', visibility: 'visible' }))), true, 'visible targets inside visible ancestors remain visible')

  const throwingStyleVisible = styledTarget({ visibility: 'visible' }, null, { __styleError: true })
  assert.equal(isVisibleTerminalTarget(throwingStyleVisible), true, 'a computed-style exception is ignored, not treated as hidden')
  const brokenStyleHiddenAncestor = styledTarget({ visibility: 'visible' }, elementNode({ display: 'none' }), { __styleError: true })
  assert.equal(isVisibleTerminalTarget(brokenStyleHiddenAncestor), false, 'a style exception on the target still checks its ancestors')
  const rectsThrowVisible = styledTarget({ visibility: 'visible' }, null, { getClientRects() { throw new Error('detached layout') } })
  assert.equal(isVisibleTerminalTarget(rectsThrowVisible), true, 'a getClientRects exception falls through to visibility checks')

  // Without getComputedStyle (older engine or DOM shim) the explicit probes still hide.
  const plain = loadInternals()
  assert.equal(plain.isVisibleTerminalTarget(terminalTarget({ checkVisibility() { return false } })), false)
  assert.equal(plain.isVisibleTerminalTarget(terminalTarget({ getClientRects() { return [] } })), false)
  assert.equal(plain.isVisibleTerminalTarget(terminalTarget({ isConnected: false })), false)
  assert.equal(plain.isVisibleTerminalTarget(terminalTarget({ querySelector() { return null }, checkVisibility() { return true } })), false)
  assert.equal(plain.isVisibleTerminalTarget(styledTarget({ visibility: 'visible' })), true)
})

test('scanTargets keeps only visible real terminal nodes in document order and tolerates a missing document', () => {
  const { scanTargets, isVisibleTerminalTarget } = loadInternals(makeStyleWindow())
  const previousDocument = globalThis.document
  const first = styledTarget({ visibility: 'visible' }, null, { id: 'first' })
  const second = styledTarget({ visibility: 'visible' }, null, { id: 'second' })
  const placeholder = terminalTarget({ id: 'placeholder', querySelector() { return null }, checkVisibility() { return true } })
  const disconnected = terminalTarget({ id: 'disconnected', isConnected: false, checkVisibility() { return true } })
  const collapsed = terminalTarget({ id: 'collapsed', getClientRects() { return [] }, checkVisibility() { return true } })
  const hiddenByStyle = styledTarget({ visibility: 'hidden' }, elementNode({ visibility: 'visible' }), { id: 'hidden-by-style' })
  const hiddenByCheck = terminalTarget({ id: 'hidden-by-check', ...elementNode({ visibility: 'visible' }), checkVisibility() { return false } })
  const candidates = [collapsed, hiddenByStyle, first, placeholder, disconnected, hiddenByCheck, second]
  const selectors = []
  globalThis.document = { querySelectorAll(selector) { selectors.push(selector); return candidates } }
  try {
    const found = scanTargets()
    assert.deepEqual(selectors, ['[data-sidebar-terminal]'], 'scans the same host marker the CSS and portal rely on')
    assert.deepEqual(found, [first, second], 'only visible real terminals survive, in document order')
    assert.equal(found[0], first)
    assert.equal(found[1], second)
    assert.ok(found.every(target => isVisibleTerminalTarget(target)))
  } finally {
    if (previousDocument === undefined) delete globalThis.document
    else globalThis.document = previousDocument
  }
  assert.deepEqual(loadInternals().scanTargets(), [], 'a missing document yields no targets instead of throwing')
})

test('chooseAmbienceTarget prefers the focused terminal, then the active dockkit pane, then the first target', () => {
  const { chooseAmbienceTarget } = loadInternals()
  assert.equal(chooseAmbienceTarget(null), null)
  assert.equal(chooseAmbienceTarget(undefined), null)
  assert.equal(chooseAmbienceTarget([]), null)

  const activeElement = { id: 'focused-textarea' }
  const focusHost = { id: 'focus-host', contains(node) { return node === activeElement }, closest() { return null } }
  const dockMarker = kind => ({ id: kind, contains() { return false }, closest(selector) { return selector.includes(kind) ? {} : null } })
  const dockHost = dockMarker('data-dockkit-pane-active')
  const floatHost = dockMarker('data-dockkit-float-active')
  const plain = { id: 'plain', contains() { return false }, closest() { return null } }

  assert.equal(chooseAmbienceTarget([dockHost, focusHost], activeElement), focusHost, 'DOM focus inside a target wins over dockkit markers')
  const closestCalls = []
  const observedDock = { id: 'observed-dock', contains() { return false }, closest(selector) { closestCalls.push(selector); return {} } }
  assert.equal(chooseAmbienceTarget([plain, observedDock], null), observedDock, 'the docked active pane wins even when it is not first')
  assert.deepEqual(closestCalls, ['[data-dockkit-pane-active], [data-dockkit-float-active]'])

  const floatCalls = []
  const observedFloat = { id: 'observed-float', contains() { return false }, closest(selector) { floatCalls.push(selector); return selector.includes('data-dockkit-float-active') ? {} : null } }
  assert.equal(chooseAmbienceTarget([plain, observedFloat], null), observedFloat, 'a raised floating pane is also dockkit-active')
  assert.deepEqual(floatCalls, ['[data-dockkit-pane-active], [data-dockkit-float-active]'])

  assert.equal(chooseAmbienceTarget([plain, floatHost], undefined), floatHost, 'an undefined activeElement behaves like no focus')
  assert.equal(chooseAmbienceTarget([plain, floatHost], { id: 'outside' }), floatHost, 'focus outside every target falls through to dockkit markers')
  assert.equal(chooseAmbienceTarget([plain, focusHost], { id: 'outside' }), plain, 'with no focus and no marker the first target is the fallback')
  const single = { id: 'single', contains() { return false }, closest() { return null } }
  assert.equal(chooseAmbienceTarget([single], activeElement), single, 'a lone target is always chosen regardless of focus')
  const noClosest = { id: 'no-closest', contains(node) { return node === activeElement } }
  assert.equal(chooseAmbienceTarget([plain, noClosest], activeElement), noClosest, 'targets without closest() still participate in focus matching')
  assert.equal(chooseAmbienceTarget(new Set([plain, floatHost]), null), floatHost, 'iterable target collections are accepted')
})

test('ambience payload bus relays only to other surfaces, ignores empty payloads, and unsubscribes cleanly', () => {
  const { subscribeAmbiencePayloads, publishAmbiencePayload } = loadInternals()
  const one = []
  const two = []
  const oneAgain = []
  const offOne = subscribeAmbiencePayloads('surface-1', payload => one.push(payload))
  const offTwo = subscribeAmbiencePayloads('surface-2', payload => two.push(payload))
  const offOneAgain = subscribeAmbiencePayloads('surface-1', payload => oneAgain.push(payload))

  const manifestPayload = { manifest: { mode: 'video', video: 'v2', poster: 'p2' } }
  assert.equal(publishAmbiencePayload('surface-1', manifestPayload), true)
  assert.equal(one.length, 0, 'the publishing surface never receives its own payload')
  assert.equal(oneAgain.length, 0, 'every listener owned by the publishing surface is skipped')
  assert.equal(two.length, 1)
  assert.equal(two[0], manifestPayload, 'listeners receive the original payload object')

  const libraryPayload = { library: { activeId: 'custom-1', entries: [{ id: 'custom-1' }] } }
  assert.equal(publishAmbiencePayload('surface-2', libraryPayload), true)
  assert.deepEqual(one, [libraryPayload])
  assert.deepEqual(oneAgain, [libraryPayload])
  assert.deepEqual(two, [manifestPayload])
  const relayed = { manifest: { mode: 'image', poster: 'p3' }, library: { activeId: 'custom-2', entries: [] } }
  assert.equal(publishAmbiencePayload('surface-3', relayed), true)
  assert.deepEqual(one.at(-1), relayed)
  assert.deepEqual(oneAgain.at(-1), relayed)
  assert.deepEqual(two.at(-1), relayed)

  for (const empty of [null, undefined, 'text', 42, true, [], {}, { unrelated: true }, { limits: { max: 1 } }]) {
    assert.equal(publishAmbiencePayload('surface-1', empty), false, 'payloads without a library or manifest key are ignored: ' + String(JSON.stringify(empty)))
    assert.equal(publishAmbiencePayload('surface-3', empty), false)
  }
  assert.equal(one.length, 2, 'empty payloads never reach subscribers')
  assert.equal(oneAgain.length, 2)
  assert.equal(two.length, 2)

  offOne()
  offOne()
  const afterUnsubscribe = { manifest: { mode: 'image', poster: 'p4' } }
  assert.equal(publishAmbiencePayload('surface-2', afterUnsubscribe), true, 'remaining subscribers still receive the relay')
  assert.equal(one.length, 2, 'an unsubscribed listener is not called and the unsubscribe is idempotent')
  assert.deepEqual(oneAgain.at(-1), afterUnsubscribe)
  assert.deepEqual(two.at(-1), relayed, 'the publishing surface still does not receive its own relay')
  offTwo()
  offOneAgain()
  assert.equal(publishAmbiencePayload('surface-3', afterUnsubscribe), false, 'publishing with no other subscriber reports no delivery')

  const noop = subscribeAmbiencePayloads('surface-1', null)
  assert.equal(typeof noop, 'function')
  noop()
  assert.equal(publishAmbiencePayload('surface-9', afterUnsubscribe), false, 'a non-function listener is not registered')

  const solo = loadInternals()
  const soloSeen = []
  solo.subscribeAmbiencePayloads('only', payload => soloSeen.push(payload))
  assert.equal(solo.publishAmbiencePayload('only', afterUnsubscribe), false, 'own payload is not considered delivered to the owner')
  assert.equal(soloSeen.length, 0)

  const robust = loadInternals()
  const heard = []
  robust.subscribeAmbiencePayloads('bad', () => { throw new Error('broken surface') })
  let selfCount = 0
  let offSelf = () => {}
  offSelf = robust.subscribeAmbiencePayloads('self', () => { selfCount += 1; offSelf() })
  robust.subscribeAmbiencePayloads('good', payload => heard.push(payload))
  assert.equal(robust.publishAmbiencePayload('origin', libraryPayload), true)
  assert.equal(heard.length, 1)
  assert.equal(selfCount, 1)
  assert.equal(robust.publishAmbiencePayload('origin', libraryPayload), true)
  assert.equal(heard.length, 2)
  assert.equal(selfCount, 1, 'a listener removed during dispatch stays removed')
  let added = 0
  robust.subscribeAmbiencePayloads('adder', () => { robust.subscribeAmbiencePayloads('late', () => { added += 1 }) })
  assert.equal(robust.publishAmbiencePayload('origin', manifestPayload), true)
  assert.equal(added, 0, 'a listener subscribed during dispatch waits for the next publish')
  assert.equal(heard.length, 3)
  assert.equal(robust.publishAmbiencePayload('origin', manifestPayload), true)
  assert.equal(added, 1)
  assert.equal(heard.length, 4)

  const failing = loadInternals()
  failing.subscribeAmbiencePayloads('x', () => { throw new Error('only listener fails') })
  assert.equal(failing.publishAmbiencePayload('origin', manifestPayload), false, 'a throwing listener does not count as delivered')
})

test('multiple terminal surfaces aggregate playback, pause, and library state', () => {
  const mod = loadInternals()
  const seen = []
  const off = mod.subscribeAmbienceControls(snapshot => seen.push(snapshot))
  const { publishAmbienceSurface, removeAmbienceSurface, getAmbienceControlSnapshot } = mod

  assert.deepEqual(getAmbienceControlSnapshot(), EMPTY_SNAPSHOT)
  assert.equal(publishAmbienceSurface('t1', videoView({ shouldPause: true })), true)
  assert.equal(seen.length, 1)
  assert.equal(publishAmbienceSurface('t2', videoView({ shouldPause: false })), true)
  assert.equal(seen.length, 2)
  assert.deepEqual(getAmbienceControlSnapshot(), controlSnapshot({ terminalReady: true, hasVideo: true, shouldPause: true, mode: 'video', videoCount: 2 }))
  assert.equal(seen.at(-1), getAmbienceControlSnapshot(), 'subscribers receive the same frozen snapshot that getAmbienceControlSnapshot caches')
  assert.ok(Object.isFrozen(getAmbienceControlSnapshot()))
  const cached = getAmbienceControlSnapshot()
  assert.equal(getAmbienceControlSnapshot(), cached)

  // Identical state is ignored; changing any published field wakes subscribers.
  assert.equal(publishAmbienceSurface('t2', videoView({ shouldPause: false })), false)
  assert.equal(seen.length, 2)
  assert.equal(getAmbienceControlSnapshot(), cached)
  assert.equal(publishAmbienceSurface('', videoView()), false, 'a surface without an id is ignored')
  assert.equal(publishAmbienceSurface(null, videoView()), false)
  assert.equal(seen.length, 2)

  // Mixed pause: one pane requesting a pause pauses every pane until all release it.
  assert.equal(publishAmbienceSurface('t2', videoView({ shouldPause: true })), true)
  assert.equal(getAmbienceControlSnapshot().shouldPause, true)
  assert.equal(publishAmbienceSurface('t1', videoView({ shouldPause: false })), true)
  assert.equal(getAmbienceControlSnapshot().shouldPause, true, 't2 still holds the pause')
  assert.equal(publishAmbienceSurface('t2', videoView({ shouldPause: false })), true)
  assert.equal(getAmbienceControlSnapshot().shouldPause, false, 'pause clears only after every surface releases it')

  // Any surface opening the backdrop library is visible to every other surface.
  assert.equal(publishAmbienceSurface('t1', videoView({ managerOpen: true })), true)
  assert.equal(getAmbienceControlSnapshot().libraryOpen, true)
  assert.equal(publishAmbienceSurface('t2', videoView({ managerOpen: false })), false, 't2 restating its closed library does not change the aggregate')
  assert.equal(getAmbienceControlSnapshot().libraryOpen, true, 't1 keeps the library open')
  assert.equal(publishAmbienceSurface('t2', videoView({ managerOpen: true })), true)
  assert.equal(publishAmbienceSurface('t1', videoView({ managerOpen: false })), true)
  assert.equal(getAmbienceControlSnapshot().libraryOpen, true, 't2 now keeps the library open')
  assert.equal(publishAmbienceSurface('t2', videoView({ managerOpen: false })), true)
  assert.equal(getAmbienceControlSnapshot().libraryOpen, false)

  assert.equal(removeAmbienceSurface('missing'), false)
  assert.equal(removeAmbienceSurface('t1'), true)
  assert.equal(getAmbienceControlSnapshot().terminalReady, true)
  assert.equal(getAmbienceControlSnapshot().videoCount, 1)
  assert.equal(removeAmbienceSurface('t2'), true)
  assert.deepEqual(getAmbienceControlSnapshot(), EMPTY_SNAPSHOT)
  assert.equal(removeAmbienceSurface('t2'), false)
  const countAfterRemove = seen.length
  off()
  publishAmbienceSurface('after', imageView())
  assert.equal(seen.length, countAfterRemove, 'unsubscribed Settings listeners are not notified')
  assert.equal(getAmbienceControlSnapshot().mode, 'image')

  const coercing = loadInternals()
  assert.equal(coercing.publishAmbienceSurface('weird', { hasVideo: 'yes', failed: 1, shouldPause: null, managerOpen: 'true', mode: 7, playing: 'true', pausedByUser: 1 }), true)
  assert.deepEqual(coercing.getAmbienceControlSnapshot(), controlSnapshot({ terminalReady: true }), 'non-boolean playback flags degrade to false')
})

test('multiple video surfaces aggregate failure: unavailable only when every video fails', () => {
  const { publishAmbienceSurface, removeAmbienceSurface, getAmbienceControlSnapshot, playbackControlState, backdropControlState } = loadInternals()
  publishAmbienceSurface('t1', videoView({ failed: true }))
  publishAmbienceSurface('t2', videoView({ failed: true }))
  let snapshot = getAmbienceControlSnapshot()
  assert.deepEqual(snapshot, controlSnapshot({ terminalReady: true, hasVideo: true, videoUnavailable: true, mode: 'video', videoCount: 2 }))
  assert.equal(playbackControlState(snapshot, true).available, false)
  assert.equal(playbackControlState(snapshot, true).descKey, 'settingsPlaybackDescUnavailable')
  assert.equal(backdropControlState(snapshot, true).available, true, 'a failed video still leaves the backdrop library reachable')

  // One healthy video keeps playback available even when another pane failed.
  assert.equal(publishAmbienceSurface('t1', videoView({ failed: false })), true)
  snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.videoUnavailable, false)
  assert.equal(snapshot.hasVideo, true)
  assert.equal(snapshot.videoCount, 2)
  assert.equal(snapshot.playingCount, 0)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' })

  // Removing the healthy pane makes the remaining failed video unavailable again.
  assert.equal(removeAmbienceSurface('t1'), true)
  snapshot = getAmbienceControlSnapshot()
  assert.deepEqual(snapshot, controlSnapshot({ terminalReady: true, hasVideo: true, videoUnavailable: true, mode: 'video', videoCount: 1 }))
  assert.equal(playbackControlState(snapshot, true).available, false)
  assert.equal(playbackControlState(snapshot, true).descKey, 'settingsPlaybackDescUnavailable')
  assert.equal(backdropControlState(snapshot, true).available, true)

  // A retry by the remaining surface clears the aggregate failure. Its real playing
  // state is still false, so shouldPause=true must not be reported as "playing".
  assert.equal(publishAmbienceSurface('t2', videoView({ failed: false, shouldPause: true })), true)
  snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.videoUnavailable, false)
  assert.equal(snapshot.playing, false)
  assert.equal(snapshot.shouldPause, true)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' })

  // Removing the last surface returns to the defaults.
  assert.equal(removeAmbienceSurface('t2'), true)
  assert.deepEqual(getAmbienceControlSnapshot(), EMPTY_SNAPSHOT)
  assert.equal(playbackControlState(getAmbienceControlSnapshot(), true).descKey, 'settingsPlaybackDescNoTerminal')
})

test('mixed video, image and loading terminals report video-first mode, then image, then loading', () => {
  const mod = loadInternals()
  const { publishAmbienceSurface, removeAmbienceSurface, getAmbienceControlSnapshot, playbackControlState, backdropControlState } = mod
  publishAmbienceSurface('img', imageView())
  publishAmbienceSurface('vid', videoView({ shouldPause: true }))
  let snapshot = getAmbienceControlSnapshot()
  assert.deepEqual(snapshot, controlSnapshot({ terminalReady: true, hasVideo: true, shouldPause: true, mode: 'video', videoCount: 1 }))
  assert.equal(removeAmbienceSurface('vid'), true)
  snapshot = getAmbienceControlSnapshot()
  assert.deepEqual(snapshot, controlSnapshot({ terminalReady: true, mode: 'image' }))
  assert.deepEqual(playbackControlState(snapshot, true), { available: false, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescImage' })
  assert.deepEqual(backdropControlState(snapshot, true), { available: true, descKey: 'settingsBackdropDesc' })

  publishAmbienceSurface('load', loadingView())
  assert.equal(getAmbienceControlSnapshot().mode, 'image', 'a ready image outranks another pane still loading')
  assert.equal(removeAmbienceSurface('img'), true)
  snapshot = getAmbienceControlSnapshot()
  assert.deepEqual(snapshot, controlSnapshot({ terminalReady: true, mode: 'loading' }))
  assert.deepEqual(playbackControlState(snapshot, true), { available: false, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescLoading' })
  assert.deepEqual(backdropControlState(snapshot, true), { available: true, descKey: 'settingsBackdropDesc' })

  assert.equal(removeAmbienceSurface('load'), true)
  assert.deepEqual(getAmbienceControlSnapshot(), EMPTY_SNAPSHOT)
  assert.deepEqual(playbackControlState(getAmbienceControlSnapshot(), true), { available: false, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescNoTerminal' })
  assert.deepEqual(backdropControlState(getAmbienceControlSnapshot(), true), { available: false, descKey: 'settingsBackdropDescNoTerminal' })

  const priority = loadInternals()
  priority.publishAmbienceSurface('load', loadingView())
  priority.publishAmbienceSurface('img', imageView())
  assert.equal(priority.getAmbienceControlSnapshot().mode, 'image')
  priority.removeAmbienceSurface('img')
  assert.equal(priority.getAmbienceControlSnapshot().mode, 'loading')
  assert.equal(priority.getAmbienceControlSnapshot().hasVideo, false)
  priority.removeAmbienceSurface('load')
  assert.deepEqual(priority.getAmbienceControlSnapshot(), EMPTY_SNAPSHOT)
})

test('a failed video beside a healthy image keeps the current video-first aggregate and reports unavailability', () => {
  // NOTE: this locks the current computeAmbienceControlSnapshot() behaviour. If the product
  // decides a failed video should fall back to the still image, change the implementation and
  // this test together.
  const { publishAmbienceSurface, removeAmbienceSurface, getAmbienceControlSnapshot, playbackControlState, backdropControlState } = loadInternals()
  publishAmbienceSurface('vid', videoView({ failed: true }))
  publishAmbienceSurface('img', imageView())
  const snapshot = getAmbienceControlSnapshot()
  assert.deepEqual(snapshot, controlSnapshot({ terminalReady: true, hasVideo: true, videoUnavailable: true, mode: 'video', videoCount: 1 }))
  assert.equal(playbackControlState(snapshot, true).available, false)
  assert.equal(playbackControlState(snapshot, true).descKey, 'settingsPlaybackDescUnavailable')
  assert.deepEqual(backdropControlState(snapshot, true), { available: true, descKey: 'settingsBackdropDesc' })

  assert.equal(removeAmbienceSurface('img'), true)
  assert.equal(getAmbienceControlSnapshot().videoUnavailable, true, 'the failed video remains unavailable on its own')
  assert.equal(getAmbienceControlSnapshot().terminalReady, true)
  assert.equal(removeAmbienceSurface('vid'), true)
  assert.deepEqual(getAmbienceControlSnapshot(), EMPTY_SNAPSHOT)
})

test('real playing state drives Settings: partial playback, pause precedence, and shouldPause no longer implies playing', () => {
  const mod = loadInternals()
  const { publishAmbienceSurface, getAmbienceControlSnapshot, playbackControlState } = mod

  // Mixed real playback: one of two video panes is playing.
  assert.equal(publishAmbienceSurface('t1', videoView({ playing: true, shouldPause: false })), true)
  assert.equal(publishAmbienceSurface('t2', videoView({ playing: false, shouldPause: false })), true)
  let snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.playing, true)
  assert.equal(snapshot.playingCount, 1)
  assert.equal(snapshot.videoCount, 2)
  assert.equal(snapshot.shouldPause, false)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescPartial' })

  // Both panes report actual playback.
  assert.equal(publishAmbienceSurface('t2', videoView({ playing: true })), true)
  snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.playingCount, 2)
  assert.equal(snapshot.playing, true)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescPlaying' })

  // One pane drops out of playback again.
  assert.equal(publishAmbienceSurface('t1', videoView({ playing: false })), true)
  snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.playingCount, 1)
  assert.equal(snapshot.playing, true)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescPartial' })

  // No pane is playing.
  assert.equal(publishAmbienceSurface('t2', videoView({ playing: false })), true)
  snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.playing, false)
  assert.equal(snapshot.playingCount, 0)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' })

  // The user pauses; every existing pane reports pausedByUser, and a newly mounted
  // surface inherits the shared pause instead of starting playback again.
  assert.equal(publishAmbienceSurface('t1', videoView({ pausedByUser: true, playing: false })), true)
  assert.equal(publishAmbienceSurface('t2', videoView({ pausedByUser: true, playing: false })), true)
  assert.equal(publishAmbienceSurface('t3', videoView({ pausedByUser: true, playing: false })), true)
  snapshot = getAmbienceControlSnapshot()
  assert.equal(snapshot.pausedByUser, true)
  assert.equal(snapshot.playing, false)
  assert.equal(snapshot.videoCount, 3)
  assert.equal(snapshot.playingCount, 0)
  assert.deepEqual(playbackControlState(snapshot, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' })

  // An explicit pause outranks stale real playing state while panes settle.
  assert.deepEqual(
    playbackControlState(controlSnapshot({ terminalReady: true, hasVideo: true, mode: 'video', playing: true, pausedByUser: true, videoCount: 2, playingCount: 2 }), true),
    { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' },
    'pausedByUser outranks playing',
  )
  // Unavailable outranks both playback flags.
  assert.deepEqual(
    playbackControlState(controlSnapshot({ terminalReady: true, hasVideo: true, mode: 'video', videoUnavailable: true, playing: true, pausedByUser: true, videoCount: 1, playingCount: 1 }), true),
    { available: false, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescUnavailable' },
    'unavailable outranks playing and pausedByUser',
  )

  // shouldPause is only a request to autoplay. Until the video reports real
  // playback, Settings must show paused and offer Play, not claim it is playing.
  const actual = loadInternals()
  actual.publishAmbienceSurface('one', videoView({ shouldPause: true, playing: false }))
  const awaitingPlayback = actual.getAmbienceControlSnapshot()
  assert.equal(awaitingPlayback.shouldPause, true)
  assert.equal(awaitingPlayback.playing, false)
  assert.deepEqual(playbackControlState(awaitingPlayback, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' }, 'shouldPause=true with real playing=false is not reported as playing')
  assert.equal(actual.publishAmbienceSurface('one', videoView({ shouldPause: false, playing: true })), true)
  const flowing = actual.getAmbienceControlSnapshot()
  assert.equal(flowing.shouldPause, false)
  assert.equal(flowing.playing, true)
  assert.deepEqual(playbackControlState(flowing, true), { available: true, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescPlaying' }, 'real playback is shown even when shouldPause is false')
})

test('pre-1.5 snapshots without real playing state keep the shouldPause contract', () => {
  const { playbackControlState } = loadInternals()
  const legacyPlaying = { terminalReady: true, hasVideo: true, videoUnavailable: false, shouldPause: true, libraryOpen: false, mode: 'video' }
  const legacyPaused = { ...legacyPlaying, shouldPause: false }
  assert.equal('playing' in legacyPlaying, false)
  assert.deepEqual(playbackControlState(legacyPlaying, true), { available: true, labelKey: 'pauseAmbience', descKey: 'settingsPlaybackDescPlaying' })
  assert.deepEqual(playbackControlState(legacyPaused, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' })
  assert.deepEqual(playbackControlState({ ...legacyPlaying, pausedByUser: true }, true), { available: true, labelKey: 'playAmbience', descKey: 'settingsPlaybackDescPaused' }, 'an explicit pause still wins on legacy fixtures')
})

test('surface updates are idempotent, removals are idempotent, and throwing listeners do not block others', () => {
  const mod = loadInternals()
  const calls = []
  const off1 = mod.subscribeAmbienceControls(snapshot => calls.push(snapshot))
  const off2 = mod.subscribeAmbienceControls(snapshot => calls.push(snapshot))
  const noop = mod.subscribeAmbienceControls(null)
  assert.equal(typeof noop, 'function')
  noop()
  assert.equal(mod.publishAmbienceSurface('t', videoView()), true)
  assert.equal(calls.length, 2, 'every subscriber hears the first publish')
  const afterPublish = calls[0]
  assert.equal(calls[1], afterPublish)
  assert.equal(mod.publishAmbienceSurface('t', videoView()), false, 'republishing identical state does not notify')
  assert.equal(calls.length, 2)
  assert.equal(mod.publishAmbienceSurface('t', videoView({ playing: true })), true, 'real playing state is part of the dedupe key')
  assert.equal(calls.length, 4)
  assert.equal(calls.at(-1).playing, true)
  assert.equal(calls.at(-1).playingCount, 1)
  assert.equal(mod.publishAmbienceSurface('t', videoView({ playing: true, pausedByUser: true })), true, 'pausedByUser is part of the dedupe key')
  assert.equal(calls.length, 6)
  assert.equal(calls.at(-1).pausedByUser, true)
  assert.equal(mod.publishAmbienceSurface('t', videoView({ playing: true, pausedByUser: true })), false)
  assert.equal(calls.length, 6)
  assert.equal(mod.removeAmbienceSurface('unknown'), false)
  assert.equal(calls.length, 6)
  assert.equal(mod.removeAmbienceSurface('t'), true)
  assert.equal(calls.length, 8)
  assert.deepEqual(calls.at(-1), EMPTY_SNAPSHOT)
  assert.equal(mod.removeAmbienceSurface('t'), false, 'removing twice does not notify again')
  assert.equal(calls.length, 8)
  off1()
  assert.equal(mod.publishAmbienceSurface('u', videoView({ shouldPause: true })), true)
  assert.equal(calls.length, 9, 'only the still-subscribed listener is notified')
  assert.equal(calls.at(-1).shouldPause, true)
  off2()
  assert.equal(mod.publishAmbienceSurface('u', videoView({ shouldPause: false })), true)
  assert.equal(calls.length, 9, 'no listener remains after both unsubscribe')

  // Mode changes on the same id keep updating in place.
  const changing = loadInternals()
  const modes = []
  changing.subscribeAmbienceControls(snapshot => modes.push(snapshot.mode))
  assert.equal(changing.publishAmbienceSurface('x', imageView()), true)
  assert.equal(changing.publishAmbienceSurface('x', loadingView()), true)
  assert.deepEqual(modes, ['image', 'loading'])

  const robust = loadInternals()
  const heard = []
  robust.subscribeAmbienceControls(() => { throw new Error('broken listener') })
  robust.subscribeAmbienceControls(snapshot => heard.push(snapshot))
  assert.equal(robust.publishAmbienceSurface('x', imageView()), true)
  assert.equal(heard.length, 1, 'a throwing listener is isolated from the remaining subscribers')
  assert.equal(heard[0].mode, 'image')
})

test('docked sidebar visibility changes trigger a coalesced rescan and clean up every observer', () => {
  const flat = source.replace(/\s+/g, ' ')
  const includes = snippet => { assert.ok(flat.includes(snippet), 'client.js is missing contract fragment: ' + snippet) }
  includes("const observer = new MutationObserver(schedule)")
  includes("observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-hidden', 'inert', 'data-sidebar-right-open'], })")
  includes("const onPanelTransitionEnd = event => { const target = event?.target if (target && typeof target.closest === 'function' && target.closest('[data-sidebar-right-panel]') !== null) schedule() }")
  includes("window.addEventListener('resize', schedule, { passive: true })")
  includes("window.addEventListener('transitionend', onPanelTransitionEnd, true)")
  includes("window.addEventListener('transitioncancel', onPanelTransitionEnd, true)")
  includes("const schedule = () => { if (frame === 0) frame = window.requestAnimationFrame(scan) }")
  includes("setTargets(previous => sameTargets(previous, next) ? previous : next)")
  includes("observer.disconnect()")
  includes("window.removeEventListener('resize', schedule)")
  includes("window.removeEventListener('transitionend', onPanelTransitionEnd, true)")
  includes("window.removeEventListener('transitioncancel', onPanelTransitionEnd, true)")
  includes("if (frame !== 0) window.cancelAnimationFrame(frame)")
})

test('only the focused visible surface opens a commanded library and every pane pauses playback while one is open', () => {
  const flat = source.replace(/\s+/g, ' ')
  const includes = snippet => { assert.ok(flat.includes(snippet), 'client.js is missing contract fragment: ' + snippet) }

  const openStart = flat.indexOf('const openLibraryFromCommand = useCallback(() => {')
  const openEnd = flat.indexOf('const restoreFocusAfterLibrary = useCallback', openStart)
  assert.ok(openStart > -1 && openEnd > openStart, 'the commanded library opener is present')
  const openLibrary = flat.slice(openStart, openEnd)
  assert.ok(openLibrary.includes('if (!beautified || managerOpen) return'))
  assert.ok(openLibrary.includes('const visibleTargets = scanTargets()'))
  assert.ok(openLibrary.includes('if (!visibleTargets.includes(target)) return'), 'hidden, placeholder, or unmounted targets never open the modal')
  assert.ok(openLibrary.includes('if (visibleTargets.length > 1 && target !== chooseAmbienceTarget(visibleTargets, document.activeElement)) return'), 'only the active pane wins in split view')
  assert.equal((openLibrary.match(/setManagerOpen\(true\)/g) || []).length, 1, 'there is exactly one open path in the command handler')

  includes("if (command === COMMAND_PAUSE_BACKDROP) pausePlayback()")
  includes("else if (command === COMMAND_PLAY_BACKDROP) playPlayback()")
  includes("else if (command === COMMAND_OPEN_LIBRARY) openLibraryFromCommand()")

  // Every surface publishes managerOpen and real playback facts; every surface
  // derives libraryOpenAnywhere and pauses video while any library is open.
  includes("publishAmbienceSurface(surfaceIdRef.current, { hasVideo: videoUrl !== null, failed, shouldPause, managerOpen, mode: media?.mode ?? 'none', playing, pausedByUser: playbackPreference === false, })")
  includes("libraryOpen: views.some(view => view.managerOpen === true)")
  includes("const libraryOpenAnywhere = ambienceControl.libraryOpen === true")
  includes("if (!active || !inView || !pageVisible || managerOpen || !ready || failed || libraryOpenAnywhere) { video.pause()")
  includes("useEffect(() => subscribeAmbienceControls(setSnapshot), [])")

  // Pause/play is one shared window-wide choice inherited across surfaces and remounts.
  assert.ok(!source.includes('setOverride'), 'per-surface override state is gone; playback choice is shared')
  includes("const playbackPreference = useAmbiencePlaybackPreference()")
  includes("const active = beautyOn && (playbackPreference === null ? !reducedMotion : playbackPreference)")
  includes("const pausePlayback = useCallback(() => { const video = videoRef.current if (video === null || videoUrl === null || failed || !beautified) return writeAmbiencePlaybackPreference(false) video.pause() }, [beautified, failed, videoUrl])")
  includes("const playPlayback = useCallback(() => { const video = videoRef.current if (video === null || videoUrl === null || failed || !beautified) return writeAmbiencePlaybackPreference(true) setBlockedFor('') const promise = video.play()")
  includes("const [value, setValue] = useState(() => getAmbiencePlaybackPreference()) useEffect(() => subscribeAmbiencePlaybackPreference(setValue), [])")
})
