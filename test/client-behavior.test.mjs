import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))
const source = await readFile(join(root, '..', 'client.js'), 'utf8')

function loadInternals(fakeWindow = {}) {
  let registration
  const windowObject = { __ModuleLoader__: { load(value) { registration = value } }, ...fakeWindow }
  new Function('window', source)(windowObject)
  const react = { createElement() {}, Fragment: Symbol('Fragment'), useCallback() {}, useEffect() {}, useRef() {}, useState() {} }
  const reactDom = { createPortal() {} }
  return registration.factory(name => name === 'react' ? react : reactDom).__internals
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
  assert.deepEqual(getAmbienceControlSnapshot(), { terminalReady: false, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'none' })

  assert.equal(publishAmbienceSurface('a', { hasVideo: true, failed: false, shouldPause: true, managerOpen: false, mode: 'video' }), true)
  assert.deepEqual(getAmbienceControlSnapshot(), { terminalReady: true, hasVideo: true, videoUnavailable: false, shouldPause: true, libraryOpen: false, mode: 'video' })
  assert.equal(seen.length, 1)
  assert.equal(publishAmbienceSurface('a', { hasVideo: true, failed: false, shouldPause: true, managerOpen: false, mode: 'video' }), false, 'identical state does not wake Settings')
  assert.equal(seen.length, 1)
  assert.equal(publishAmbienceSurface('', { mode: 'video' }), false, 'a surface without an id is ignored')

  publishAmbienceSurface('a', { hasVideo: true, failed: false, shouldPause: false, managerOpen: true, mode: 'video' })
  assert.equal(seen.at(-1).shouldPause, false)
  assert.equal(getAmbienceControlSnapshot().libraryOpen, true)
  assert.deepEqual(getAmbienceControlSnapshot(), seen.at(-1))

  assert.equal(removeAmbienceSurface('a'), true)
  assert.deepEqual(seen.at(-1), { terminalReady: false, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'none' })
  assert.equal(removeAmbienceSurface('a'), false)

  publishAmbienceSurface('image', { hasVideo: false, failed: false, shouldPause: false, managerOpen: false, mode: 'image' })
  assert.deepEqual(getAmbienceControlSnapshot(), { terminalReady: true, hasVideo: false, videoUnavailable: false, shouldPause: false, libraryOpen: false, mode: 'image' })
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
