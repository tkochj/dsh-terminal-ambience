import { spawn } from 'node:child_process'
import { createWriteStream, existsSync, readdirSync, statSync } from 'node:fs'
import { copyFile, mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { basename, dirname, extname, join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'

export const BUILTIN_ID = 'builtin-miku'
const CANVAS_W = 1920
const CANVAS_H = 1080
const DEFAULT_MAX_UPLOAD_MB = 300
const DEFAULT_MAX_VIDEO_SECONDS = 120
const VIDEO_EXTENSIONS = new Set(['.mp4', '.m4v', '.mov', '.webm', '.mkv', '.avi', '.wmv', '.flv', '.mpg', '.mpeg', '.ts', '.3gp'])
const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.bmp', '.gif', '.tif', '.tiff', '.avif'])

export class AmbienceError extends Error {
  constructor(code, status, message) {
    super(message)
    this.name = 'AmbienceError'
    this.code = code
    this.status = status
  }
}

export function defaultDataDir() {
  if (process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR) return process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR
  if (process.env.DSH_PROFILE_DIR) return join(process.env.DSH_PROFILE_DIR, 'terminal-ambience')
  return join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'terminal-ambience')
}

function candidateExecutables() {
  const names = process.platform === 'win32' ? ['ffmpeg.exe', 'ffprobe.exe'] : ['ffmpeg', 'ffprobe']
  const found = {}
  const consider = (file, name) => {
    if (found[name] || !file || !existsSync(file)) return
    try { if (statSync(file).isFile()) found[name] = file } catch {}
  }
  const fromDir = (dir) => {
    if (!dir) return
    for (const name of names) consider(join(dir, name), name)
  }
  const explicit = process.env.DSH_TERMINAL_AMBIENCE_FFMPEG
  if (explicit) {
    consider(explicit, names[0])
    fromDir(dirname(explicit))
  }
  if (process.platform === 'win32') {
    const root = process.env.DSH_TERMINAL_AMBIENCE_FFMPEG_DIR || 'E:\\ffmpeg'
    try {
      if (existsSync(root)) {
        const stack = [root]
        let visited = 0
        while (stack.length && visited < 4096) {
          const dir = stack.pop(); visited += 1
          let entries
          try { entries = readdirSync(dir, { withFileTypes: true }) } catch { continue }
          for (const entry of entries) {
            const path = join(dir, entry.name)
            if (entry.isDirectory()) stack.push(path)
            else if (entry.isFile() && names.includes(entry.name.toLowerCase())) {
              consider(path, entry.name.toLowerCase() === 'ffmpeg.exe' ? 'ffmpeg.exe' : 'ffprobe.exe')
            }
          }
        }
      }
    } catch {}
  }
  const pathDirs = (process.env.PATH || '').split(process.platform === 'win32' ? ';' : ':')
  for (const dir of pathDirs) fromDir(dir)
  return { ffmpegPath: found[names[0]] || null, ffprobePath: found[names[1]] || null }
}

export function resolveMediaTools(overrides = {}) {
  const discovered = candidateExecutables()
  let ffmpegPath = overrides.ffmpegPath || discovered.ffmpegPath
  let ffprobePath = overrides.ffprobePath || discovered.ffprobePath
  if (ffmpegPath && !ffprobePath) {
    const name = process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe'
    const sibling = join(dirname(ffmpegPath), name)
    if (existsSync(sibling)) ffprobePath = sibling
  }
  return { ffmpegPath, ffprobePath }
}

function readIntEnv(name, fallback, min, max) {
  const value = Number.parseInt(process.env[name] || '', 10)
  return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
}

export function createAmbienceLibrary(options = {}) {
  const packageRoot = options.packageRoot || dirname(fileURLToPath(import.meta.url))
  const bundledAssetsDir = options.bundledAssetsDir || join(packageRoot, 'assets')
  const dataDir = options.dataDir || defaultDataDir()
  const itemsDir = join(dataDir, 'items')
  const uploadDir = join(dataDir, 'uploads')
  const stagingDir = join(dataDir, 'staging')
  const stateFile = join(dataDir, 'library.json')
  const maxUploadBytes = options.maxUploadBytes ?? readIntEnv('DSH_TERMINAL_AMBIENCE_MAX_UPLOAD_MB', DEFAULT_MAX_UPLOAD_MB, 1, 2048) * 1024 * 1024
  const maxVideoDurationSec = options.maxVideoDurationSec ?? readIntEnv('DSH_TERMINAL_AMBIENCE_MAX_VIDEO_SECONDS', DEFAULT_MAX_VIDEO_SECONDS, 1, 1800)
  const toolOverrides = { ffmpegPath: options.ffmpegPath, ffprobePath: options.ffprobePath }
  let tools
  let chain = Promise.resolve()
  let tmpSequence = 0

  function serialized(task) {
    const run = chain.then(task, task)
    chain = run.then(() => undefined, () => undefined)
    return run
  }

  function getTools() {
    if (tools === undefined) tools = resolveMediaTools(toolOverrides)
    if (!tools.ffmpegPath || !tools.ffprobePath) {
      throw new AmbienceError('ffmpeg-unavailable', 503, 'Adding videos or images needs FFmpeg and ffprobe. Install FFmpeg or set DSH_TERMINAL_AMBIENCE_FFMPEG to ffmpeg.exe.')
    }
    return tools
  }

  async function readState() {
    try {
      const value = JSON.parse(await readFile(stateFile, 'utf8'))
      if (!value || typeof value !== 'object' || !Array.isArray(value.entries)) return freshState()
      const entries = value.entries.filter(entry => entry && typeof entry.id === 'string' && /^[a-z0-9-]+$/i.test(entry.id)
        && (entry.kind === 'video' || entry.kind === 'image') && typeof entry.name === 'string')
      return { version: 1, activeId: typeof value.activeId === 'string' ? value.activeId : BUILTIN_ID, entries }
    } catch (error) {
      if (error?.code === 'ENOENT') return freshState()
      return freshState()
    }
  }

  function freshState() { return { version: 1, activeId: BUILTIN_ID, entries: [] } }

  async function writeState(state) {
    await mkdir(dataDir, { recursive: true })
    tmpSequence += 1
    const tmp = `${stateFile}.${process.pid}.${tmpSequence}.tmp`
    await writeFile(tmp, JSON.stringify(state, null, 2) + '\n', 'utf8')
    await rename(tmp, stateFile)
  }

  function customDir(id) { return join(itemsDir, id) }
  function customPoster(entry) { return join(customDir(entry.id), 'poster.webp') }
  function customVideo(entry) { return join(customDir(entry.id), 'ambience.mp4') }
  function builtinPoster() { return join(bundledAssetsDir, 'poster.webp') }
  function builtinVideo() { return join(bundledAssetsDir, 'ambience.mp4') }
  function existingCustom(entry) {
    try { return statSync(customPoster(entry)).isFile() && (entry.kind === 'image' || statSync(customVideo(entry)).isFile()) }
    catch { return false }
  }
  function activeEntry(state) {
    if (state.activeId !== BUILTIN_ID) {
      const found = state.entries.find(entry => entry.id === state.activeId && existingCustom(entry))
      if (found) return found
    }
    return undefined
  }
  function versionFor(path, prefix = '') {
    try { const info = statSync(path); return `${prefix}${info.size.toString(36)}-${Math.trunc(info.mtimeMs).toString(36)}` }
    catch { return null }
  }
  /** Original source orientation metadata, kept for manifest compatibility with older clients. */
  function aspectFor(width, height) {
    const value = Number(width) / Number(height)
    return Number.isFinite(value) && value > 0 ? Math.round(value * 10000) / 10000 : CANVAS_W / CANVAS_H
  }

  async function manifest() {
    const state = await readState()
    const custom = activeEntry(state)
    if (custom === undefined) {
      const video = versionFor(builtinVideo(), 'b-')
      const poster = versionFor(builtinPoster(), 'b-')
      return { mode: video ? 'video' : poster ? 'image' : 'none', video, poster, activeId: BUILTIN_ID, sourceAspect: aspectFor(CANVAS_W, CANVAS_H) }
    }
    if (custom.kind === 'video') {
      const video = versionFor(customVideo(custom), `${custom.id}-`)
      const poster = versionFor(customPoster(custom), `${custom.id}-`)
      return { mode: video ? 'video' : 'image', video, poster, activeId: custom.id, sourceAspect: aspectFor(custom.width, custom.height) }
    }
    return { mode: 'image', video: null, poster: versionFor(customPoster(custom), `${custom.id}-`), activeId: custom.id, sourceAspect: aspectFor(custom.width, custom.height) }
  }

  async function library() {
    const state = await readState()
    const customActive = activeEntry(state)
    const activeId = customActive?.id ?? BUILTIN_ID
    const posterVersion = versionFor(builtinPoster(), 'b-')
    const entries = [{
      id: BUILTIN_ID, kind: 'video', origin: 'builtin', name: '', createdAt: null,
      width: 1920, height: 1080, durationSec: 7.8,
      posterUrl: posterVersion ? `/terminal-ambience/media/library-poster?id=${encodeURIComponent(BUILTIN_ID)}&v=${encodeURIComponent(posterVersion)}` : null,
    }]
    const custom = state.entries.filter(existingCustom).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    for (const entry of custom) {
      const version = versionFor(customPoster(entry), `${entry.id}-`)
      entries.push({
        id: entry.id, kind: entry.kind, origin: 'custom', name: entry.name, originalName: entry.originalName || '', createdAt: entry.createdAt || null,
        width: Number(entry.width) || CANVAS_W, height: Number(entry.height) || CANVAS_H, durationSec: entry.kind === 'video' ? Number(entry.durationSec) || null : null,
        posterUrl: version ? `/terminal-ambience/media/library-poster?id=${encodeURIComponent(entry.id)}&v=${encodeURIComponent(version)}` : null,
      })
    }
    return { activeId, entries }
  }

  function limits() {
    return { maxUploadMB: Math.round(maxUploadBytes / 1048576), maxUploadBytes, maxVideoDurationSec, canvasWidth: CANVAS_W, canvasHeight: CANVAS_H }
  }

  async function getActiveAsset(name) {
    if (name !== 'ambience.mp4' && name !== 'poster.webp') return null
    const state = await readState()
    const custom = activeEntry(state)
    if (custom === undefined) {
      if (name === 'ambience.mp4' && !existsSync(builtinVideo())) return null
      return join(bundledAssetsDir, name)
    }
    if (name === 'ambience.mp4') return custom.kind === 'video' ? customVideo(custom) : null
    return customPoster(custom)
  }

  async function getLibraryPoster(id) {
    if (id === BUILTIN_ID) return existsSync(builtinPoster()) ? builtinPoster() : null
    const state = await readState()
    const entry = state.entries.find(item => item.id === id)
    if (!entry || !existingCustom(entry)) return null
    return customPoster(entry)
  }

  function setActive(id) {
    return serialized(async () => {
      if (typeof id !== 'string' || !id) throw new AmbienceError('invalid-selection', 400, 'No background was selected.')
      const state = await readState()
      if (id !== BUILTIN_ID) {
        const entry = state.entries.find(item => item.id === id && existingCustom(item))
        if (!entry) throw new AmbienceError('not-found', 404, 'That background is no longer in the library.')
      }
      state.activeId = id
      await writeState(state)
      return true
    })
  }

  function removeEntry(id) {
    return serialized(async () => {
      if (id === BUILTIN_ID) throw new AmbienceError('builtin-protected', 400, 'The built-in background cannot be deleted.')
      const state = await readState()
      const index = state.entries.findIndex(item => item.id === id)
      if (index === -1) throw new AmbienceError('not-found', 404, 'That background is no longer in the library.')
      state.entries.splice(index, 1)
      if (state.activeId === id) state.activeId = BUILTIN_ID
      await writeState(state)
      try { await rm(customDir(id), { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }) } catch {}
      return true
    })
  }

  function run(command, args, timeoutMs = 600000) {
    return new Promise((resolve, reject) => {
      let child
      try { child = spawn(command, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] }) }
      catch (error) { reject(new AmbienceError('processing-failed', 422, error.message)); return }
      let stdout = ''
      let stderr = ''
      let settled = false
      const finish = (error, value) => { if (settled) return; settled = true; clearTimeout(timer); error ? reject(error) : resolve(value) }
      const timer = setTimeout(() => { try { child.kill() } catch {} ; finish(new AmbienceError('processing-timeout', 504, 'Processing this file took too long.')) }, timeoutMs)
      child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8')
      child.stdout.on('data', chunk => { stdout = (stdout + chunk).slice(-1048576) })
      child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-32768) })
      child.on('error', error => finish(new AmbienceError(error.code === 'ENOENT' ? 'ffmpeg-unavailable' : 'processing-failed', error.code === 'ENOENT' ? 503 : 422, error.message)))
      child.on('close', code => {
        if (code === 0) { finish(undefined, { stdout, stderr }); return }
        const tail = stderr.split(/\r?\n/u).map(line => line.trim()).filter(Boolean).pop() || `FFmpeg exited with code ${code}`
        finish(new AmbienceError('processing-failed', 422, tail.slice(0, 240)))
      })
    })
  }

  async function probe(file) {
    const { ffprobePath } = getTools()
    const { stdout } = await run(ffprobePath, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file], 30000)
    let data
    try { data = JSON.parse(stdout) } catch { throw new AmbienceError('unsupported-file', 415, 'This file is not a readable video or image.') }
    const stream = (data.streams || []).find(item => item.codec_type === 'video')
    if (!stream) throw new AmbienceError('unsupported-file', 415, 'This file is not a readable video or image.')
    let width = Number(stream.width), height = Number(stream.height)
    if (!Number.isFinite(width) || !Number.isFinite(height) || width < 1 || height < 1) throw new AmbienceError('unsupported-file', 415, 'The video or image has no readable dimensions.')
    let rotation = 0
    const side = Array.isArray(stream.side_data_list) ? stream.side_data_list.find(item => Number.isFinite(Number(item.rotation))) : undefined
    if (side) rotation = Number(side.rotation)
    else if (stream.tags?.rotate) rotation = Number(stream.tags.rotate)
    if (Math.abs(Math.round(rotation)) % 180 === 90) [width, height] = [height, width]
    const duration = Number(stream.duration ?? data.format?.duration ?? 0)
    return { width, height, rotation, codec: stream.codec_name || '', duration: Number.isFinite(duration) ? duration : 0 }
  }

  async function createMask(path, width, height, fade) {
    const header = Buffer.from(`P5\n${width} ${height}\n255\n`, 'ascii')
    const row = Buffer.alloc(width)
    for (let x = 0; x < width; x += 1) {
      const edge = Math.min(1, x / fade, (width - 1 - x) / fade)
      const smooth = edge * edge * (3 - 2 * edge)
      row[x] = Math.round(255 * Math.max(0, Math.min(1, smooth)))
    }
    const rows = new Array(height).fill(row)
    await writeFile(path, Buffer.concat([header, ...rows]))
  }

  function classify(fileName, hint) {
    if (hint === 'video' || hint === 'image') return hint
    const ext = extname(fileName).toLowerCase()
    if (VIDEO_EXTENSIONS.has(ext)) return 'video'
    if (IMAGE_EXTENSIONS.has(ext)) return 'image'
    throw new AmbienceError('unsupported-file', 415, 'Only common video and image files are supported.')
  }

  async function receive(req, fileName) {
    await mkdir(uploadDir, { recursive: true })
    const ext = extname(fileName).toLowerCase().replace(/[^.a-z0-9]/gu, '').slice(0, 12) || '.bin'
    const path = join(uploadDir, `${randomUUID()}${ext}`)
    const declared = Number(req.headers['content-length'])
    if (Number.isFinite(declared) && declared > maxUploadBytes) throw new AmbienceError('file-too-large', 413, `The file is larger than the ${Math.round(maxUploadBytes / 1048576)} MB limit.`)
    const out = createWriteStream(path, { flags: 'wx' })
    let size = 0
    let failed = false
    try {
      await new Promise((resolve, reject) => {
        const fail = error => { if (failed) return; failed = true; out.destroy(); reject(error) }
        req.on('data', chunk => {
          if (failed) return
          size += chunk.length
          if (size > maxUploadBytes) { fail(new AmbienceError('file-too-large', 413, `The file is larger than the ${Math.round(maxUploadBytes / 1048576)} MB limit.`)); try { req.resume() } catch {}; return }
          if (!out.write(chunk)) { req.pause(); out.once('drain', () => { if (!failed) req.resume() }) }
        })
        req.on('end', () => { if (failed) return; out.end(() => { if (size === 0) fail(new AmbienceError('empty-file', 400, 'The uploaded file is empty.')); else resolve() }) })
        req.on('aborted', () => fail(new AmbienceError('upload-aborted', 499, 'The upload was cancelled.')))
        req.on('error', fail)
        out.on('error', fail)
      })
      return { path, size }
    } catch (error) {
      if (!failed) { failed = true; out.destroy() }
      await rm(path, { force: true }).catch(() => {})
      throw error
    }
  }

  async function transcode(input, outputDir, kind, info) {
    const { ffmpegPath } = getTools()
    await mkdir(outputDir, { recursive: true })
    const videoOutput = join(outputDir, 'ambience.mp4')
    const posterOutput = join(outputDir, 'poster.webp')
    const aspect = info.width / info.height
    const canvasAspect = CANVAS_W / CANVAS_H
    let filter
    let maskPath
    if (aspect >= canvasAspect - 0.004) {
      filter = '[0:v]scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,format=yuv420p,setsar=1[v]'
    } else {
      let fgWidth = Math.round(CANVAS_H * aspect / 2) * 2
      fgWidth = Math.max(2, Math.min(CANVAS_W, fgWidth))
      if (fgWidth >= CANVAS_W - 4) {
        filter = '[0:v]scale=1920:1080:force_original_aspect_ratio=increase:flags=lanczos,crop=1920:1080,format=yuv420p,setsar=1[v]'
      } else {
        maskPath = join(outputDir, 'feather.pgm')
        const fade = Math.max(8, Math.min(112, Math.round(fgWidth * 0.16)))
        await createMask(maskPath, fgWidth, CANVAS_H, fade)
        filter = `[0:v]split=2[bg][fg];[bg]scale=1920:1080:flags=bicubic,gblur=sigma=54,eq=brightness=0.0:saturation=0.92[bgv];[fg]scale=${fgWidth}:1080:flags=lanczos,format=rgba[fgv];[1:v]format=gray[mask];[fgv][mask]alphamerge[sharp];[bgv][sharp]overlay=(W-w)/2:0:format=auto,format=yuv420p,setsar=1[v]`
      }
    }
    const base = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-i', input]
    if (maskPath) base.push('-loop', '1', '-framerate', '30', '-i', maskPath)
    base.push('-filter_complex', filter, '-map', '[v]')
    if (kind === 'video') {
      base.push('-t', String(info.duration), '-an', '-r', '30', '-c:v', 'libx264', '-preset', 'fast', '-crf', '23', '-tune', 'animation', '-profile:v', 'high', '-level', '4.2', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', videoOutput)
      await run(ffmpegPath, base, 900000)
      const duration = info.duration > 0.2 ? info.duration : 0
      const posterTime = duration > 0.2 ? Math.min(Math.max(duration * 0.5, 0.1), Math.max(0, duration - 0.05)) : 0
      await run(ffmpegPath, ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-ss', String(posterTime), '-i', videoOutput, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '87', '-compression_level', '6', '-update', '1', posterOutput], 120000)
    } else {
      base.push('-frames:v', '1', '-c:v', 'libwebp', '-quality', '86', '-compression_level', '6', '-update', '1', posterOutput)
      await run(ffmpegPath, base, 180000)
    }
    if (!existsSync(posterOutput) || statSync(posterOutput).size === 0) throw new AmbienceError('processing-failed', 422, 'Could not generate a preview for this file.')
    if (kind === 'video' && (!existsSync(videoOutput) || statSync(videoOutput).size === 0)) throw new AmbienceError('processing-failed', 422, 'Could not generate the video backdrop.')
  }

  async function upload(req, rawFileName, rawKind) {
    const tools = getTools()
    const originalName = basename(String(rawFileName || 'background').replace(/\\/gu, '/')).replace(/[\u0000-\u001f]/gu, '').trim().slice(0, 180) || 'background'
    const kind = classify(originalName, rawKind)
    const ext = extname(originalName)
    if (!ext && rawKind !== 'video' && rawKind !== 'image') throw new AmbienceError('unsupported-file', 415, 'Only common video and image files are supported.')
    const received = await receive(req, originalName)
    const id = randomUUID()
    const workDir = join(stagingDir, id)
    let moved = false
    try {
      let info
      try { info = await probe(received.path) } catch (error) {
        if (error instanceof AmbienceError && ['unsupported-file', 'ffmpeg-unavailable', 'processing-timeout'].includes(error.code)) throw error
        throw new AmbienceError('unsupported-file', 415, 'This file is not a readable video or image.')
      }
      let durationSec = null
      if (kind === 'video') {
        if (!(info.duration > 0)) throw new AmbienceError('invalid-video', 422, 'This video has no readable duration.')
        if (info.duration > maxVideoDurationSec + 0.05) throw new AmbienceError('video-too-long', 422, `The video is longer than the ${maxVideoDurationSec} second limit.`)
        durationSec = Math.round(info.duration * 100) / 100
      }
      await transcode(received.path, workDir, kind, info)
      const now = new Date().toISOString()
      const cleanedName = originalName.replace(/\.[^./\\]+$/u, '').replace(/^[ .]+|[ .]+$/gu, '') || originalName
      const entry = { id, kind, name: cleanedName.slice(0, 120), originalName, createdAt: now, width: info.width, height: info.height, durationSec }
      await serialized(async () => {
        const state = await readState()
        await mkdir(itemsDir, { recursive: true })
        const finalDir = customDir(id)
        await rename(workDir, finalDir)
        moved = true
        state.entries.push(entry)
        state.activeId = id
        try { await writeState(state) } catch (error) { try { await rename(finalDir, workDir) } catch {} ; moved = false; throw error }
      })
      return entry
    } finally {
      await rm(received.path, { force: true }).catch(() => {})
      if (!moved) await rm(workDir, { recursive: true, force: true }).catch(() => {})
    }
  }

  return { dataDir, manifest, library, limits, getActiveAsset, getLibraryPoster, setActive, removeEntry, upload }
}

export default createAmbienceLibrary
