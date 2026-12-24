import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../index.js'

const root = dirname(fileURLToPath(import.meta.url))
const dataDir = await mkdtemp(join(tmpdir(), 'dsh-terminal-ambience-api-'))
process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR = dataDir
test.after(async () => { await rm(dataDir, { recursive: true, force: true }) })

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

test('library API manages a real image upload, selection, active media, and deletion', async () => {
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
