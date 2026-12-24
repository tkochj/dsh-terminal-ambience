import { createReadStream, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AmbienceError, createAmbienceLibrary } from './media-library.js'
import { createMediaToolsManager, defaultDataDir } from './media-tools.js'

/** Private, authenticated media + library endpoints for the terminal ambience overlay. */
export const inject = ['webServer']

const PACKAGE_ROOT = dirname(fileURLToPath(import.meta.url))
const MEDIA_PREFIX = '/terminal-ambience/media'
const API_PREFIX = '/terminal-ambience/api'
const MEDIA_TYPES = Object.freeze({ 'ambience.mp4': 'video/mp4', 'poster.webp': 'image/webp' })
const JSON_HEADERS = Object.freeze({
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'X-Content-Type-Options': 'nosniff',
})

/**
 * Build one plugin lifetime: a single media-tools manager and one library store
 * that share the same data directory. Exported so tests can inject the tools
 * dependencies without going through the plugin loader.
 */
export function createAmbienceHost(options = {}) {
  const packageRoot = options.packageRoot || PACKAGE_ROOT
  let toolsManager = options.toolsManager
  if (!toolsManager) {
    const managerOptions = { ...(options.toolsOptions || {}) }
    if (options.ffmpegPath !== undefined) managerOptions.ffmpegPath = options.ffmpegPath
    if (options.ffprobePath !== undefined) managerOptions.ffprobePath = options.ffprobePath
    managerOptions.dataDir = options.dataDir || managerOptions.dataDir || defaultDataDir()
    toolsManager = createMediaToolsManager(managerOptions)
  }
  const dataDir = toolsManager.dataDir || options.dataDir || defaultDataDir()
  const store = options.store || createAmbienceLibrary({
    packageRoot,
    bundledAssetsDir: options.bundledAssetsDir,
    dataDir,
    toolsManager,
    maxUploadBytes: options.maxUploadBytes,
    maxVideoDurationSec: options.maxVideoDurationSec,
  })
  return {
    dataDir,
    toolsManager,
    store,
    mediaHandler: (req, res) => serveMedia(store, req, res),
    apiHandler: (req, res) => serveApi(store, toolsManager, req, res),
  }
}

/** Register both routes in the plugin's effect scope, so unload removes every endpoint. */
export function apply(ctx, options = {}) {
  const host = createAmbienceHost(options)
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: MEDIA_PREFIX,
    handler: host.mediaHandler,
  }), 'terminal-ambience: media route')
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: API_PREFIX,
    handler: host.apiHandler,
  }), 'terminal-ambience: library api')
  return host
}

async function serveMedia(store, req, res) {
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' })
      res.end(); return
    }
    let url
    try { url = new URL(req.url ?? '/', 'http://terminal-ambience.invalid') } catch { sendEmpty(res, 400); return }
    if (!url.pathname.startsWith(MEDIA_PREFIX + '/')) { sendEmpty(res, 404); return }
    let name
    try { name = decodeURIComponent(url.pathname.slice(MEDIA_PREFIX.length + 1)) } catch { sendEmpty(res, 400); return }

    if (name === 'manifest.json') { sendJson(res, 200, await store.manifest(), req.method === 'HEAD'); return }
    if (name === 'library-poster') {
      const id = url.searchParams.get('id') || ''
      const posterPath = await store.getLibraryPoster(id)
      if (!posterPath) { sendEmpty(res, 404); return }
      sendFile(req, res, posterPath, 'image/webp', 'private, max-age=31536000, immutable'); return
    }
    if (!Object.hasOwn(MEDIA_TYPES, name)) { sendEmpty(res, 404); return }
    const filePath = await store.getActiveAsset(name)
    if (!filePath) { sendEmpty(res, 404); return }
    sendFile(req, res, filePath, MEDIA_TYPES[name], 'private, max-age=31536000, immutable')
  } catch (error) {
    if (!(error instanceof AmbienceError)) console.error('[terminal-ambience] media request failed', error)
    if (!res.headersSent) sendEmpty(res, 500)
    else res.destroy()
  }
}

async function serveApi(store, toolsManager, req, res) {
  try {
    let url
    try { url = new URL(req.url ?? '/', 'http://terminal-ambience.invalid') } catch { sendApiError(res, new AmbienceError('bad-request', 400, 'Invalid request address.')); return }
    const action = url.pathname.slice(API_PREFIX.length)
    if (action === '/tools') {
      if (req.method !== 'GET') { sendMethod(res, 'GET'); return }
      sendJson(res, 200, { tools: await toolsManager.status() }); return
    }
    if (action === '/tools/install') {
      if (req.method !== 'POST') { sendMethod(res, 'POST'); return }
      sendJson(res, 200, { tools: await toolsManager.install() }); return
    }
    if (action === '/tools/select') {
      if (req.method === 'POST') {
        const body = await readJsonBody(req, 65536)
        sendJson(res, 200, { tools: await toolsManager.select(body) }); return
      }
      if (req.method === 'DELETE') {
        sendJson(res, 200, { tools: await toolsManager.clearSelection() }); return
      }
      sendMethod(res, 'POST, DELETE'); return
    }
    if (action === '/library') {
      if (req.method !== 'GET') { sendMethod(res, 'GET'); return }
      sendJson(res, 200, await libraryPayload(store)); return
    }
    if (action === '/select') {
      if (req.method !== 'POST') { sendMethod(res, 'POST'); return }
      const body = await readJsonBody(req, 65536)
      await store.setActive(body.id)
      sendJson(res, 200, await libraryPayload(store)); return
    }
    if (action === '/delete') {
      if (req.method !== 'DELETE') { sendMethod(res, 'DELETE'); return }
      await store.removeEntry(url.searchParams.get('id') || '')
      res.setHeader('Cache-Control', 'no-store')
      sendJson(res, 200, await libraryPayload(store)); return
    }
    if (action === '/upload') {
      if (req.method !== 'POST') { sendMethod(res, 'POST'); return }
      const entry = await store.upload(req, url.searchParams.get('filename') || 'background', url.searchParams.get('kind') || 'auto')
      const payload = await libraryPayload(store)
      payload.entry = payload.library.entries.find(item => item.id === entry.id) || null
      sendJson(res, 201, payload); return
    }
    sendApiError(res, new AmbienceError('not-found', 404, 'Unknown library action.'))
  } catch (error) {
    if (!(error instanceof AmbienceError)) console.error('[terminal-ambience] library request failed', error)
    sendApiError(res, error)
  }
}

async function libraryPayload(store) {
  return { library: await store.library(), manifest: await store.manifest(), limits: store.limits() }
}

async function readJsonBody(req, limit) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw new AmbienceError('request-too-large', 413, 'The request body is too large.')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')) }
  catch { throw new AmbienceError('invalid-json', 400, 'The request body must be valid JSON.') }
}

function sendFile(req, res, filePath, type, cacheControl) {
  let info
  try { info = statSync(filePath) } catch { sendEmpty(res, 404); return }
  if (!info.isFile() || info.size === 0) { sendEmpty(res, 404); return }
  const size = info.size
  const common = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Cache-Control': cacheControl,
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Content-Type-Options': 'nosniff',
  }
  const rangeHeader = req.headers.range
  const range = rangeHeader === undefined ? undefined : parseRange(rangeHeader, size)
  if (range === null) {
    res.writeHead(416, { ...common, 'Content-Range': `bytes */${size}`, 'Content-Length': '0' }); res.end(); return
  }
  const start = range?.start ?? 0
  const end = range?.end ?? size - 1
  const headers = { ...common, 'Content-Length': String(end - start + 1) }
  if (range !== undefined) headers['Content-Range'] = `bytes ${start}-${end}/${size}`
  res.writeHead(range === undefined ? 200 : 206, headers)
  if (req.method === 'HEAD') { res.end(); return }
  const stream = createReadStream(filePath, { start, end })
  stream.on('error', () => { if (res.headersSent) res.destroy(); else sendEmpty(res, 500) })
  res.on('close', () => stream.destroy())
  stream.pipe(res)
}

function sendJson(res, status, value, headOnly = false) {
  const body = Buffer.from(JSON.stringify(value))
  res.writeHead(status, { ...JSON_HEADERS, 'Content-Length': String(body.length) })
  if (headOnly) res.end(); else res.end(body)
}

function sendApiError(res, error) {
  if (res.headersSent) { res.destroy(); return }
  const known = error instanceof AmbienceError ? error : new AmbienceError('internal-error', 500, 'The background request failed.')
  const body = Buffer.from(JSON.stringify({ error: { code: known.code, message: known.message } }))
  res.writeHead(known.status, { ...JSON_HEADERS, 'Content-Length': String(body.length) })
  res.end(body)
}

function sendMethod(res, allow) {
  res.writeHead(405, { ...JSON_HEADERS, Allow: allow })
  res.end(JSON.stringify({ error: { code: 'method-not-allowed', message: `Use ${allow}.` } }))
}

/** Parse one RFC 9110 byte range; undefined means no Range header, null means unsatisfiable. */
function parseRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(String(header).trim())
  if (match === null) return null
  const [, rawStart, rawEnd] = match
  if (rawStart === '' && rawEnd === '') return null
  if (rawStart === '') {
    const suffix = Number(rawEnd)
    if (!Number.isSafeInteger(suffix) || suffix <= 0) return null
    return { start: Math.max(0, size - suffix), end: size - 1 }
  }
  const start = Number(rawStart)
  if (!Number.isSafeInteger(start) || start < 0 || start >= size) return null
  const end = rawEnd === '' ? size - 1 : Math.min(Number(rawEnd), size - 1)
  if (!Number.isSafeInteger(end) || end < start) return null
  return { start, end }
}

function sendEmpty(res, status) {
  res.writeHead(status, { 'Cache-Control': 'no-store', 'Content-Length': '0', 'X-Content-Type-Options': 'nosniff' })
  res.end()
}
