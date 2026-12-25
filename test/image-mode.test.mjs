import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtemp, mkdir, copyFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))

test('a poster-only install serves image mode and hides the video asset', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-terminal-beautify-image-'))
  try {
    await mkdir(join(dir, 'assets'))
    await copyFile(join(root, '..', 'index.js'), join(dir, 'index.js'))
    await copyFile(join(root, '..', 'media-library.js'), join(dir, 'media-library.js'))
    await copyFile(join(root, '..', 'media-tools.js'), join(dir, 'media-tools.js'))
    await copyFile(join(root, '..', 'assets', 'poster.webp'), join(dir, 'assets', 'poster.webp'))
    const isolated = await import(pathToFileURL(join(dir, 'index.js')).href)
    const routes = []
    const previous = process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR
    process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR = join(dir, 'data')
    try {
      isolated.apply({ effect(factory) { factory() }, webServer: { register(value) { routes.push(value); return () => {} } } })
    } finally {
      if (previous === undefined) delete process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR
      else process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR = previous
    }
    const media = routes.find(route => route.path === '/terminal-ambience/media')
    const server = createServer(media.handler)
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    try {
      const base = `http://127.0.0.1:${server.address().port}/terminal-ambience/media`
      const manifestResponse = await fetch(`${base}/manifest.json`)
      assert.equal(manifestResponse.status, 200)
      const manifest = await manifestResponse.json()
      assert.equal(manifest.mode, 'image')
      assert.equal(manifest.video, null)
      assert.match(manifest.poster, /^b-[0-9a-z]+-[0-9a-z]+$/)
      assert.equal(manifest.sourceAspect, 1.7778)
      const video = await fetch(`${base}/ambience.mp4`)
      assert.equal(video.status, 404); await video.arrayBuffer()
      const poster = await fetch(`${base}/poster.webp?v=${manifest.poster}`)
      assert.equal(poster.status, 200)
      assert.equal(poster.headers.get('content-type'), 'image/webp')
      const expected = await readFile(join(root, '..', 'assets', 'poster.webp'))
      assert.deepEqual(Buffer.from(await poster.arrayBuffer()), expected)
    } finally { await new Promise(resolve => server.close(resolve)) }
  } finally { await rm(dir, { recursive: true, force: true }) }
})
