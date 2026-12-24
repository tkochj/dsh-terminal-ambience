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
  assert.equal(BEAUTIFY_EVENT, 'dsh-terminal-ambience:beautify-change')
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
