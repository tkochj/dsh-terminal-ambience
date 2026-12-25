import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply, createAmbienceHost } from '../index.js'
import { FFMPEG_WINDOWS_PROVIDER, createMediaToolsManager, resolveMediaTools } from '../media-tools.js'

const root = dirname(fileURLToPath(import.meta.url))
const dataDir = await mkdtemp(join(tmpdir(), 'dsh-terminal-beautify-api-'))
process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR = dataDir
test.after(async () => { await rm(dataDir, { recursive: true, force: true }) })

// Real transcodes are integration tests: skip them when no FFmpeg/FFprobe pair
// can be discovered on this machine (CI or a clean desktop profile).
const realHttpTools = resolveMediaTools()
const hasRealHttpFfmpeg = Boolean(realHttpTools.ffmpegPath && realHttpTools.ffprobePath)

function registerRoutes() {
  const routes = []
  apply({ effect(factory) { factory() }, webServer: { register(route) { routes.push(route); return () => {} } } })
  return routes
}

function dispatch(routes) {
  return (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    const route = routes.filter(item => path === item.path || path.startsWith(item.path + '/')).sort((a, b) => b.path.length - a.path.length)[0]
    if (!route) { res.writeHead(404); res.end(); return }
    Promise.resolve(route.handler(req, res, undefined)).catch(error => { res.writeHead(500); res.end(String(error)) })
  }
}

test('library API manages a real image upload, selection, active media, and deletion', { skip: !hasRealHttpFfmpeg }, async () => {
  const routes = registerRoutes()
  assert.deepEqual(routes.map(item => item.path).sort(), ['/terminal-ambience/api', '/terminal-ambience/media'])
  const server = createServer(dispatch(routes))
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${server.address().port}`
  try {
    const libResponse = await fetch(`${origin}/terminal-ambience/api/library`)
    assert.equal(libResponse.status, 200)
    assert.equal(libResponse.headers.get('cache-control'), 'no-store')
    assert.equal(libResponse.headers.get('x-content-type-options'), 'nosniff')
    const initial = await libResponse.json()
    assert.equal(initial.manifest.mode, 'video')
    assert.equal(initial.manifest.sourceAspect, 1.7778)
    assert.equal(initial.library.activeId, 'builtin-miku')
    assert.equal(initial.library.entries.length, 1)
    assert.equal(initial.limits.canvasWidth, 1920)
    assert.equal(initial.limits.canvasHeight, 1080)
    assert.ok(initial.limits.maxUploadMB > 0)

    const bytes = await readFile(join(root, '..', 'assets', 'poster.webp'))
    const upload = await fetch(`${origin}/terminal-ambience/api/upload?filename=${encodeURIComponent('海边 相机.webp')}&kind=image`, { method: 'POST', headers: { 'content-type': 'image/webp' }, body: bytes })
    assert.equal(upload.status, 201)
    const added = await upload.json()
    assert.equal(added.entry.kind, 'image')
    assert.equal(added.entry.name, '海边 相机')
    assert.equal(added.entry.origin, 'custom')
    assert.equal(added.library.entries.length, 2)
    assert.equal(added.library.activeId, added.entry.id)
    assert.equal(added.manifest.mode, 'image')
    assert.equal(added.manifest.video, null)
    assert.equal(added.manifest.sourceAspect, 1.7778)
    const customId = added.entry.id

    const poster = await fetch(`${origin}/terminal-ambience/media/poster.webp?v=${added.manifest.poster}`)
    assert.equal(poster.status, 200)
    assert.equal(poster.headers.get('content-type'), 'image/webp')
    assert.equal(Buffer.from(await poster.arrayBuffer()).subarray(8, 12).toString('ascii'), 'WEBP')
    const noVideo = await fetch(`${origin}/terminal-ambience/media/ambience.mp4`)
    assert.equal(noVideo.status, 404); await noVideo.arrayBuffer()
    const thumb = await fetch(origin + added.entry.posterUrl)
    assert.equal(thumb.status, 200)
    assert.equal(thumb.headers.get('content-type'), 'image/webp')
    assert.ok((await thumb.arrayBuffer()).byteLength > 0)

    const select = await fetch(`${origin}/terminal-ambience/api/select`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: 'builtin-miku' }) })
    assert.equal(select.status, 200)
    const selected = await select.json()
    assert.equal(selected.manifest.mode, 'video')
    assert.equal(selected.library.activeId, 'builtin-miku')
    const video = await fetch(`${origin}/terminal-ambience/media/ambience.mp4`, { method: 'HEAD' })
    assert.equal(video.status, 200)

    const remove = await fetch(`${origin}/terminal-ambience/api/delete?id=${encodeURIComponent(customId)}`, { method: 'DELETE' })
    assert.equal(remove.status, 200)
    const removed = await remove.json()
    assert.equal(removed.library.entries.length, 1)
    assert.equal(await fetch(origin + added.entry.posterUrl).then(response => { response.body?.cancel(); return response.status }), 404)

    const protectedDelete = await fetch(`${origin}/terminal-ambience/api/delete?id=builtin-miku`, { method: 'DELETE' })
    assert.equal(protectedDelete.status, 400)
    assert.equal((await protectedDelete.json()).error.code, 'builtin-protected')
    const unsupported = await fetch(`${origin}/terminal-ambience/api/upload?filename=notes.txt`, { method: 'POST', body: 'text' })
    assert.equal(unsupported.status, 415)
    assert.equal((await unsupported.json()).error.code, 'unsupported-file')
    const badJson = await fetch(`${origin}/terminal-ambience/api/select`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
    assert.equal(badJson.status, 400)
    assert.equal((await badJson.json()).error.code, 'invalid-json')
    const wrongMethod = await fetch(`${origin}/terminal-ambience/api/library`, { method: 'POST' })
    assert.equal(wrongMethod.status, 405); await wrongMethod.arrayBuffer()
    const unknown = await fetch(`${origin}/terminal-ambience/api/anything`) 
    assert.equal(unknown.status, 404); await unknown.arrayBuffer()
  } finally { await new Promise(resolve => server.close(resolve)) }
})

const toolsScratch = await mkdtemp(join(tmpdir(), 'dsh-terminal-beautify-api-tools-'))
test.after(async () => { await rm(toolsScratch, { recursive: true, force: true }) })

let toolsSequence = 0
async function freshToolsDir(label) {
  toolsSequence += 1
  const dir = join(toolsScratch, `${toolsSequence}-${label}`)
  await mkdir(dir, { recursive: true })
  return dir
}

const okHttpProbe = async (file, kind) => ({ ok: true, version: 'test' })

async function makeExecutables(dir) {
  await mkdir(dir, { recursive: true })
  const ffmpegPath = join(dir, 'ffmpeg.exe')
  const ffprobePath = join(dir, 'ffprobe.exe')
  await writeFile(ffmpegPath, 'api-ffmpeg-binary')
  await writeFile(ffprobePath, 'api-ffprobe-binary')
  return { dir, ffmpegPath, ffprobePath }
}

function quietToolsEnv() {
  return { PATH: '', DSH_TERMINAL_AMBIENCE_FFMPEG_DIR: join(toolsScratch, '__no_windows_root__') }
}

function quietManager(dataDir, options = {}) {
  return createMediaToolsManager({
    dataDir,
    env: quietToolsEnv(),
    discover: async () => ({ ffmpegPath: null, ffprobePath: null }),
    probe: okHttpProbe,
    platform: 'win32',
    arch: 'x64',
    ...options,
  })
}

async function serveHost(host, callback) {
  const server = createServer((req, res) => {
    const pathname = new URL(req.url ?? '/', 'http://terminal-ambience.invalid').pathname
    if (pathname.startsWith('/terminal-ambience/media')) { host.mediaHandler(req, res); return }
    host.apiHandler(req, res)
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${server.address().port}`
  try { return await callback(origin) } finally { await new Promise(resolve => server.close(resolve)) }
}

async function expectApiError(response, status, code) {
  assert.equal(response.status, status)
  assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8')
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const body = await response.json()
  assert.deepEqual(Object.keys(body), ['error'])
  assert.equal(body.error.code, code)
  assert.equal(typeof body.error.message, 'string')
  assert.ok(body.error.message.length > 0)
  return body
}

function installDepsForApi(options = {}) {
  const calls = { download: 0, hash: 0, extract: 0 }
  const deps = {
    download: async args => {
      calls.download += 1
      if (options.download) return options.download(args)
      await writeFile(args.destination, 'api-archive')
      return { bytes: 10, url: args.url }
    },
    hashFile: async () => {
      calls.hash += 1
      return options.hashFile ? options.hashFile() : FFMPEG_WINDOWS_PROVIDER.sha256
    },
    extract: async args => {
      calls.extract += 1
      if (options.extract) return options.extract(args)
      await mkdir(args.destinationDir, { recursive: true })
      await writeFile(join(args.destinationDir, 'ffmpeg.exe'), 'api-installed-ffmpeg')
      await writeFile(join(args.destinationDir, 'ffprobe.exe'), 'api-installed-ffprobe')
    },
  }
  return { deps, calls }
}

async function postInstallFailure(managerOptions, expectedStatus, expectedCode) {
  const dir = await freshToolsDir('install-error')
  const dataDir = join(dir, 'data')
  const manager = quietManager(dataDir, managerOptions)
  const host = createAmbienceHost({ dataDir, toolsManager: manager })
  await serveHost(host, async origin => {
    const response = await fetch(`${origin}/terminal-ambience/api/tools/install`, { method: 'POST' })
    await expectApiError(response, expectedStatus, expectedCode)
    assert.equal(await stat(join(dataDir, 'tools', 'ffmpeg', FFMPEG_WINDOWS_PROVIDER.versionDir)).catch(() => null), null)
    const leftovers = await readdir(join(dataDir, 'tools', 'ffmpeg')).catch(() => [])
    assert.deepEqual(leftovers.filter(name => name.startsWith('.')), [])
  })
}

test('tools API reports the stable status fields and enforces read and method limits without installing', async () => {
  const dir = await freshToolsDir('status')
  const dataDir = join(dir, 'data')
  let downloadCalls = 0
  const manager = quietManager(dataDir, { download: async () => { downloadCalls += 1; throw new Error('must not download') } })
  const host = createAmbienceHost({ dataDir, toolsManager: manager })
  await serveHost(host, async origin => {
    const base = `${origin}/terminal-ambience/api/tools`
    const response = await fetch(base)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin')
    const json = await response.json()
    assert.deepEqual(Object.keys(json), ['tools'])
    assert.deepEqual(json.tools, {
      available: false, ffmpegPath: null, ffprobePath: null, source: null, chosenPath: null,
      managedAvailable: false, canInstall: true, platform: 'win32', arch: 'x64', reason: null,
      installLabel: FFMPEG_WINDOWS_PROVIDER.installLabel,
    })
    assert.equal(downloadCalls, 0)
    const wrongPost = await fetch(base, { method: 'POST' })
    assert.equal(wrongPost.status, 405)
    assert.equal(wrongPost.headers.get('allow'), 'GET')
    const wrongPostBody = await wrongPost.json()
    assert.deepEqual(Object.keys(wrongPostBody), ['error'])
    assert.equal(wrongPostBody.error.code, 'method-not-allowed')
    assert.equal(typeof wrongPostBody.error.message, 'string')
    const wrongDelete = await fetch(base, { method: 'DELETE' })
    assert.equal(wrongDelete.status, 405)
    await wrongDelete.arrayBuffer()
    const installGet = await fetch(`${base}/install`)
    assert.equal(installGet.status, 405)
    assert.equal(installGet.headers.get('allow'), 'POST')
    assert.equal((await installGet.json()).error.code, 'method-not-allowed')
    const installPut = await fetch(`${base}/install`, { method: 'PUT' })
    assert.equal(installPut.status, 405)
    await installPut.arrayBuffer()
    const selectGet = await fetch(`${base}/select`)
    assert.equal(selectGet.status, 405)
    assert.equal(selectGet.headers.get('allow'), 'POST, DELETE')
    await selectGet.arrayBuffer()
    const selectPut = await fetch(`${base}/select`, { method: 'PUT' })
    assert.equal(selectPut.status, 405)
    await selectPut.arrayBuffer()
    await expectApiError(await fetch(`${base}/unknown`), 404, 'not-found')
    const unknownPost = await fetch(`${base}/unknown`, { method: 'POST' })
    assert.equal(unknownPost.status, 404)
    await unknownPost.arrayBuffer()
    // Clearing is allowed even with nothing saved; it resolves again without downloading.
    const clear = await fetch(`${base}/select`, { method: 'DELETE' })
    assert.equal(clear.status, 200)
    assert.equal((await clear.json()).tools.available, false)
    assert.equal(downloadCalls, 0)
    assert.deepEqual(await readdir(join(dataDir, 'tools')).catch(() => []), [])
  })
})

test('tools select HTTP validates, persists, keeps the old valid choice on errors, and clears', async () => {
  const dir = await freshToolsDir('select')
  const dataDir = join(dir, 'data')
  const pair = await makeExecutables(join(dir, 'Pair Dir (x86) & 测试'))
  const onlyFfmpegDir = join(dir, 'only-ffmpeg')
  await mkdir(onlyFfmpegDir, { recursive: true })
  await writeFile(join(onlyFfmpegDir, 'ffmpeg.exe'), 'only-ffmpeg-binary')
  const invalidDir = await makeExecutables(join(dir, 'invalid-bin'))
  const invalidPaths = new Set([join(invalidDir.dir, 'ffprobe.exe')])
  const probe = async (file, kind) => invalidPaths.has(file) ? { ok: false, reason: 'simulated-invalid' } : { ok: true, version: 'test' }
  const manager = quietManager(dataDir, { probe })
  const host = createAmbienceHost({ dataDir, toolsManager: manager })
  await serveHost(host, async origin => {
    const base = `${origin}/terminal-ambience/api`
    const postSelect = body => fetch(`${base}/tools/select`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    let response = await postSelect({ ffmpegPath: '"' + pair.dir + '"' })
    assert.equal(response.status, 200)
    let json = await response.json()
    assert.deepEqual(Object.keys(json), ['tools'])
    assert.equal(json.tools.available, true)
    assert.equal(json.tools.source, 'chosen')
    assert.equal(json.tools.ffmpegPath, pair.ffmpegPath)
    assert.equal(json.tools.ffprobePath, pair.ffprobePath)
    assert.equal(json.tools.chosenPath, pair.ffmpegPath)
    const savedBefore = await readFile(join(dataDir, 'tools.json'), 'utf8')
    const parsed = JSON.parse(savedBefore)
    assert.equal(parsed.ffmpegPath, pair.ffmpegPath)
    assert.equal(parsed.ffprobePath, null)
    response = await fetch(`${base}/tools`)
    assert.equal(response.status, 200)
    assert.deepEqual((await response.json()).tools, json.tools)
    await expectApiError(await postSelect({ ffmpegPath: '' }), 400, 'tool-path-invalid')
    await expectApiError(await postSelect({ ffmpegPath: pair.dir, ffprobePath: 42 }), 400, 'tool-path-invalid')
    response = await fetch(`${base}/tools/select`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{' })
    await expectApiError(response, 400, 'invalid-json')
    await expectApiError(await postSelect({ ffmpegPath: join(dir, 'does-not-exist', 'ffmpeg.exe') }), 404, 'tool-not-found')
    await expectApiError(await postSelect({ ffmpegPath: onlyFfmpegDir }), 422, 'tool-missing-ffprobe')
    await expectApiError(await postSelect({ ffmpegPath: invalidDir.dir }), 422, 'tool-invalid')
    await expectApiError(await postSelect({ ffmpegPath: pair.dir, ffprobePath: join(dir, 'missing-ffprobe', 'ffprobe.exe') }), 404, 'tool-not-found')
    // Nothing invalid replaced the persisted good selection.
    assert.equal(await readFile(join(dataDir, 'tools.json'), 'utf8'), savedBefore)
    response = await fetch(`${base}/tools`)
    json = await response.json()
    assert.equal(json.tools.source, 'chosen')
    assert.equal(json.tools.ffmpegPath, pair.ffmpegPath)
    assert.equal(json.tools.ffprobePath, pair.ffprobePath)
    // DELETE is idempotent, leaves no tools.json, and never deletes managed files.
    response = await fetch(`${base}/tools/select`, { method: 'DELETE' })
    assert.equal(response.status, 200)
    json = await response.json()
    assert.equal(json.tools.available, false)
    assert.equal(json.tools.source, null)
    assert.equal(json.tools.chosenPath, null)
    assert.equal(json.tools.managedAvailable, false)
    assert.equal(await stat(join(dataDir, 'tools.json')).catch(() => null), null)
    response = await fetch(`${base}/tools/select`, { method: 'DELETE' })
    assert.equal(response.status, 200)
    json = await response.json()
    assert.equal(json.tools.available, false)
    response = await fetch(`${base}/tools`)
    assert.equal((await response.json()).tools.available, false)
  })
})

test('tools install HTTP returns managed tools after success and 409 tool-install-busy for a concurrent call', async () => {
  const dir = await freshToolsDir('install-busy')
  const dataDir = join(dir, 'data')
  let releaseDownload
  let markDownloadStarted
  const downloadStarted = new Promise(resolve => { markDownloadStarted = resolve })
  const downloadGate = new Promise(resolve => { releaseDownload = resolve })
  const { deps, calls } = installDepsForApi({
    download: async ({ destination }) => {
      await writeFile(destination, 'gated-archive')
      markDownloadStarted()
      await downloadGate
      return { bytes: 12, url: FFMPEG_WINDOWS_PROVIDER.url }
    },
  })
  const manager = quietManager(dataDir, { ...deps })
  const host = createAmbienceHost({ dataDir, toolsManager: manager })
  await serveHost(host, async origin => {
    const base = `${origin}/terminal-ambience/api/tools`
    const first = fetch(`${base}/install`, { method: 'POST' }).then(async response => ({ status: response.status, json: await response.json() }))
    await downloadStarted
    try {
      const statusResponse = await fetch(base, { signal: AbortSignal.timeout(3000) })
      assert.equal(statusResponse.status, 200)
      const statusBody = await statusResponse.json()
      assert.equal(statusBody.tools.available, false)
      assert.equal(statusBody.tools.managedAvailable, false)
      const busy = await fetch(`${base}/install`, { method: 'POST' })
      assert.equal(busy.status, 409)
      assert.equal(busy.headers.get('cache-control'), 'no-store')
      const busyBody = await busy.json()
      assert.deepEqual(Object.keys(busyBody), ['error'])
      assert.equal(busyBody.error.code, 'tool-install-busy')
      assert.equal(typeof busyBody.error.message, 'string')
      assert.equal(calls.download, 1)
    } finally { releaseDownload() }
    const result = await first
    assert.equal(result.status, 200)
    assert.equal(result.json.tools.available, true)
    assert.equal(result.json.tools.source, 'managed')
    assert.equal(result.json.tools.managedAvailable, true)
    assert.equal(result.json.tools.chosenPath, null)
    const expectedBin = join(dataDir, 'tools', 'ffmpeg', FFMPEG_WINDOWS_PROVIDER.versionDir, 'bin')
    assert.equal(result.json.tools.ffmpegPath, join(expectedBin, 'ffmpeg.exe'))
    assert.equal(result.json.tools.ffprobePath, join(expectedBin, 'ffprobe.exe'))
    assert.equal(calls.download, 1)
    assert.equal(calls.hash, 1)
    assert.equal(calls.extract, 1)
    const after = await fetch(base)
    const afterBody = await after.json()
    assert.deepEqual(afterBody.tools, result.json.tools)
    assert.deepEqual(await readdir(join(dataDir, 'tools', 'ffmpeg')), [FFMPEG_WINDOWS_PROVIDER.versionDir])
    // A later install is allowed once the busy flag has been cleared.
    const again = await fetch(`${base}/install`, { method: 'POST' })
    assert.equal(again.status, 200)
    const againBody = await again.json()
    assert.equal(againBody.tools.source, 'managed')
    assert.equal(calls.download, 2)
  })
})

test('tools install HTTP errors use the existing envelope and map each failure class', async () => {
  await postInstallFailure({ platform: 'linux', arch: 'x64', download: async () => { throw new Error('must not run') } }, 501, 'tool-install-unavailable')
  await postInstallFailure({ download: null }, 400, 'tool-install-unavailable')
  let fixture = installDepsForApi({ download: async () => { throw new Error('simulated network failure') } })
  await postInstallFailure({ ...fixture.deps }, 502, 'tool-download-failed')
  assert.equal(fixture.calls.download, 1)
  assert.equal(fixture.calls.hash, 0)
  assert.equal(fixture.calls.extract, 0)
  fixture = installDepsForApi({ hashFile: () => 'f'.repeat(64) })
  await postInstallFailure({ ...fixture.deps }, 422, 'tool-checksum-mismatch')
  assert.equal(fixture.calls.hash, 1)
  assert.equal(fixture.calls.extract, 0)
  fixture = installDepsForApi({ extract: async () => { throw new Error('simulated corrupt archive') } })
  await postInstallFailure({ ...fixture.deps }, 422, 'tool-archive-invalid')
  assert.equal(fixture.calls.extract, 1)
  fixture = installDepsForApi()
  await postInstallFailure({
    ...fixture.deps,
    rename: async () => { const error = new Error('simulated publish failure'); error.code = 'EINVAL'; throw error },
  }, 500, 'tool-install-failed')
})

test('tools install HTTP enables a subsequent upload through the installed managed tools', { skip: !hasRealHttpFfmpeg || process.platform !== 'win32' || process.arch !== 'x64' }, async () => {
  const dir = await freshToolsDir('http-real')
  const dataDir = join(dir, 'data')
  const manager = createMediaToolsManager({
    dataDir,
    env: quietToolsEnv(),
    discover: async () => ({ ffmpegPath: null, ffprobePath: null }),
    platform: process.platform,
    arch: process.arch,
    download: async ({ destination }) => { await writeFile(destination, 'fake-real-archive'); return { bytes: 16 } },
    hashFile: async () => FFMPEG_WINDOWS_PROVIDER.sha256,
    extract: async ({ destinationDir }) => {
      await mkdir(destinationDir, { recursive: true })
      await copyFile(realHttpTools.ffmpegPath, join(destinationDir, 'ffmpeg.exe'))
      await copyFile(realHttpTools.ffprobePath, join(destinationDir, 'ffprobe.exe'))
    },
  })
  const host = createAmbienceHost({ dataDir, toolsManager: manager })
  await serveHost(host, async origin => {
    const base = `${origin}/terminal-ambience/api`
    const bytes = await readFile(join(root, '..', 'assets', 'poster.webp'))
    const before = await fetch(`${base}/upload?filename=before.webp&kind=image`, { method: 'POST', headers: { 'content-type': 'image/webp' }, body: bytes })
    assert.equal(before.status, 503)
    assert.equal((await before.json()).error.code, 'ffmpeg-unavailable')
    const statusBefore = await (await fetch(`${base}/tools`)).json()
    assert.equal(statusBefore.tools.available, false)
    assert.equal(statusBefore.tools.canInstall, true)
    const install = await fetch(`${base}/tools/install`, { method: 'POST' })
    assert.equal(install.status, 200)
    const installed = await install.json()
    assert.equal(installed.tools.available, true)
    assert.equal(installed.tools.source, 'managed')
    const expectedBin = join(dataDir, 'tools', 'ffmpeg', FFMPEG_WINDOWS_PROVIDER.versionDir, 'bin')
    assert.equal(installed.tools.ffmpegPath, join(expectedBin, 'ffmpeg.exe'))
    assert.equal(installed.tools.ffprobePath, join(expectedBin, 'ffprobe.exe'))
    const upload = await fetch(`${base}/upload?filename=${encodeURIComponent('After HTTP install.webp')}&kind=image`, { method: 'POST', headers: { 'content-type': 'image/webp' }, body: bytes })
    assert.equal(upload.status, 201)
    const added = await upload.json()
    assert.equal(added.entry.kind, 'image')
    assert.equal(added.entry.name, 'After HTTP install')
    assert.equal(added.library.entries.length, 2)
    assert.equal(added.manifest.mode, 'image')
    const poster = await fetch(origin + added.entry.posterUrl)
    assert.equal(poster.status, 200)
    assert.equal(poster.headers.get('content-type'), 'image/webp')
    assert.ok((await poster.arrayBuffer()).byteLength > 0)
    const statusAfter = await (await fetch(`${base}/tools`)).json()
    assert.equal(statusAfter.tools.source, 'managed')
    assert.equal(statusAfter.tools.ffmpegPath, installed.tools.ffmpegPath)
  })
})
