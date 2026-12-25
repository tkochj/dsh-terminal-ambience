import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { apply, inject } from '../index.js'
import { FFMPEG_WINDOWS_PROVIDER } from '../media-tools.js'

const root = dirname(fileURLToPath(import.meta.url))
const assets = join(root, '..', 'assets')

const testDataDir = await mkdtemp(join(tmpdir(), 'dsh-terminal-beautify-host-'))
process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR = testDataDir
test.after(async () => { await rm(testDataDir, { recursive: true, force: true }) })

function extractRoutes() {
  const routes = []
  const ctx = {
    effect(factory) { this.disposer = factory() },
    webServer: { register(value) { routes.push(value); return () => {} } },
  }
  apply(ctx)
  return { routes, ctx }
}

function extractRoute() {
  const { routes, ctx } = extractRoutes()
  return { route: routes.find(item => item.path === '/terminal-ambience/media'), routes: routes.map(item => item.path), ctx }
}

function listen(handler) {
  const server = createServer(handler)
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => {
    const { port } = server.address()
    resolve({ base: `http://127.0.0.1:${port}`, close: () => new Promise(done => server.close(done)) })
  }))
}

test('declares the WebServer capability and registers authenticated media + library routes', () => {
  assert.deepEqual(inject, ['webServer'])
  const { route, routes, ctx } = extractRoute()
  assert.deepEqual(routes.sort(), ['/terminal-ambience/api', '/terminal-ambience/media'])
  assert.equal(route.kind, 'prefix')
  assert.equal(route.path, '/terminal-ambience/media')
  assert.equal(route.auth, undefined, 'default required auth must be inherited')
  assert.equal(typeof route.handler, 'function')
  assert.equal(typeof ctx.disposer, 'function')
})

test('serves the full MP4 with media and immutable range headers', async () => {
  const { route } = extractRoute()
  const { base, close } = await listen(route.handler)
  try {
    const response = await fetch(`${base}/terminal-ambience/media/ambience.mp4?v=1`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'video/mp4')
    assert.equal(response.headers.get('accept-ranges'), 'bytes')
    assert.match(response.headers.get('cache-control'), /private, max-age=31536000, immutable/)
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin')
    const body = Buffer.from(await response.arrayBuffer())
    assert.equal(body.length, Number(response.headers.get('content-length')))
    const expected = await readFile(join(assets, 'ambience.mp4'))
    assert.equal(createHash('sha256').update(body).digest('hex'), createHash('sha256').update(expected).digest('hex'))
  } finally { await close() }
})

test('serves the poster as WebP and honours HEAD', async () => {
  const { route } = extractRoute()
  const { base, close } = await listen(route.handler)
  try {
    const poster = await fetch(`${base}/terminal-ambience/media/poster.webp?v=1`)
    assert.equal(poster.status, 200)
    assert.equal(poster.headers.get('content-type'), 'image/webp')
    const bytes = Buffer.from(await poster.arrayBuffer())
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF')
    const head = await fetch(`${base}/terminal-ambience/media/ambience.mp4`, { method: 'HEAD' })
    assert.equal(head.status, 200)
    assert.equal(head.headers.get('content-length'), String((await readFile(join(assets, 'ambience.mp4'))).length))
    assert.equal((await head.arrayBuffer()).byteLength, 0)
  } finally { await close() }
})

test('publishes a no-store manifest with versioned assets and video mode', async () => {
  const { route } = extractRoute()
  const { base, close } = await listen(route.handler)
  try {
    const response = await fetch(`${base}/terminal-ambience/media/manifest.json`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const manifest = await response.json()
    assert.equal(manifest.mode, 'video')
    assert.equal(typeof manifest.video, 'string')
    assert.equal(typeof manifest.poster, 'string')
    assert.ok(manifest.video.length > 0 && manifest.poster.length > 0)
    const head = await fetch(`${base}/terminal-ambience/media/manifest.json`, { method: 'HEAD' })
    assert.equal(head.status, 200)
    assert.equal((await head.arrayBuffer()).byteLength, 0)
    assert.equal((await fetch(`${base}/terminal-ambience/media/manifest.json`, { method: 'POST' })).status, 405)
  } finally { await close() } 
})

test('backdrop pixels are square so browsers display the composite at its 16:9 canvas aspect', async () => {
  const bytes = await readFile(join(assets, 'ambience.mp4'))
  const index = bytes.indexOf(Buffer.from('pasp'))
  assert.ok(index > 0, 'MP4 must carry an explicit pixel aspect ratio box')
  assert.equal(bytes.readUInt32BE(index + 4), 1, 'hSpacing')
  assert.equal(bytes.readUInt32BE(index + 8), 1, 'vSpacing')
})

test('answers single byte ranges for seeking and looping', async () => {
  const { route } = extractRoute()
  const { base, close } = await listen(route.handler)
  try {
    const expected = await readFile(join(assets, 'ambience.mp4'))
    const first = await fetch(`${base}/terminal-ambience/media/ambience.mp4`, { headers: { Range: 'bytes=0-1023' } })
    assert.equal(first.status, 206)
    assert.equal(first.headers.get('content-range'), `bytes 0-1023/${expected.length}`)
    assert.equal(first.headers.get('content-length'), '1024')
    assert.deepEqual(Buffer.from(await first.arrayBuffer()), expected.subarray(0, 1024))
    const tail = await fetch(`${base}/terminal-ambience/media/ambience.mp4`, { headers: { Range: 'bytes=-100' } })
    assert.equal(tail.status, 206)
    assert.equal(tail.headers.get('content-range'), `bytes ${expected.length - 100}-${expected.length - 1}/${expected.length}`)
    assert.deepEqual(Buffer.from(await tail.arrayBuffer()), expected.subarray(expected.length - 100))
    const rest = await fetch(`${base}/terminal-ambience/media/ambience.mp4`, { headers: { Range: `bytes=100-` } })
    assert.equal(rest.status, 206)
    assert.equal(rest.headers.get('content-length'), String(expected.length - 100))
    assert.deepEqual(Buffer.from(await rest.arrayBuffer()), expected.subarray(100))
  } finally { await close() }
})

test('rejects bad ranges, unknown assets, traversal, and write methods', async () => {
  const { route } = extractRoute()
  const { base, close } = await listen(route.handler)
  try {
    const bad = await fetch(`${base}/terminal-ambience/media/ambience.mp4`, { headers: { Range: 'bytes=999999999-' } })
    assert.equal(bad.status, 416)
    const expectedSize = (await readFile(join(assets, 'ambience.mp4'))).length
    assert.equal(bad.headers.get('content-range'), `bytes */${expectedSize}`)
    const missing = await fetch(`${base}/terminal-ambience/media/nope.mp4`)
    assert.equal(missing.status, 404); await missing.arrayBuffer()
    const traversal = await fetch(`${base}/terminal-ambience/media/..%2Findex.js`)
    assert.equal(traversal.status, 404); await traversal.arrayBuffer()
    const post = await fetch(`${base}/terminal-ambience/media/ambience.mp4`, { method: 'POST' })
    assert.equal(post.status, 405); await post.arrayBuffer()
  } finally { await close() }
})

test('the API prefix exposes media-tools status without downloading or writing state', async () => {
  const { routes } = extractRoutes()
  const api = routes.find(item => item.path === '/terminal-ambience/api')
  assert.equal(typeof api.handler, 'function')
  const { base, close } = await listen(api.handler)
  try {
    const response = await fetch(`${base}/terminal-ambience/api/tools`)
    assert.equal(response.status, 200)
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8')
    assert.equal(response.headers.get('cache-control'), 'no-store')
    const body = await response.json()
    assert.deepEqual(Object.keys(body), ['tools'])
    const tools = body.tools
    assert.deepEqual(Object.keys(tools).sort(), [
      'arch', 'available', 'canInstall', 'chosenPath', 'ffmpegPath', 'ffprobePath', 'installLabel', 'managedAvailable', 'platform', 'reason', 'source',
    ])
    const supported = process.platform === 'win32' && process.arch === 'x64'
    assert.equal(tools.platform, process.platform)
    assert.equal(tools.arch, process.arch)
    assert.equal(tools.canInstall, supported)
    assert.equal(tools.reason, supported ? null : 'unsupported-platform')
    assert.equal(tools.installLabel, supported ? FFMPEG_WINDOWS_PROVIDER.installLabel : null)
    assert.equal(tools.chosenPath, null)
    assert.equal(tools.managedAvailable, false)
    assert.equal(typeof tools.available, 'boolean')
    // A read-only status request never creates selection state or a tools directory.
    const entries = await readdir(testDataDir).catch(() => [])
    assert.equal(entries.includes('tools.json'), false)
    assert.equal(entries.includes('tools'), false)
    const wrongMethod = await fetch(`${base}/terminal-ambience/api/tools`, { method: 'POST' })
    assert.equal(wrongMethod.status, 405)
    assert.equal(wrongMethod.headers.get('allow'), 'GET')
    assert.equal((await wrongMethod.json()).error.code, 'method-not-allowed')
    const library = await fetch(`${base}/terminal-ambience/api/library`)
    assert.equal(library.status, 200)
    assert.equal((await library.json()).library.activeId, 'builtin-miku')
  } finally { await close() }
})
