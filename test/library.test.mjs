import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { createAmbienceLibrary, resolveMediaTools, BUILTIN_ID } from '../media-library.js'

const root = dirname(fileURLToPath(import.meta.url))
const assets = join(root, '..', 'assets')
const tools = resolveMediaTools()
const hasFfmpeg = Boolean(tools.ffmpegPath && tools.ffprobePath)
const scratch = await mkdtemp(join(tmpdir(), 'dsh-terminal-beautify-lib-'))
test.after(async () => { await rm(scratch, { recursive: true, force: true }) })

function requestFor(buffer) {
  const request = Readable.from([buffer])
  request.headers = { 'content-length': String(buffer.length) }
  return request
}

function storeAt(name, options = {}) {
  return createAmbienceLibrary({ packageRoot: join(root, '..'), bundledAssetsDir: assets, dataDir: join(scratch, name), ffmpegPath: tools.ffmpegPath, ffprobePath: tools.ffprobePath, ...options })
}

test('starts on the bundled Miku video with an empty custom library', async () => {
  const store = storeAt('defaults')
  const manifest = await store.manifest()
  assert.equal(manifest.mode, 'video')
  assert.equal(manifest.activeId, BUILTIN_ID)
  assert.match(manifest.video, /^b-/)
  assert.match(manifest.poster, /^b-/)
  assert.equal(manifest.sourceAspect, 1.7778, 'the built-in 1920x1080 source is landscape')
  const view = await store.library()
  assert.equal(view.activeId, BUILTIN_ID)
  assert.equal(view.entries.length, 1)
  assert.equal(view.entries[0].origin, 'builtin')
  assert.equal(view.entries[0].kind, 'video')
  assert.match(view.entries[0].posterUrl, /^\/terminal-ambience\/media\/library-poster\?id=builtin-miku&v=/)
  assert.equal(store.limits().canvasWidth, 1920)
  assert.equal(store.limits().canvasHeight, 1080)
})

test('adds a still image, switches modes, and falls back safely after deletion', { skip: !hasFfmpeg }, async () => {
  const store = storeAt('image')
  const source = await readFile(join(assets, 'poster.webp'))
  const entry = await store.upload(requestFor(source), 'My Seaside.webp', 'image')
  assert.equal(entry.kind, 'image')
  assert.equal(entry.name, 'My Seaside')
  assert.equal(entry.width, 1920)
  assert.equal(entry.height, 1080)
  const imageManifest = await store.manifest()
  assert.equal(imageManifest.mode, 'image')
  assert.equal(imageManifest.activeId, entry.id)
  assert.equal(imageManifest.video, null)
  assert.equal(imageManifest.sourceAspect, 1.7778, 'still images also carry their source aspect')
  assert.ok(imageManifest.poster)
  assert.equal(await store.getActiveAsset('ambience.mp4'), null)
  const posterPath = await store.getActiveAsset('poster.webp')
  assert.ok(posterPath.includes('poster.webp'))
  assert.equal((await stat(posterPath)).size > 0, true)
  const poster = await readFile(posterPath)
  assert.equal(poster.subarray(0, 4).toString('ascii'), 'RIFF')
  assert.equal(poster.subarray(8, 12).toString('ascii'), 'WEBP')
  let view = await store.library()
  assert.equal(view.activeId, entry.id)
  assert.equal(view.entries.length, 2)
  assert.ok(view.entries.some(item => item.id === entry.id && item.posterUrl.includes(entry.id)))
  await store.setActive(BUILTIN_ID)
  assert.equal((await store.manifest()).mode, 'video')
  await store.setActive(entry.id)
  assert.equal((await store.manifest()).mode, 'image')
  await store.removeEntry(entry.id)
  view = await store.library()
  assert.equal(view.activeId, BUILTIN_ID)
  assert.equal(view.entries.length, 1)
  assert.equal(await store.getLibraryPoster(entry.id), null)
  await assert.rejects(() => store.removeEntry(BUILTIN_ID), error => error.code === 'builtin-protected' && error.status === 400)
  await assert.rejects(() => store.setActive('missing'), error => error.code === 'not-found' && error.status === 404)
})

test('processes a portrait video into a square-pixel 16:9 silent backdrop', { skip: !hasFfmpeg }, async () => {
  const fixture = join(scratch, 'tiny-portrait.mp4')
  const generated = spawnSync(tools.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=320x568:rate=12:duration=0.8', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', fixture], { encoding: 'utf8', windowsHide: true })
  assert.equal(generated.status, 0, generated.stderr)
  const store = storeAt('video')
  const source = await readFile(fixture)
  const entry = await store.upload(requestFor(source), 'Tiny Dance.mp4', 'video')
  assert.equal(entry.kind, 'video')
  assert.equal(entry.name, 'Tiny Dance')
  assert.equal(entry.width, 320)
  assert.equal(entry.height, 568)
  assert.ok(entry.durationSec > 0.4 && entry.durationSec < 1.2)
  const manifest = await store.manifest()
  assert.equal(manifest.mode, 'video')
  assert.equal(manifest.activeId, entry.id)
  assert.ok(manifest.video.startsWith(entry.id + '-'))
  assert.equal(manifest.sourceAspect, 0.5634, 'the manifest describes the portrait source, not the 16:9 output canvas')
  const videoPath = await store.getActiveAsset('ambience.mp4')
  const info = spawnSync(tools.ffprobePath, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=codec_name,width,height,sample_aspect_ratio,display_aspect_ratio:format=duration', '-of', 'json', videoPath], { encoding: 'utf8', windowsHide: true })
  assert.equal(info.status, 0, info.stderr)
  const meta = JSON.parse(info.stdout)
  assert.equal(meta.streams[0].codec_name, 'h264')
  assert.equal(meta.streams[0].width, 1920)
  assert.equal(meta.streams[0].height, 1080)
  assert.equal(meta.streams[0].sample_aspect_ratio, '1:1')
  assert.equal(meta.streams[0].display_aspect_ratio, '16:9')
  assert.ok(Number(meta.format.duration) < 1.2)
  const poster = await readFile(await store.getActiveAsset('poster.webp'))
  assert.equal(poster.subarray(8, 12).toString('ascii'), 'WEBP')
})

test('landscape video sources report a landscape aspect while the stored canvas stays 16:9', { skip: !hasFfmpeg }, async () => {
  const fixture = join(scratch, 'tiny-landscape.mp4')
  const generated = spawnSync(tools.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=640x320:rate=12:duration=0.8', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', fixture], { encoding: 'utf8', windowsHide: true })
  assert.equal(generated.status, 0, generated.stderr)
  const store = storeAt('landscape-video')
  const entry = await store.upload(requestFor(await readFile(fixture)), 'Wide scene.mp4', 'video')
  const manifest = await store.manifest()
  assert.equal(entry.kind, 'video')
  assert.equal(entry.width, 640)
  assert.equal(entry.height, 320)
  assert.equal(manifest.mode, 'video')
  assert.equal(manifest.sourceAspect, 2)
  const videoPath = await store.getActiveAsset('ambience.mp4')
  const info = spawnSync(tools.ffprobePath, ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,sample_aspect_ratio,display_aspect_ratio', '-of', 'json', videoPath], { encoding: 'utf8', windowsHide: true })
  assert.equal(info.status, 0, info.stderr)
  const stream = JSON.parse(info.stdout).streams[0]
  assert.equal(stream.width, 1920)
  assert.equal(stream.height, 1080)
  assert.equal(stream.sample_aspect_ratio, '1:1')
  assert.equal(stream.display_aspect_ratio, '16:9')
})

test('rejects unsupported, oversized, empty, and overly long uploads with actionable codes', { skip: !hasFfmpeg }, async () => {
  const media = storeAt('rejects', { maxUploadBytes: 1000, maxVideoDurationSec: 0.2 })
  await assert.rejects(() => media.upload(requestFor(Buffer.from('not media')), 'notes.txt', 'auto'), error => error.code === 'unsupported-file' && error.status === 415)
  const huge = Buffer.alloc(1200, 1)
  await assert.rejects(() => media.upload(requestFor(huge), 'large.png', 'image'), error => error.code === 'file-too-large' && error.status === 413)
  await assert.rejects(() => media.upload(requestFor(Buffer.alloc(0)), 'empty.png', 'image'), error => error.code === 'empty-file' && error.status === 400)
  const budget = storeAt('duration-limit', { maxVideoDurationSec: 0.4 })
  const fixture = join(scratch, 'tiny-portrait.mp4')
  if (!(await stat(fixture).catch(() => null))) {
    const generated = spawnSync(tools.ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=160x284:rate=12:duration=0.8', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast', fixture], { encoding: 'utf8', windowsHide: true })
    assert.equal(generated.status, 0, generated.stderr)
  }
  const longVideo = await readFile(fixture)
  await assert.rejects(() => budget.upload(requestFor(longVideo), 'Too long.mp4', 'video'), error => error.code === 'video-too-long' && error.status === 422)
  assert.equal((await budget.library()).entries.length, 1)
})

test('reports a clear error when FFmpeg is unavailable', async () => {
  const missing = createAmbienceLibrary({ packageRoot: join(root, '..'), bundledAssetsDir: assets, dataDir: join(scratch, 'missing-tools'), ffmpegPath: join(scratch, 'no-such-ffmpeg.exe'), ffprobePath: join(scratch, 'no-such-ffprobe.exe') })
  await assert.rejects(() => missing.upload(requestFor(Buffer.from('x')), 'photo.png', 'image'), error => error.code === 'ffmpeg-unavailable' && error.status === 503)
})
