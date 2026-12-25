import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const source = await readFile(join(root, 'client.js'), 'utf8')

function loadInternals(fakeWindow = {}) {
  let registration
  const windowObject = { __ModuleLoader__: { load(value) { registration = value } }, ...fakeWindow }
  new Function('window', source)(windowObject)
  const react = { createElement() {}, Fragment: Symbol('Fragment'), useCallback() {}, useEffect() {}, useRef() {}, useState() {} }
  const reactDom = { createPortal() {} }
  const modules = { react, 'react-dom': reactDom }
  return registration.factory(name => modules[name]).__internals
}

const close = (a, b, epsilon = 1e-9) => assert.ok(Math.abs(a - b) < epsilon, a + ' should be close to ' + b)
const brightnessKey = 'dsh-terminal-ambience:wallpaper-brightness'

test('brightness has 21 monotonic detents with the original 1.5.0 look at the midpoint', () => {
  const t = loadInternals()
  assert.equal(t.normalizeBrightnessLevel(undefined), 50)
  assert.equal(t.normalizeBrightnessLevel(null), 50)
  assert.equal(t.normalizeBrightnessLevel(''), 50)
  assert.equal(t.normalizeBrightnessLevel('garbage'), 50)
  assert.equal(t.normalizeBrightnessLevel(-20), 0)
  assert.equal(t.normalizeBrightnessLevel(140), 100)
  assert.equal(t.normalizeBrightnessLevel('53'), 55)
  let factor = -1
  for (let level = 0; level <= 100; level += 5) {
    const b = t.wallpaperBrightness(level)
    assert.equal(b.level, level)
    assert.ok(b.factor > factor, 'displayed luminance factor rises at level ' + level)
    factor = b.factor
    assert.ok(b.scrimOpacity >= 0 && b.scrimOpacity <= 1)
    assert.ok(b.mediaBrightness > 0)
    if (level >= 50) { assert.equal(b.mediaBrightness, 1); assert.ok(b.scrimOpacity <= 1) }
    else assert.equal(b.scrimOpacity, 1)
  }
  const original = t.wallpaperBrightness(50)
  close(original.factor, .15)
  assert.equal(original.scrimOpacity, 1)
  assert.equal(original.mediaBrightness, 1)
  close(t.wallpaperBrightness(0).factor, .08)
  close(t.wallpaperBrightness(100).factor, .79)
  assert.equal(t.wallpaperBrightness(100).scrimOpacity, 0)
  close(t.wallpaperBrightness(100).scrimOpacity, 0)
})

test('brightness persists as a normalized detent and broadcasts its exact level', () => {
  const store = new Map(); const events = []
  const fakeWindow = {
    localStorage: { getItem: key => store.has(key) ? store.get(key) : null, setItem: (key, value) => store.set(key, String(value)) },
    dispatchEvent: event => { events.push(event); return true },
  }
  const t = loadInternals(fakeWindow)
  assert.equal(t.readBrightnessPreference(), 50)
  fakeWindow.localStorage.setItem(brightnessKey, '72')
  assert.equal(t.readBrightnessPreference(), 70)
  fakeWindow.localStorage.setItem(brightnessKey, 'broken')
  assert.equal(t.readBrightnessPreference(), 50)
  assert.equal(t.writeBrightnessPreference(67), 65)
  assert.equal(store.get(brightnessKey), '65')
  assert.equal(events.at(-1).type, 'dsh-terminal-beautify:wallpaper-brightness-change')
  assert.equal(events.at(-1).detail, 65)
  const throwingWindow = {
    localStorage: { getItem() { throw new Error('blocked') }, setItem() { throw new Error('quota') } },
    dispatchEvent() { throw new Error('blocked') },
  }
  const unavailable = loadInternals(throwingWindow)
  assert.equal(unavailable.readBrightnessPreference(), 50)
  assert.doesNotThrow(() => unavailable.writeBrightnessPreference(80))
})

test('CSS keeps the classic dark backdrop at the default and exposes the brightness controls', () => {
  const t = loadInternals()
  assert.match(t.BEAUTY_STYLES, /filter: saturate\(1\.08\) contrast\(1\.03\) brightness\(calc\(\.90 \* var\(--dsh-ta-media-brightness, 1\)\)\);/)
  assert.ok(t.BEAUTY_STYLES.includes('opacity: var(--dsh-ta-scrim-opacity, 1);'))
  assert.ok(!source.includes('filter: none;'), 'adaptive text must not strip the base media filter')
  assert.ok(!source.includes('.dsh-ta-scrim { display: none; }'), 'adaptive text must not hide the base scrim')
  assert.ok(source.includes('--dsh-ta-tone') && source.includes('data-dsh-ta-harmony'))
  assert.ok(source.includes('--dsh-ta-fg') && source.includes('--dsh-ta-selection'))
  assert.ok(source.includes('--terminal-cursor: var(--dsh-ta-cursor'), 'the palette may tint the preferred cursor fill')
  assert.ok(!source.includes('--terminal-cursor-cell-foreground:'), 'DSH must keep the blink-off cell foreground')
  assert.ok(!source.includes('--terminal-cursor-cell-background:'), 'DSH must keep the blink-off cell background')
  assert.ok(t.STYLES.includes('.dsh-ta-brightness-slider') && t.STYLES.includes('.dsh-ta-brightness-control'))
})

test('wallpaper palette comes from the artwork and selected cells get a readable foreground', () => {
  const t = loadInternals()
  const blue = t.extractWallpaperHues(Array.from({ length: 100 }, () => [30, 60, 240]))
  assert.ok(blue !== null)
  close(blue.primary, 231.4285714285714, 1e-6)
  assert.ok(blue.accent !== blue.primary)
  assert.equal(t.extractWallpaperHues(Array.from({ length: 100 }, () => [100, 100, 100])), null)
  const hues = { primary: 199.104, accent: 324.104 }
  const dark = t.wallpaperPalette('dark', hues), light = t.wallpaperPalette('light', hues)
  assert.equal(dark.harmony, true); assert.equal(light.harmony, true)
  assert.ok(dark.fgLum > .8, 'dark backdrop uses a light tinted foreground')
  assert.ok(light.fgLum < .05, 'light backdrop uses a dark tinted foreground')
  assert.ok(t.contrastRatio(dark.fgLum, 0.06) >= 4.5)
  const selectedDark = t.contrastRatio(t.luminance(...[1,3,5].map(i => parseInt(dark.selectionFg.slice(i, i + 2), 16))), dark.fgLum)
  assert.ok(selectedDark > 1, 'selection foreground and default foreground are distinct roles')
  assert.ok(dark.selection.startsWith('#') && light.cursor.startsWith('#'))
})

test('tone choice follows the displayed luminance: dark at original brightness, dark text at fully bright', () => {
  const t = loadInternals()
  const palettes = { dark: t.wallpaperPalette('dark', null), light: t.wallpaperPalette('light', null) }
  for (const level of [50, 100]) {
    const factor = t.wallpaperBrightness(level).factor
    const values = Array(100).fill(.5 * factor)
    const darkScore = t.toneScore(values, palettes.dark), lightScore = t.toneScore(values, palettes.light)
    const tone = t.chooseTransparentTone(values, palettes, null, 0).tone
    assert.equal(tone, level === 50 ? 'dark' : 'light', 'brightness level ' + level)
    if (level === 50) assert.ok(darkScore > lightScore)
    else assert.ok(lightScore > darkScore)
  }
})

test('subtle tone reversals wait 500 ms from when the candidate first appears', () => {
  const t = loadInternals()
  const palettes = { dark: { fgLum: .95 }, light: { fgLum: .02 } }
  let sample = null
  for (let k = 1; k < 99; k++) {
    const values = Array.from({ length: 100 }, (_, i) => i < k ? .95 : .02)
    const dark = t.toneScore(values, palettes.dark), light = t.toneScore(values, palettes.light)
    if (light > dark && Math.abs(light - dark) >= .16 && Math.abs(light - dark) <= .50) { sample = values; break }
  }
  assert.ok(sample !== null, 'a subtle light-leaning mix is available')
  const oldDark = { tone: 'dark', changedAt: 0 }
  const first = t.chooseTransparentTone(sample, palettes, oldDark, 100000)
  assert.equal(first.tone, 'dark', 'a long-idle tone must not switch on the first subtle frame')
  assert.equal(first.candidateTone, 'light')
  assert.equal(first.candidateSince, 100000)
  const second = t.chooseTransparentTone(sample, palettes, first, 100300)
  assert.equal(second.tone, 'dark', 'still inside the candidate wait')
  assert.equal(second.candidateSince, 100000)
  const switched = t.chooseTransparentTone(sample, palettes, second, 100500)
  assert.equal(switched.tone, 'light'); assert.equal(switched.changedAt, 100500)
  const returned = t.chooseTransparentTone(Array(100).fill(.02), palettes, first, 100100)
  assert.equal(returned.tone, 'dark'); assert.equal(returned.candidateTone, undefined, 'returning to the old tone drops the pending candidate')
  const strong = t.chooseTransparentTone(Array(100).fill(.95), palettes, oldDark, 150000)
  assert.equal(strong.tone, 'light'); assert.equal(strong.changedAt, 150000, 'sharp changes remain immediate')
})
