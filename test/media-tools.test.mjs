import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile, rm, stat, rename, readdir, copyFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Readable } from 'node:stream'
import {
  AmbienceError, FFMPEG_WINDOWS_PROVIDER, createMediaToolsManager,
  defaultDataDir, discoverInstalledTools, extractFfmpegArchive, probeMediaExecutable, resolveMediaTools,
} from '../media-tools.js'
import {
  AmbienceError as LibraryAmbienceError, createAmbienceLibrary, defaultDataDir as libraryDefaultDataDir,
  resolveMediaTools as libraryResolveMediaTools,
} from '../media-library.js'

const root = dirname(fileURLToPath(import.meta.url))
const assets = join(root, '..', 'assets')
const scratch = await mkdtemp(join(tmpdir(), 'dsh-terminal-beautify-tools-'))
test.after(async () => { await rm(scratch, { recursive: true, force: true }) })

let sequence = 0
async function freshDir(label) {
  sequence += 1
  const dir = join(scratch, `${sequence}-${label}`)
  await mkdir(dir, { recursive: true })
  return dir
}

const okProbe = async (file, kind) => ({ ok: true, version: kind === 'ffprobe' ? '9.0.2-test-ffprobe' : '9.0.2-test-ffmpeg' })

async function writeExecutables(dir, { ffmpeg = 'test-ffmpeg-binary', ffprobe = 'test-ffprobe-binary', names = null } = {}) {
  await mkdir(dir, { recursive: true })
  const ffmpegName = names?.ffmpeg || 'ffmpeg.exe'
  const ffprobeName = names?.ffprobe || 'ffprobe.exe'
  const ffmpegPath = join(dir, ffmpegName)
  const ffprobePath = join(dir, ffprobeName)
  if (ffmpeg !== null) await writeFile(ffmpegPath, ffmpeg)
  if (ffprobe !== null) await writeFile(ffprobePath, ffprobe)
  return { dir, ffmpegPath, ffprobePath }
}

const noDiscovery = async () => ({ ffmpegPath: null, ffprobePath: null })

function quietEnv(extra = {}) {
  return { PATH: '', DSH_TERMINAL_AMBIENCE_FFMPEG_DIR: join(scratch, '__no_such_ffmpeg_dir__'), ...extra }
}

function managerAt(dataDir, options = {}) {
  return createMediaToolsManager({
    dataDir,
    env: quietEnv(),
    discover: noDiscovery,
    probe: okProbe,
    platform: 'win32',
    arch: 'x64',
    ...options,
  })
}

async function seedManaged(dataDir, { ffmpeg = 'previous-ffmpeg', ffprobe = 'previous-ffprobe' } = {}) {
  const binDir = join(dataDir, 'tools', 'ffmpeg', FFMPEG_WINDOWS_PROVIDER.versionDir, 'bin')
  await mkdir(binDir, { recursive: true })
  const ffmpegPath = join(binDir, FFMPEG_WINDOWS_PROVIDER.binaries.ffmpeg)
  const ffprobePath = join(binDir, FFMPEG_WINDOWS_PROVIDER.binaries.ffprobe)
  await writeFile(ffmpegPath, ffmpeg)
  await writeFile(ffprobePath, ffprobe)
  return { binDir, ffmpegPath, ffprobePath }
}

async function writeExtracted(destinationDir, { ffmpeg = 'installed-ffmpeg', ffprobe = 'installed-ffprobe' } = {}) {
  await mkdir(destinationDir, { recursive: true })
  if (ffmpeg !== null) await writeFile(join(destinationDir, FFMPEG_WINDOWS_PROVIDER.binaries.ffmpeg), ffmpeg)
  if (ffprobe !== null) await writeFile(join(destinationDir, FFMPEG_WINDOWS_PROVIDER.binaries.ffprobe), ffprobe)
}

function installDeps(options = {}) {
  const calls = { download: 0, hash: 0, extract: 0, urls: [], destinations: [] }
  const deps = {
    download: async args => {
      calls.download += 1
      calls.urls.push(args.url)
      calls.destinations.push(args.destination)
      if (options.download) return options.download(args, calls)
      const archive = options.archive || 'mock-ffmpeg-archive'
      await writeFile(args.destination, archive)
      return { bytes: Buffer.byteLength(archive), url: args.url }
    },
    hashFile: async file => {
      calls.hash += 1
      if (options.hashFile) return options.hashFile(file, calls)
      return FFMPEG_WINDOWS_PROVIDER.sha256
    },
    extract: async args => {
      calls.extract += 1
      if (options.extract) return options.extract(args, calls)
      await writeExtracted(args.destinationDir, options.binaries)
    },
  }
  return { deps, calls }
}

function requestFor(buffer) {
  const request = Readable.from([buffer])
  request.headers = { 'content-length': String(buffer.length) }
  return request
}

test('keeps historical media-library exports and pins one real provider', () => {
  assert.equal(libraryResolveMediaTools, resolveMediaTools)
  assert.equal(libraryDefaultDataDir, defaultDataDir)
  assert.equal(LibraryAmbienceError, AmbienceError)
  const provider = FFMPEG_WINDOWS_PROVIDER
  assert.equal(provider.platform, 'win32')
  assert.equal(provider.arch, 'x64')
  assert.equal(provider.version, '9.0.2')
  assert.match(provider.url, /^https:\/\/www\.gyan\.dev\/ffmpeg\/builds\/packages\/ffmpeg-9\.0\.2-essentials_build\.zip$/)
  assert.match(provider.sha256, /^[0-9a-f]{64}$/)
  assert.ok(provider.sizeBytes > 100000000)
  assert.equal(provider.installLabel, 'FFmpeg 9.0.2 essentials · Windows x64')
  const missing = join(scratch, 'legacy-overrides', 'ffmpeg.exe')
  const missingProbe = join(scratch, 'legacy-overrides', 'ffprobe.exe')
  assert.deepEqual(resolveMediaTools({ ffmpegPath: missing, ffprobePath: missingProbe }), { ffmpegPath: missing, ffprobePath: missingProbe })
  const discovered = resolveMediaTools()
  assert.ok(Object.hasOwn(discovered, 'ffmpegPath') && Object.hasOwn(discovered, 'ffprobePath'))
})

test('automatic discovery scans the Windows root first, then PATH, and honours the env override', async () => {
  const rootDir = await freshDir('discover')
  const rootBin = await writeExecutables(join(rootDir, 'ffroot', 'nested', 'bin'))
  const pathBin = await writeExecutables(join(rootDir, 'pathbin'))
  const envRoot = { PATH: pathBin.dir, DSH_TERMINAL_AMBIENCE_FFMPEG_DIR: join(rootDir, 'ffroot') }
  const found = discoverInstalledTools(envRoot, 'win32', { includeEnv: false })
  assert.equal(found.ffmpegPath, rootBin.ffmpegPath)
  assert.equal(found.ffprobePath, rootBin.ffprobePath)
  const fromPath = discoverInstalledTools({ PATH: pathBin.dir, DSH_TERMINAL_AMBIENCE_FFMPEG_DIR: join(rootDir, '__no_windows_root__') }, 'win32', { includeEnv: false })
  assert.equal(fromPath.ffmpegPath, pathBin.ffmpegPath)
  assert.equal(fromPath.ffprobePath, pathBin.ffprobePath)
  const override = await writeExecutables(join(rootDir, 'override-bin'))
  const withEnv = discoverInstalledTools({ PATH: pathBin.dir, DSH_TERMINAL_AMBIENCE_FFMPEG_DIR: join(rootDir, 'ffroot'), DSH_TERMINAL_AMBIENCE_FFMPEG: override.dir }, 'win32')
  assert.equal(withEnv.ffmpegPath, override.ffmpegPath)
  assert.equal(withEnv.ffprobePath, override.ffprobePath)
})

test('resolves env -> chosen -> discovered -> managed -> unavailable', async () => {
  const rootDir = await freshDir('priority')
  const dataDir = join(rootDir, 'data')
  const envTools = await writeExecutables(join(rootDir, 'env-bin'))
  const chosenTools = await writeExecutables(join(rootDir, 'chosen-bin'))
  const discTools = await writeExecutables(join(rootDir, 'disc-bin'))
  const managed = await seedManaged(dataDir)
  const discover = async () => ({ ffmpegPath: discTools.ffmpegPath, ffprobePath: discTools.ffprobePath })
  const envManager = managerAt(dataDir, { env: quietEnv({ DSH_TERMINAL_AMBIENCE_FFMPEG: envTools.ffmpegPath }), discover })
  let status = await envManager.status()
  assert.equal(status.source, 'env')
  assert.equal(status.ffmpegPath, envTools.ffmpegPath)
  assert.equal(status.ffprobePath, envTools.ffprobePath)
  assert.equal(status.chosenPath, null)
  assert.equal(status.managedAvailable, true)
  assert.equal(status.available, true)
  assert.equal(status.canInstall, true)
  // Selecting while env wins still persists the choice and reports chosenPath.
  const selected = await envManager.select({ ffmpegPath: chosenTools.dir })
  assert.equal(selected.source, 'env')
  assert.equal(selected.ffmpegPath, envTools.ffmpegPath)
  assert.equal(selected.chosenPath, chosenTools.ffmpegPath)
  const saved = JSON.parse(await readFile(join(dataDir, 'tools.json'), 'utf8'))
  assert.equal(saved.ffmpegPath, chosenTools.ffmpegPath)
  assert.equal(saved.ffprobePath, null)
  // Without env, the persisted choice wins over discovery and managed tools.
  const chosenManager = managerAt(dataDir, { discover })
  status = await chosenManager.status()
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffmpegPath, chosenTools.ffmpegPath)
  assert.equal(status.ffprobePath, chosenTools.ffprobePath)
  assert.equal(status.chosenPath, chosenTools.ffmpegPath)
  assert.equal(status.managedAvailable, true)
  // Clearing falls to discovery but keeps the managed files.
  const cleared = await chosenManager.clearSelection()
  assert.equal(cleared.source, 'discovered')
  assert.equal(cleared.ffmpegPath, discTools.ffmpegPath)
  assert.equal(cleared.chosenPath, null)
  assert.equal(cleared.managedAvailable, true)
  assert.equal((await stat(managed.ffmpegPath)).isFile(), true)
  // Without discovered tools, the verified managed install wins.
  const managedOnly = managerAt(dataDir, { discover: noDiscovery })
  status = await managedOnly.status()
  assert.equal(status.source, 'managed')
  assert.equal(status.ffmpegPath, managed.ffmpegPath)
  assert.equal(status.ffprobePath, managed.ffprobePath)
  assert.equal(status.managedAvailable, true)
  // Removing the managed binaries leaves nothing available and the exact contract shape.
  await rm(join(dataDir, 'tools'), { recursive: true, force: true })
  status = await managedOnly.status()
  assert.deepEqual(status, {
    available: false, ffmpegPath: null, ffprobePath: null, source: null, chosenPath: null,
    managedAvailable: false, canInstall: true, platform: 'win32', arch: 'x64', reason: null,
    installLabel: FFMPEG_WINDOWS_PROVIDER.installLabel,
  })
})

test('explicit overrides are authoritative while a stale environment variable falls through', async () => {
  const rootDir = await freshDir('env-edge')
  const dataDir = join(rootDir, 'data')
  const discTools = await writeExecutables(join(rootDir, 'disc'))
  await seedManaged(dataDir)
  const discover = async () => ({ ffmpegPath: discTools.ffmpegPath, ffprobePath: discTools.ffprobePath })
  const missingFfmpeg = join(rootDir, 'missing', 'ffmpeg.exe')
  const explicitMissing = managerAt(dataDir, { ffmpegPath: missingFfmpeg, ffprobePath: join(rootDir, 'missing', 'ffprobe.exe'), discover })
  let status = await explicitMissing.status()
  assert.equal(status.available, false)
  assert.equal(status.source, null)
  assert.equal(status.ffmpegPath, null)
  assert.equal(status.ffprobePath, null)
  assert.equal(status.managedAvailable, true)
  // A stale env var is ignored; chosen -> discovered -> managed are still tried.
  const staleEnv = managerAt(dataDir, { env: quietEnv({ DSH_TERMINAL_AMBIENCE_FFMPEG: missingFfmpeg }), discover })
  status = await staleEnv.status()
  assert.equal(status.source, 'discovered')
  assert.equal(status.ffmpegPath, discTools.ffmpegPath)
  // A valid explicit pair is source env even when discovered and managed exist.
  const explicitValid = managerAt(dataDir, { env: quietEnv(), ffmpegPath: discTools.ffmpegPath, discover, probe: okProbe })
  status = await explicitValid.status()
  assert.equal(status.source, 'env')
  assert.equal(status.ffmpegPath, discTools.ffmpegPath)
  assert.equal(status.ffprobePath, discTools.ffprobePath)
})

test('select accepts quoted paths, bin directories and explicit ffprobe paths, persisting absolute paths atomically', async () => {
  const rootDir = await freshDir('select-special')
  const dataDir = join(rootDir, 'data')
  const specialDir = join(rootDir, 'FFmpeg tools (x86) & 测试 - copy')
  const tools = await writeExecutables(specialDir, { ffmpeg: 'special-ffmpeg', ffprobe: 'special-ffprobe' })
  const probeCalls = []
  const probe = async (file, kind) => { probeCalls.push([file, kind]); return { ok: true, version: 'test' } }
  const manager = managerAt(dataDir, { probe })
  let status = await manager.status()
  assert.equal(status.available, false)
  assert.equal(status.source, null)
  // Quoted full executable path with spaces, ampersand and CJK characters.
  const quotedFfmpeg = '  "' + tools.ffmpegPath + '"  '
  status = await manager.select({ ffmpegPath: quotedFfmpeg })
  assert.equal(status.available, true)
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffmpegPath, tools.ffmpegPath)
  assert.equal(status.ffprobePath, tools.ffprobePath)
  assert.equal(status.chosenPath, tools.ffmpegPath)
  let saved = JSON.parse(await readFile(join(dataDir, 'tools.json'), 'utf8'))
  assert.equal(saved.version, 1)
  assert.equal(saved.ffmpegPath, tools.ffmpegPath)
  assert.equal(saved.ffprobePath, null)
  assert.deepEqual((await readdir(dataDir)).filter(name => name.includes('.tmp')), [])
  // Quoted bin directory with a trailing separator resolves to ffmpeg.exe inside it.
  const quotedDirWithSlash = '"' + specialDir + '\\' + '"'
  status = await manager.select({ ffmpegPath: quotedDirWithSlash })
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffmpegPath, tools.ffmpegPath)
  assert.equal(status.ffprobePath, tools.ffprobePath)
  saved = JSON.parse(await readFile(join(dataDir, 'tools.json'), 'utf8'))
  assert.equal(saved.ffmpegPath, tools.ffmpegPath)
  assert.equal(saved.ffprobePath, null)
  // Explicit ffprobe elsewhere is validated and persisted as an absolute path.
  const otherProbeDir = join(rootDir, 'other ffprobe dir & 测试')
  await mkdir(otherProbeDir, { recursive: true })
  const otherProbe = join(otherProbeDir, 'ffprobe.exe')
  await writeFile(otherProbe, 'other-ffprobe-binary')
  const quotedDir = '"' + specialDir + '"'
  const quotedOtherProbeDir = '"' + otherProbeDir + '"'
  status = await manager.select({ ffmpegPath: quotedDir, ffprobePath: quotedOtherProbeDir })
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffprobePath, otherProbe)
  assert.equal(status.chosenPath, tools.ffmpegPath)
  saved = JSON.parse(await readFile(join(dataDir, 'tools.json'), 'utf8'))
  assert.equal(saved.ffprobePath, otherProbe)
  // Replacing the selection with a new valid pair is allowed; sibling ffprobe is used again.
  status = await manager.select({ ffmpegPath: quotedDir })
  assert.equal(status.ffprobePath, tools.ffprobePath)
  saved = JSON.parse(await readFile(join(dataDir, 'tools.json'), 'utf8'))
  assert.equal(saved.ffprobePath, null)
  assert.ok(probeCalls.some(([file, kind]) => file === tools.ffmpegPath && kind === 'ffmpeg'))
  assert.ok(probeCalls.some(([file, kind]) => file === otherProbe && kind === 'ffprobe'))
  // A fresh manager instance reads the same persisted selection.
  const reloaded = managerAt(dataDir, { probe })
  status = await reloaded.status()
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffmpegPath, tools.ffmpegPath)
  assert.equal(status.ffprobePath, tools.ffprobePath)
})

test('select rejects invalid input with structured errors and keeps the previous valid selection', async () => {
  const rootDir = await freshDir('select-invalid')
  const dataDir = join(rootDir, 'data')
  const good = await writeExecutables(join(rootDir, 'good-bin'))
  const invalidPaths = new Set()
  const probe = async (file, kind) => invalidPaths.has(file) ? { ok: false, reason: 'simulated-invalid' } : { ok: true, version: '9.0.2-test' }
  const manager = managerAt(dataDir, { probe })
  let status = await manager.select({ ffmpegPath: good.dir })
  assert.equal(status.source, 'chosen')
  const savedBefore = await readFile(join(dataDir, 'tools.json'), 'utf8')
  const expectReject = async (payload, code, httpStatus) => {
    await assert.rejects(() => manager.select(payload), error => {
      assert.ok(error instanceof AmbienceError, 'expected AmbienceError')
      assert.equal(error.code, code)
      assert.equal(error.status, httpStatus)
      assert.equal(typeof error.message, 'string')
      return true
    })
    assert.equal(await readFile(join(dataDir, 'tools.json'), 'utf8'), savedBefore)
  }
  await expectReject(null, 'tool-path-invalid', 400)
  await expectReject([], 'tool-path-invalid', 400)
  await expectReject({}, 'tool-path-invalid', 400)
  await expectReject({ ffmpegPath: '' }, 'tool-path-invalid', 400)
  await expectReject({ ffmpegPath: '   ' }, 'tool-path-invalid', 400)
  await expectReject({ ffmpegPath: '""' }, 'tool-path-invalid', 400)
  await expectReject({ ffmpegPath: 42 }, 'tool-path-invalid', 400)
  await expectReject({ ffmpegPath: good.ffmpegPath, ffprobePath: 42 }, 'tool-path-invalid', 400)
  await expectReject({ ffmpegPath: join(rootDir, 'missing-bin', 'ffmpeg.exe') }, 'tool-not-found', 404)
  const emptyDir = join(rootDir, 'empty-bin')
  await mkdir(emptyDir, { recursive: true })
  await expectReject({ ffmpegPath: emptyDir }, 'tool-not-found', 404)
  const onlyFfmpeg = await writeExecutables(join(rootDir, 'only-ffmpeg'), { ffprobe: null })
  await expectReject({ ffmpegPath: onlyFfmpeg.ffmpegPath }, 'tool-missing-ffprobe', 422)
  await expectReject({ ffmpegPath: onlyFfmpeg.dir }, 'tool-missing-ffprobe', 422)
  const badFfmpeg = await writeExecutables(join(rootDir, 'bad-ffmpeg'))
  invalidPaths.add(badFfmpeg.ffmpegPath)
  await expectReject({ ffmpegPath: badFfmpeg.dir }, 'tool-invalid', 422)
  const badProbe = await writeExecutables(join(rootDir, 'bad-ffprobe'))
  invalidPaths.add(badProbe.ffprobePath)
  await expectReject({ ffmpegPath: badProbe.dir }, 'tool-invalid', 422)
  await expectReject({ ffmpegPath: good.dir, ffprobePath: join(rootDir, 'missing-bin', 'ffprobe.exe') }, 'tool-not-found', 404)
  const emptyProbeDir = join(rootDir, 'empty-probe-dir')
  await mkdir(emptyProbeDir, { recursive: true })
  await expectReject({ ffmpegPath: good.dir, ffprobePath: emptyProbeDir }, 'tool-not-found', 404)
  // The persisted bytes never changed across any rejected replacement.
  assert.equal(await readFile(join(dataDir, 'tools.json'), 'utf8'), savedBefore)
  status = await manager.status()
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffmpegPath, good.ffmpegPath)
  assert.equal(status.ffprobePath, good.ffprobePath)
  // A later valid replacement is accepted and swaps the file contents.
  const second = await writeExecutables(join(rootDir, 'second-bin'))
  status = await manager.select({ ffmpegPath: second.dir })
  assert.equal(status.source, 'chosen')
  assert.equal(status.ffmpegPath, second.ffmpegPath)
  assert.notEqual(await readFile(join(dataDir, 'tools.json'), 'utf8'), savedBefore)
})

test('clearSelection is idempotent, removes corrupt state, and never deletes managed files', async () => {
  const rootDir = await freshDir('clear')
  const dataDir = join(rootDir, 'data')
  const good = await writeExecutables(join(rootDir, 'good-bin'))
  const managed = await seedManaged(dataDir)
  const manager = managerAt(dataDir)
  let status = await manager.select({ ffmpegPath: good.dir })
  assert.equal(status.source, 'chosen')
  status = await manager.clearSelection()
  assert.equal(status.chosenPath, null)
  assert.equal(status.source, 'managed')
  assert.equal(status.managedAvailable, true)
  assert.equal(await stat(join(dataDir, 'tools.json')).catch(() => null), null)
  status = await manager.clearSelection()
  assert.equal(status.source, 'managed')
  assert.equal(await readFile(managed.ffmpegPath, 'utf8'), 'previous-ffmpeg')
  assert.equal(await readFile(managed.ffprobePath, 'utf8'), 'previous-ffprobe')
  // A corrupted tools.json is ignored by status and removed by clear.
  await writeFile(join(dataDir, 'tools.json'), '{not json')
  status = await manager.status()
  assert.equal(status.chosenPath, null)
  assert.equal(status.source, 'managed')
  status = await manager.clearSelection()
  assert.equal(status.source, 'managed')
  assert.equal(await stat(join(dataDir, 'tools.json')).catch(() => null), null)
  // A selected path whose executables disappeared falls through to managed.
  const ephemeral = await writeExecutables(join(rootDir, 'ephemeral-bin'))
  status = await manager.select({ ffmpegPath: ephemeral.dir })
  assert.equal(status.source, 'chosen')
  await rm(ephemeral.dir, { recursive: true, force: true })
  status = await manager.status()
  assert.equal(status.source, 'managed')
  assert.equal(status.chosenPath, ephemeral.ffmpegPath)
  status = await manager.clearSelection()
  assert.equal(status.source, 'managed')
})

test('install downloads the pinned provider, publishes atomically, and resolves as managed', async () => {
  const rootDir = await freshDir('install-success')
  const dataDir = join(rootDir, 'data')
  const { deps, calls } = installDeps()
  const manager = managerAt(dataDir, { ...deps })
  let status = await manager.status()
  assert.equal(status.available, false)
  assert.equal(status.canInstall, true)
  assert.equal(status.managedAvailable, false)
  assert.equal(status.reason, null)
  assert.equal(status.installLabel, FFMPEG_WINDOWS_PROVIDER.installLabel)
  status = await manager.install()
  assert.equal(status.available, true)
  assert.equal(status.source, 'managed')
  assert.equal(status.managedAvailable, true)
  assert.equal(status.chosenPath, null)
  const binDir = join(dataDir, 'tools', 'ffmpeg', FFMPEG_WINDOWS_PROVIDER.versionDir, 'bin')
  assert.equal(status.ffmpegPath, join(binDir, 'ffmpeg.exe'))
  assert.equal(status.ffprobePath, join(binDir, 'ffprobe.exe'))
  assert.equal(calls.download, 1)
  assert.equal(calls.hash, 1)
  assert.equal(calls.extract, 1)
  assert.deepEqual(calls.urls, [FFMPEG_WINDOWS_PROVIDER.url])
  assert.ok(calls.destinations[0].startsWith(join(dataDir, 'tools', 'ffmpeg')))
  assert.equal(await readFile(status.ffmpegPath, 'utf8'), 'installed-ffmpeg')
  assert.equal(await readFile(status.ffprobePath, 'utf8'), 'installed-ffprobe')
  assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
  assert.equal(await stat(join(dataDir, 'tools.json')).catch(() => null), null)
  // A fresh lifetime (new manager) discovers the verified managed install from disk.
  const reloaded = managerAt(dataDir)
  status = await reloaded.status()
  assert.equal(status.source, 'managed')
  assert.equal(status.ffmpegPath, join(binDir, 'ffmpeg.exe'))
  assert.equal(status.managedAvailable, true)
  // A second install replaces the previous managed version and cleans its backup.
  const second = installDeps({ binaries: { ffmpeg: 'second-ffmpeg', ffprobe: 'second-ffprobe' } })
  const replacement = managerAt(dataDir, { ...second.deps })
  status = await replacement.install()
  assert.equal(status.source, 'managed')
  assert.equal(await readFile(status.ffmpegPath, 'utf8'), 'second-ffmpeg')
  assert.equal(await readFile(status.ffprobePath, 'utf8'), 'second-ffprobe')
  assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
  assert.equal(second.calls.download, 1)
  assert.equal(second.calls.hash, 1)
  assert.equal(second.calls.extract, 1)
})

test('install rejects a checksum mismatch before extraction and preserves the previous install', async () => {
  const rootDir = await freshDir('install-hash')
  const dataDir = join(rootDir, 'data')
  const previous = await seedManaged(dataDir)
  let extractCalled = false
  const { deps, calls } = installDeps({ hashFile: () => '0'.repeat(64), extract: async () => { extractCalled = true } })
  const manager = managerAt(dataDir, { ...deps })
  await assert.rejects(() => manager.install(), error => error instanceof AmbienceError && error.code === 'tool-checksum-mismatch' && error.status === 422)
  assert.equal(extractCalled, false)
  assert.equal(calls.download, 1)
  assert.equal(calls.hash, 1)
  assert.equal(calls.extract, 0)
  assert.equal(await readFile(previous.ffmpegPath, 'utf8'), 'previous-ffmpeg')
  assert.equal(await readFile(previous.ffprobePath, 'utf8'), 'previous-ffprobe')
  assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
  const status = await manager.status()
  assert.equal(status.source, 'managed')
  assert.equal(status.managedAvailable, true)
  assert.equal(status.ffmpegPath, previous.ffmpegPath)
})

test('install maps download failures to tool-download-failed and preserves previous tools', async () => {
  const rootDir = await freshDir('install-download')
  const dataDir = join(rootDir, 'data')
  const previous = await seedManaged(dataDir)
  let variant = installDeps({ download: async () => { throw new Error('simulated socket hang up') } })
  let manager = managerAt(dataDir, { ...variant.deps })
  await assert.rejects(() => manager.install(), error => error.code === 'tool-download-failed' && error.status === 502)
  assert.equal(variant.calls.hash, 0)
  assert.equal(variant.calls.extract, 0)
  assert.equal(await readFile(previous.ffmpegPath, 'utf8'), 'previous-ffmpeg')
  assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
  // A transport that resolves without producing an archive is also a download failure.
  variant = installDeps({ download: async () => ({ bytes: 0 }) })
  manager = managerAt(dataDir, { ...variant.deps })
  await assert.rejects(() => manager.install(), error => error.code === 'tool-download-failed' && error.status === 502)
  assert.equal(variant.calls.hash, 0)
  assert.equal(variant.calls.extract, 0)
  assert.equal(await readFile(previous.ffmpegPath, 'utf8'), 'previous-ffmpeg')
  assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
  const status = await manager.status()
  assert.equal(status.source, 'managed')
  assert.equal(status.ffmpegPath, previous.ffmpegPath)
})

test('install maps bad archives and unusable extracted binaries to tool-archive-invalid', async () => {
  const rootDir = await freshDir('install-archive')
  const dataDir = join(rootDir, 'data')
  const previous = await seedManaged(dataDir)
  const ffmpegRoot = join(dataDir, 'tools', 'ffmpeg')
  const targetDir = join(ffmpegRoot, FFMPEG_WINDOWS_PROVIDER.versionDir)
  const assertPreserved = async manager => {
    assert.equal(await readFile(previous.ffmpegPath, 'utf8'), 'previous-ffmpeg')
    assert.equal(await readFile(previous.ffprobePath, 'utf8'), 'previous-ffprobe')
    assert.deepEqual(await readdir(ffmpegRoot), [FFMPEG_WINDOWS_PROVIDER.versionDir])
    const status = await manager.status()
    assert.equal(status.source, 'managed')
    assert.equal(status.ffmpegPath, previous.ffmpegPath)
  }
  // The extractor throws, as for a corrupt zip.
  let variant = installDeps({ extract: async () => { throw new Error('simulated corrupt zip') } })
  let manager = managerAt(dataDir, { ...variant.deps })
  await assert.rejects(() => manager.install(), error => error.code === 'tool-archive-invalid' && error.status === 422)
  assert.equal(variant.calls.hash, 1)
  assert.equal(variant.calls.extract, 1)
  await assertPreserved(manager)
  // Extraction succeeds but yields only ffmpeg.
  variant = installDeps({ extract: async ({ destinationDir }) => { await writeExtracted(destinationDir, { ffprobe: null }) } })
  manager = managerAt(dataDir, { ...variant.deps })
  await assert.rejects(() => manager.install(), error => error.code === 'tool-archive-invalid' && error.status === 422)
  assert.equal(variant.calls.extract, 1)
  await assertPreserved(manager)
  // Both files exist but the -version probe rejects the staged binaries.
  const previousOnlyProbe = async (file, kind) => file.startsWith(targetDir) ? { ok: true, version: 'previous' } : { ok: false, reason: 'simulated-invalid-binary' }
  variant = installDeps()
  manager = managerAt(dataDir, { ...variant.deps, probe: previousOnlyProbe })
  await assert.rejects(() => manager.install(), error => error.code === 'tool-archive-invalid' && error.status === 422)
  assert.equal(variant.calls.extract, 1)
  await assertPreserved(manager)
})

test('install rolls back a previous version when publishing the new one fails', async () => {
  const rootDir = await freshDir('install-publish')
  const dataDir = join(rootDir, 'data')
  const previous = await seedManaged(dataDir)
  const ffmpegRoot = join(dataDir, 'tools', 'ffmpeg')
  const targetDir = join(ffmpegRoot, FFMPEG_WINDOWS_PROVIDER.versionDir)
  let injected = false
  const renameWithFailure = async (from, to) => {
    if (!injected && from.endsWith('package') && to === targetDir) {
      injected = true
      const error = new Error('simulated non-transient publish failure')
      error.code = 'EINVAL'
      throw error
    }
    return rename(from, to)
  }
  const { deps, calls } = installDeps({ binaries: { ffmpeg: 'new-ffmpeg', ffprobe: 'new-ffprobe' } })
  const manager = managerAt(dataDir, { ...deps, rename: renameWithFailure })
  await assert.rejects(() => manager.install(), error => error.code === 'tool-install-failed' && error.status === 500)
  assert.equal(injected, true)
  assert.equal(calls.extract, 1)
  assert.equal(await readFile(previous.ffmpegPath, 'utf8'), 'previous-ffmpeg')
  assert.equal(await readFile(previous.ffprobePath, 'utf8'), 'previous-ffprobe')
  assert.deepEqual(await readdir(ffmpegRoot), [FFMPEG_WINDOWS_PROVIDER.versionDir])
  const status = await manager.status()
  assert.equal(status.source, 'managed')
  assert.equal(status.ffmpegPath, previous.ffmpegPath)
  assert.equal(status.managedAvailable, true)
})

test('concurrent installs return tool-install-busy while status stays responsive, then a retry succeeds', async () => {
  const rootDir = await freshDir('install-busy')
  const dataDir = join(rootDir, 'data')
  let releaseDownload
  let markDownloadStarted
  const downloadStarted = new Promise(resolve => { markDownloadStarted = resolve })
  const downloadGate = new Promise(resolve => { releaseDownload = resolve })
  const { deps, calls } = installDeps({
    download: async ({ destination }) => {
      await writeFile(destination, 'busy-archive')
      markDownloadStarted()
      await downloadGate
      return { bytes: 12, url: FFMPEG_WINDOWS_PROVIDER.url }
    },
  })
  const manager = managerAt(dataDir, { ...deps })
  const first = manager.install()
  await downloadStarted
  try {
    const second = await manager.install().then(() => null, error => error)
    assert.ok(second instanceof AmbienceError)
    assert.equal(second.code, 'tool-install-busy')
    assert.equal(second.status, 409)
    assert.equal(calls.download, 1)
    const status = await manager.status()
    assert.equal(status.available, false)
    assert.equal(status.source, null)
    assert.equal(status.managedAvailable, false)
  } finally { releaseDownload() }
  const result = await first
  assert.equal(result.source, 'managed')
  assert.equal(result.available, true)
  assert.equal(calls.download, 1)
  assert.equal(calls.hash, 1)
  assert.equal(calls.extract, 1)
  // The busy flag is cleared once the install settles, so a later install is allowed.
  const retry = await manager.install()
  assert.equal(retry.source, 'managed')
  assert.equal(calls.download, 2)
  assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
})

test('platform and downloader availability govern one-click install without breaking discovery', async () => {
  const rootDir = await freshDir('install-availability')
  const dataDir = join(rootDir, 'data')
  const discTools = await writeExecutables(join(rootDir, 'disc-bin'))
  let downloadCalls = 0
  const downloadSpy = async () => { downloadCalls += 1; throw new Error('must not run') }
  const linux = createMediaToolsManager({
    dataDir, env: quietEnv(),
    discover: async () => ({ ffmpegPath: discTools.ffmpegPath, ffprobePath: discTools.ffprobePath }),
    probe: okProbe, platform: 'linux', arch: 'x64', download: downloadSpy,
  })
  let status = await linux.status()
  assert.equal(status.available, true)
  assert.equal(status.source, 'discovered')
  assert.equal(status.canInstall, false)
  assert.equal(status.platform, 'linux')
  assert.equal(status.reason, 'unsupported-platform')
  assert.equal(status.installLabel, null)
  await assert.rejects(() => linux.install(), error => error instanceof AmbienceError && error.code === 'tool-install-unavailable' && error.status === 501)
  assert.equal(downloadCalls, 0)
  const arm = managerAt(dataDir, { platform: 'win32', arch: 'arm64' })
  status = await arm.status()
  assert.equal(status.available, false)
  assert.equal(status.canInstall, false)
  assert.equal(status.reason, 'unsupported-platform')
  assert.equal(status.installLabel, null)
  assert.equal(status.arch, 'arm64')
  await assert.rejects(() => arm.install(), error => error.code === 'tool-install-unavailable' && error.status === 501)
  const noDownload = managerAt(dataDir, { download: null })
  status = await noDownload.status()
  assert.equal(status.available, false)
  assert.equal(status.canInstall, false)
  assert.equal(status.reason, 'download-unavailable')
  assert.equal(status.installLabel, null)
  await assert.rejects(() => noDownload.install(), error => error.code === 'tool-install-unavailable' && error.status === 400)
})

test('the default -version probe rejects non-executables with direct argv only', async () => {
  const dir = await freshDir('probe-bogus')
  const bogus = join(dir, 'ffmpeg.exe')
  await writeFile(bogus, 'this is not an executable')
  const result = await probeMediaExecutable(bogus, 'ffmpeg', { timeoutMs: 5000 })
  assert.equal(result.ok, false)
  const missing = await probeMediaExecutable(join(dir, 'missing', 'ffmpeg.exe'), 'ffmpeg', { timeoutMs: 5000 })
  assert.equal(missing.ok, false)
})

test('the default bsdtar extractor rejects a corrupt archive without writing binaries', { skip: process.platform !== 'win32' }, async () => {
  const dir = await freshDir('extract-corrupt')
  const archivePath = join(dir, 'bad.zip')
  await writeFile(archivePath, 'this is not a zip archive')
  const destinationDir = join(dir, 'out')
  await assert.rejects(() => extractFfmpegArchive({ archivePath, destinationDir }), error => error instanceof AmbienceError && error.code === 'tool-archive-invalid' && error.status === 422)
  assert.equal(await stat(destinationDir).catch(() => null), null)
  assert.deepEqual(await readdir(dir), ['bad.zip'])
})

const realTools = resolveMediaTools()
const hasRealFfmpeg = Boolean(realTools.ffmpegPath && realTools.ffprobePath)

test('the default probe accepts real ffmpeg/ffprobe and distinguishes them', { skip: !hasRealFfmpeg }, async () => {
  const ffmpeg = await probeMediaExecutable(realTools.ffmpegPath, 'ffmpeg')
  assert.equal(ffmpeg.ok, true)
  assert.match(ffmpeg.version, /^\d+(?:\.\d+)+/)
  const ffprobe = await probeMediaExecutable(realTools.ffprobePath, 'ffprobe')
  assert.equal(ffprobe.ok, true)
  assert.match(ffprobe.version, /^\d+(?:\.\d+)+/)
  const wrongKind = await probeMediaExecutable(realTools.ffmpegPath, 'ffprobe')
  assert.equal(wrongKind.ok, false, 'ffmpeg must not pass as ffprobe')
})

test('the library resolves tools per upload and uploads after a provider install completes', { skip: !hasRealFfmpeg || process.platform !== 'win32' || process.arch !== 'x64' }, async () => {
  const rootDir = await freshDir('library-real')
  const dataDir = join(rootDir, 'data')
  const archive = 'fake-provider-archive-for-local-copy'
  const manager = createMediaToolsManager({
    dataDir,
    env: quietEnv(),
    discover: noDiscovery,
    download: async ({ destination }) => { await writeFile(destination, archive); return { bytes: archive.length } },
    hashFile: async () => FFMPEG_WINDOWS_PROVIDER.sha256,
    extract: async ({ destinationDir }) => {
      await mkdir(destinationDir, { recursive: true })
      await copyFile(realTools.ffmpegPath, join(destinationDir, FFMPEG_WINDOWS_PROVIDER.binaries.ffmpeg))
      await copyFile(realTools.ffprobePath, join(destinationDir, FFMPEG_WINDOWS_PROVIDER.binaries.ffprobe))
    },
    platform: process.platform,
    arch: process.arch,
  })
  const store = createAmbienceLibrary({ packageRoot: join(root, '..'), bundledAssetsDir: assets, dataDir, toolsManager: manager })
  const image = await readFile(join(assets, 'poster.webp'))
  let status = await manager.status()
  assert.equal(status.available, false)
  assert.equal(status.canInstall, true)
  await assert.rejects(() => store.upload(requestFor(image), 'before-install.webp', 'image'), error => error.code === 'ffmpeg-unavailable' && error.status === 503)
  assert.equal((await store.library()).entries.length, 1)
  status = await manager.install()
  assert.equal(status.source, 'managed')
  assert.equal(status.available, true)
  const expectedBin = join(dataDir, 'tools', 'ffmpeg', FFMPEG_WINDOWS_PROVIDER.versionDir, 'bin')
  assert.equal(status.ffmpegPath, join(expectedBin, 'ffmpeg.exe'))
  assert.equal(status.ffprobePath, join(expectedBin, 'ffprobe.exe'))
  const entry = await store.upload(requestFor(image), 'After install.webp', 'image')
  assert.equal(entry.kind, 'image')
  assert.equal(entry.name, 'After install')
  assert.equal(entry.width, 1920)
  assert.equal(entry.height, 1080)
  const manifest = await store.manifest()
  assert.equal(manifest.mode, 'image')
  assert.equal(manifest.activeId, entry.id)
  assert.equal((await store.library()).entries.length, 2)
  const posterPath = await store.getActiveAsset('poster.webp')
  assert.ok(posterPath.startsWith(join(dataDir, 'items', entry.id)))
  assert.ok((await stat(posterPath)).size > 0)
})
