import test from 'node:test'
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// Compatibility contract for DSH Desktop. DSH Desktop embeds the same web
// renderer client module and the same host WebServer routes as DSH Web, so the
// plugin must stay host-agnostic: relative same-origin paths, no Electron API,
// no loopback host baked into the bundle, and package metadata that ships every
// runtime file the contract names.

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = file => readFile(join(root, file), 'utf8')
const pkg = JSON.parse(await read('package.json'))
const client = await read('client.js')
const index = await read('index.js')
const library = await read('media-library.js')
const tools = await read('media-tools.js')
const patch = await read('cordis.patch.yml')
const localeEn = JSON.parse(await read('locale/en.json'))
const localeZh = JSON.parse(await read('locale/zh.json'))

// Minimal SemVer range evaluator. The package has no runtime dependencies, so
// the test cannot import node-semver. It covers the comparator forms a package
// engines range is expected to use (>=, >, <=, <, =, caret, tilde, hyphen, ||,
// wildcard) and deliberately evaluates prerelease versions as eligible.
function parseVersion(input) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/.exec(String(input).trim())
  if (match === null) throw new Error('invalid semver version: ' + input)
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    prerelease: match[4] === undefined ? [] : match[4].split('.'),
  }
}

function compareIdentifiers(a, b) {
  const aNumeric = /^\d+$/.test(a)
  const bNumeric = /^\d+$/.test(b)
  if (aNumeric && bNumeric) return Number(a) - Number(b)
  if (aNumeric) return -1
  if (bNumeric) return 1
  return a < b ? -1 : a > b ? 1 : 0
}

function compareVersions(a, b) {
  for (const part of ['major', 'minor', 'patch']) {
    if (a[part] !== b[part]) return a[part] - b[part]
  }
  if (a.prerelease.length === 0 || b.prerelease.length === 0) return b.prerelease.length - a.prerelease.length
  const length = Math.max(a.prerelease.length, b.prerelease.length)
  for (let position = 0; position < length; position += 1) {
    if (a.prerelease[position] === undefined) return -1
    if (b.prerelease[position] === undefined) return 1
    const order = compareIdentifiers(a.prerelease[position], b.prerelease[position])
    if (order !== 0) return order
  }
  return 0
}

const withPrerelease = (major, minor, patch) => ({ major, minor, patch, prerelease: ['0'] })

function testComparator(version, token) {
  if (token === '*' || token === 'x' || token === 'X') return true
  const match = /^(>=|<=|>|<|=|\^|~)?\s*v?(.+)$/.exec(token)
  if (match === null) throw new Error('unsupported semver comparator: ' + token)
  const operator = match[1] ?? '='
  const lower = parseVersion(match[2])
  switch (operator) {
    case '>=': return compareVersions(version, lower) >= 0
    case '<=': return compareVersions(version, lower) <= 0
    case '>': return compareVersions(version, lower) > 0
    case '<': return compareVersions(version, lower) < 0
    case '=': return compareVersions(version, lower) === 0
    case '^': {
      if (compareVersions(version, lower) < 0) return false
      let upper
      if (lower.major > 0) upper = withPrerelease(lower.major + 1, 0, 0)
      else if (lower.minor > 0) upper = withPrerelease(0, lower.minor + 1, 0)
      else upper = withPrerelease(0, 0, lower.patch + 1)
      return compareVersions(version, upper) < 0
    }
    case '~': {
      if (compareVersions(version, lower) < 0) return false
      return compareVersions(version, withPrerelease(lower.major, lower.minor + 1, 0)) < 0
    }
    default: throw new Error('unsupported semver operator: ' + operator)
  }
}

function satisfies(versionInput, rangeInput) {
  const version = parseVersion(versionInput)
  return String(rangeInput).split('||').some(group => {
    const tokens = group.trim().split(/\s+/).filter(Boolean)
    if (tokens.length === 0) return true
    if (tokens.length === 3 && tokens[1] === '-') {
      return compareVersions(version, parseVersion(tokens[0])) >= 0 && compareVersions(version, parseVersion(tokens[2])) <= 0
    }
    return tokens.every(token => testComparator(version, token))
  })
}

test('DSH Desktop consumes the client through the web module-loader contract', async () => {
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, './index.js')
  assert.equal(pkg.exports['.'], './index.js')
  assert.equal(pkg.exports['./client'], './client.js')
  assert.equal(pkg.exports['./icon'], './icon.svg')
  assert.equal(pkg.exports['./package.json'], './package.json')
  assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh?.client?.platform, 'web', 'Desktop embeds the web renderer client module, not a separate Electron entry')
  assert.equal(pkg.dsh?.client?.immediately, true)
  assert.ok(Array.isArray(pkg.dsh?.client?.inject), 'dsh.client.inject must be an array')
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-layout'), 'client injects the host layout service that declares shell.overlay/settings.section')
  assert.ok(patch.includes("name: '" + pkg.name + "'"), 'Cordis patch installs the public package name on both Web and Desktop')
  assert.ok(patch.includes('id: terminal-ambience'))

  const moduleId = /window\.__ModuleLoader__\.load\(\{\s*id:\s*'([^']+)'/.exec(client)
  assert.equal(moduleId?.[1], pkg.name, 'the browser module id must equal the published package name')
  assert.match(client, /factory\(require\)/)
  const requires = [...client.matchAll(/\brequire\(\s*'([^']+)'\s*\)/g)].map(match => match[1])
  assert.deepEqual(requires, ['react', 'react-dom'], 'the Desktop renderer supplies only these host modules; no node: or Electron module may be required')

  const host = await import(pathToFileURL(join(root, 'index.js')).href)
  assert.equal(typeof host.apply, 'function')
  assert.deepEqual(host.inject, ['webServer'], 'the host side runs on the shared DSH WebServer in both shells')
  assert.equal(typeof host.createAmbienceHost, 'function')
})

test('client and host share same-origin relative media, API, and tools routes', () => {
  const clientMedia = /const MEDIA_BASE = '([^']+)'/.exec(client)?.[1]
  const clientApi = /const API_BASE = '([^']+)'/.exec(client)?.[1]
  const hostMedia = /const MEDIA_PREFIX = '([^']+)'/.exec(index)?.[1]
  const hostApi = /const API_PREFIX = '([^']+)'/.exec(index)?.[1]
  assert.equal(clientMedia, '/terminal-ambience/media/')
  assert.equal(clientApi, '/terminal-ambience/api')
  assert.equal(clientMedia, hostMedia + '/', 'the client media base resolves the host media prefix relative to the renderer origin')
  assert.equal(clientApi, hostApi, 'the client API base resolves the host API prefix relative to the renderer origin')
  assert.ok(client.includes("const TOOLS_BASE = API_BASE + '/tools'"))
  assert.ok(client.includes("const url = API_BASE + '/upload?filename='"), 'uploads use the relative API base')
  assert.ok(client.includes('xhr.withCredentials = true'), 'same-origin uploads carry the Desktop session credential')
  assert.ok(client.includes("xhr.open('POST', url, true)"))
  assert.ok(client.includes("MEDIA_BASE + 'poster.webp?v='"), 'posters are relative media URLs')
  assert.ok(client.includes("MEDIA_BASE + 'ambience.mp4?v='"), 'videos are relative media URLs')
  assert.ok(client.includes("MEDIA_BASE + 'manifest.json'"))

  const fetchArguments = [...client.matchAll(/\bfetch\(\s*([^,)\n]+)/g)].map(match => match[1].trim())
  assert.equal(fetchArguments.length, 5, 'expected the tools caller plus manifest, library, select, and delete fetches')
  for (const argument of fetchArguments) {
    assert.ok(argument === 'url' || argument.startsWith('MEDIA_BASE') || argument.startsWith('API_BASE') || argument.startsWith('TOOLS_BASE'), 'fetch must use a relative plugin base, got: ' + argument)
  }
  const normalized = client.replace(/\s+/g, ' ')
  for (const call of [
    "fetch(MEDIA_BASE + 'manifest.json', { cache: 'no-store', credentials: 'same-origin', signal: current.signal })",
    "fetch(API_BASE + '/library', { cache: 'no-store', credentials: 'same-origin', signal: controller.signal })",
    "fetch(API_BASE + '/select', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: entry.id }) })",
    "fetch(API_BASE + '/delete?id=' + encodeURIComponent(entry.id), { method: 'DELETE', credentials: 'same-origin' })",
    "caller(url, { cache: 'no-store', credentials: 'same-origin', ...init })",
  ]) {
    assert.ok(normalized.includes(call), 'same-origin credentials contract changed: ' + call)
  }

  // Host routes are absolute path prefixes on DSH WebServer (shared by both
  // shells), never a bind host or loopback origin.
  assert.ok(index.includes("kind: 'prefix'"))
  assert.ok(index.includes('path: MEDIA_PREFIX'))
  assert.ok(index.includes('path: API_PREFIX'))
  assert.ok(!index.includes('auth:'), 'both routes keep the default required auth inherited from the host, not an anonymous override')
})

test('runtime sources contain no hardcoded loopback host, renderer origin lookup, or Electron API usage', () => {
  const runtimeSources = { 'client.js': client, 'index.js': index, 'media-library.js': library, 'media-tools.js': tools }
  for (const [file, text] of Object.entries(runtimeSources)) {
    assert.ok(!/localhost/i.test(text), file + ' must not reference localhost')
    assert.ok(!/127\.0\.0\.1/.test(text), file + ' must not reference 127.0.0.1')
    assert.ok(!/0\.0\.0\.0/.test(text), file + ' must not reference 0.0.0.0')
    assert.ok(!/\[::1\]/.test(text), file + ' must not reference [::1]')
    assert.ok(!/\brequire\(\s*['"]electron['"]\s*\)/.test(text), file + ' must not require electron')
    assert.ok(!/\bfrom\s+['"]electron['"]/.test(text), file + ' must not import electron')
    for (const api of ['window.electron', 'window.electronAPI', 'window.ipcRenderer', 'window.dshDesktop', 'window.__dshDesktop', 'process.versions.electron', 'ipcRenderer', 'contextBridge']) {
      assert.ok(!text.includes(api), file + ' must not use Electron API: ' + api)
    }
  }

  // The client is a plain browser module: no Node built-ins, no renderer
  // location/origin lookup, and no absolute network URL.
  assert.ok(!/require\(\s*['"](?:node:)?(?:fs|path|url|url|crypto|http|https|os|stream|child_process|electron)['"]/.test(client), 'the web renderer client may only require react/react-dom')
  assert.ok(!/\bimport\s+.*\bfrom\s+['"]/.test(client), 'the client module uses no ESM imports')
  for (const api of ['window.location', 'location.origin', 'location.host', 'location.hostname', 'location.protocol', 'document.location', 'document.baseURI', 'new URL(']) {
    assert.ok(!client.includes(api), 'client must not derive API/media URLs from the renderer location: ' + api)
  }
  assert.ok(!/fetch\(\s*['"](?:https?:)?\/\//i.test(client), 'no fetch may use an absolute or protocol-relative URL')
  assert.ok(!/\.open\(\s*['"][^'"]*['"]\s*,\s*['"](?:https?:)?\/\//i.test(client), 'no XHR may use an absolute or protocol-relative URL')
  const externalUrls = [...new Set([...client.matchAll(/https?:\/\/[^'"\s)]+/g)].map(match => match[0]))]
  assert.deepEqual(externalUrls, ['https://ffmpeg.org/download.html'], 'the only absolute URL is the user-facing FFmpeg download link, never API/media traffic')
  assert.ok(!index.includes('window.location'))
  assert.ok(!index.includes('req.headers.host'))
})

test('package engines cover DSH 0.3.0-rc.5 and 0.4.0-alpha.1 with prereleases admitted', () => {
  assert.ok(pkg.engines !== null && typeof pkg.engines === 'object', 'package must declare engines')
  assert.equal(typeof pkg.engines.dsh, 'string', 'engines.dsh must be a semver range string')
  const range = pkg.engines.dsh.trim()
  assert.ok(range.length > 0)
  assert.ok(!/\bworkspace:/.test(range), 'workspace: values are invalid in engines.dsh')
  assert.ok(!/^(?:file|link|git|https?):/.test(range), 'engines.dsh must be a semver range, not a path or URL')

  // The supported window contains prerelease DSH releases on both sides. DSH
  // evaluates engines.dsh as a SemVer range for prerelease builds too, so
  // evaluate with prereleases eligible: under that reading the longstanding
  // ">=0.3.0-rc.4" declaration already accepts 0.4.0-alpha.1 at runtime.
  assert.equal(satisfies('0.3.0-rc.5', range), true, 'engines.dsh ' + range + ' must accept DSH 0.3.0-rc.5')
  assert.equal(satisfies('0.4.0-alpha.1', range), true, 'engines.dsh ' + range + ' must accept DSH 0.4.0-alpha.1')
  assert.equal(satisfies('0.2.0', range), false, 'the range must not be a wildcard that admits unsupported releases')
  assert.equal(satisfies('0.1.0', range), false)
  assert.equal(satisfies('0.2.9', range), false)

  // Sanity checks pin the evaluator to node-semver includePrerelease semantics.
  assert.equal(satisfies('0.4.0-alpha.1', '>=0.3.0-rc.5'), true)
  assert.equal(satisfies('0.4.0-alpha.1', '>=0.3.0-rc.4 <0.5.0'), true)
  assert.equal(satisfies('0.3.0-rc.5', '>=0.3.0-rc.4 <0.4.0'), true)
  assert.equal(satisfies('0.4.0-alpha.1', '^0.3.0-rc.5'), false, 'a caret range on 0.3 does not include the 0.4 prerelease line')
  assert.equal(satisfies('0.4.0-alpha.1', '^0.4.0-alpha.1'), true)
  assert.equal(satisfies('0.3.0-rc.5', '>=0.3.0-rc.4 || >=0.4.0-alpha.1'), true)
  assert.equal(satisfies('0.3.0-rc.5', '0.2.0 - 0.3.0'), true)
})

test('package files, exports, runtime imports, assets, and locale manifests match what ships', async () => {
  assert.ok(Array.isArray(pkg.files), 'pkg.files must be an array')
  const files = new Set(pkg.files)
  const required = ['index.js', 'client.js', 'media-library.js', 'media-tools.js', 'cordis.patch.yml', 'icon.svg', 'assets/ambience.mp4', 'assets/poster.webp', 'locale', 'README.md', 'README.en.md', 'CHANGELOG.md', 'NOTICE.md']
  for (const file of required) assert.ok(files.has(file), 'pkg.files must ship ' + file)
  for (const entry of pkg.files) {
    assert.ok(!/^(?:test|docs|release|\.diag|\.git)(?:\/|$)/.test(entry), 'repository-only content must not ship: ' + entry)
    await access(join(root, entry), constants.R_OK)
  }

  for (const [key, target] of Object.entries(pkg.exports)) {
    if (key === './package.json') {
      assert.equal(target, './package.json')
      await access(join(root, 'package.json'), constants.R_OK)
      continue
    }
    if (key === './locale/*.json') {
      assert.equal(target, './locale/*.json')
      assert.ok(files.has('locale'), 'the locale directory is listed in files')
      for (const language of ['en', 'zh']) await access(join(root, 'locale', language + '.json'), constants.R_OK)
      continue
    }
    assert.ok(target.startsWith('./'), 'export target must be a relative package path: ' + key)
    assert.ok(files.has(target.slice(2)), 'export target ' + target + ' must be listed in pkg.files')
    await access(join(root, target), constants.R_OK)
  }

  const runtimeSources = { 'index.js': index, 'media-library.js': library, 'media-tools.js': tools }
  for (const [file, text] of Object.entries(runtimeSources)) {
    for (const match of text.matchAll(/\bfrom\s+'(\.[^']+)'/g)) {
      const specifier = match[1]
      assert.ok(specifier.startsWith('./'), file + ' imports a non-relative runtime module: ' + specifier)
      assert.ok(files.has(specifier.slice(2)), file + ' imports ' + specifier + ', which must ship in pkg.files')
    }
  }
  assert.ok(library.includes("join(packageRoot, 'assets')"), 'the library reads bundled artwork from the package assets directory')
  assert.ok(library.includes("join(bundledAssetsDir, 'poster.webp')"))
  assert.ok(library.includes("join(bundledAssetsDir, 'ambience.mp4')"))
  assert.ok(patch.includes("name: '" + pkg.name + "'"))
  assert.ok(patch.includes('id: terminal-ambience'))
  assert.equal(typeof pkg.scripts?.prepack, 'string')
  assert.ok(pkg.scripts.prepack.includes('package-check'))

  for (const [language, dictionary] of [['en', localeEn], ['zh', localeZh]]) {
    assert.ok(dictionary !== null && typeof dictionary === 'object' && !Array.isArray(dictionary), 'locale manifest must be a JSON object: ' + language)
    assert.ok(dictionary.meta !== null && typeof dictionary.meta === 'object', 'locale manifest needs meta: ' + language)
    assert.ok(typeof dictionary.meta.title === 'string' && dictionary.meta.title.trim().length > 0, 'locale meta.title is required: ' + language)
    assert.ok(typeof dictionary.meta.description === 'string' && dictionary.meta.description.trim().length > 0, 'locale meta.description is required: ' + language)
  }
  assert.deepEqual(Object.keys(localeZh.meta).sort(), Object.keys(localeEn.meta).sort(), 'both shipped locale manifests expose the same meta keys')
})
