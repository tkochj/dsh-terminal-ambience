import { spawn } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, readdirSync, statSync } from 'node:fs'
import { copyFile, lstat, mkdir, open, readdir, readFile, rename, rm, stat, unlink } from 'node:fs/promises'
import https from 'node:https'
import { homedir } from 'node:os'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { dirname, join, resolve } from 'node:path'

/** Structured error shared by the media library and the media-tools manager. */
export class AmbienceError extends Error {
  constructor(code, status, message) {
    super(message)
    this.name = 'AmbienceError'
    this.code = code
    this.status = status
  }
}

/** Resolve the plugin's data directory from the DSH environment. */
export function defaultDataDir() {
  if (process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR) return process.env.DSH_TERMINAL_AMBIENCE_DATA_DIR
  if (process.env.DSH_PROFILE_DIR) return join(process.env.DSH_PROFILE_DIR, 'terminal-ambience')
  return join(process.env.DSH_HOME || join(homedir(), '.dsh'), 'terminal-ambience')
}

/**
 * The single built-in one-click provider. The plugin never ships these binaries:
 * they are fetched from gyan.dev's pinned 9.0.2 release archive over HTTPS and
 * checked against this hard-coded SHA-256 before anything is extracted.
 */
export const FFMPEG_WINDOWS_PROVIDER = Object.freeze({
  id: 'gyan-dev-ffmpeg-9.0.2-essentials-win64',
  version: '9.0.2',
  platform: 'win32',
  arch: 'x64',
  url: 'https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-9.0.2-essentials_build.zip',
  sha256: '60f467265b1e312373dbcd92200c2618a74850f98d3d078e94296bb3fa2047ba',
  sizeBytes: 114768076,
  archiveRoot: 'ffmpeg-9.0.2-essentials_build',
  versionDir: '9.0.2-win64',
  installLabel: 'FFmpeg 9.0.2 essentials · Windows x64',
  binaries: Object.freeze({ ffmpeg: 'ffmpeg.exe', ffprobe: 'ffprobe.exe' }),
})

const PROBE_TIMEOUT_MS = 5000
const DOWNLOAD_TIMEOUT_MS = 10 * 60 * 1000
const DOWNLOAD_SLACK_BYTES = 8 * 1024 * 1024
const MIN_EXTRACTED_BINARY_BYTES = 1000000

/** Remove whitespace and matching surrounding quotes pasted from a shell or Explorer. */
function cleanPathInput(value) {
  if (typeof value !== 'string') return ''
  let text = value.replace(/^\uFEFF/u, '').trim()
  let changed = true
  while (changed && text.length >= 2) {
    changed = false
    const first = text[0]
    const last = text[text.length - 1]
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      text = text.slice(1, -1).trim()
      changed = true
    }
  }
  return text
}

function executableNames(kind, platform) {
  const base = kind === 'ffprobe' ? 'ffprobe' : 'ffmpeg'
  return platform === 'win32' ? [`${base}.exe`, base] : [base, `${base}.exe`]
}

async function regularFileInfo(file) {
  try { const info = await stat(file); return info.isFile() ? info : null } catch { return null }
}

async function firstRegularFile(dir, names) {
  for (const name of names) {
    const file = join(dir, name)
    if (await regularFileInfo(file)) return file
  }
  return null
}

/** Find ffprobe next to ffmpeg, preferring the platform's canonical executable name. */
async function siblingFfprobe(ffmpegPath, platform) {
  return firstRegularFile(dirname(ffmpegPath), executableNames('ffprobe', platform))
}

/**
 * Turn user input into an executable path. Accepts an executable file, a file
 * name without the .exe suffix on Windows, or the directory that contains it.
 * Returns null when no matching regular file exists. No shell is involved.
 */
async function locateBinary(rawPath, kind, platform) {
  const cleaned = cleanPathInput(rawPath)
  if (!cleaned) return null
  const candidate = resolve(cleaned)
  const info = await stat(candidate).catch(() => null)
  if (info?.isDirectory()) return firstRegularFile(candidate, executableNames(kind, platform))
  if (info?.isFile()) return candidate
  if (!info && platform === 'win32') {
    const withExe = candidate + '.exe'
    if (await regularFileInfo(withExe)) return withExe
  }
  return null
}

/**
 * Existing automatic discovery, kept for compatibility with resolveMediaTools:
 * the DSH_TERMINAL_AMBIENCE_FFMPEG override, then E:\\ffmpeg on Windows, then PATH.
 * The manager calls this with includeEnv:false because it resolves the override first.
 */
export function discoverInstalledTools(env = process.env, platform = process.platform, options = {}) {
  const includeEnv = options.includeEnv !== false
  const names = platform === 'win32' ? ['ffmpeg.exe', 'ffprobe.exe'] : ['ffmpeg', 'ffprobe']
  const [ffmpegName, ffprobeName] = names
  const found = {}
  const consider = (file, name) => {
    if (found[name] || !file || !existsSync(file)) return
    try { if (statSync(file).isFile()) found[name] = file } catch {}
  }
  const fromDir = dir => {
    if (!dir) return
    consider(join(dir, ffmpegName), ffmpegName)
    consider(join(dir, ffprobeName), ffprobeName)
  }
  if (includeEnv) {
    const explicit = cleanPathInput(env.DSH_TERMINAL_AMBIENCE_FFMPEG || '')
    if (explicit) {
      let isDir = false
      try { isDir = existsSync(explicit) && statSync(explicit).isDirectory() } catch {}
      if (isDir) fromDir(explicit)
      else { consider(explicit, ffmpegName); fromDir(dirname(explicit)) }
    }
  }
  if (platform === 'win32') {
    const root = env.DSH_TERMINAL_AMBIENCE_FFMPEG_DIR || 'E:\\ffmpeg'
    try {
      if (existsSync(root)) {
        const stack = [root]
        let visited = 0
        while (stack.length && visited < 4096) {
          const dir = stack.pop()
          visited += 1
          let entries
          try { entries = readdirSync(dir, { withFileTypes: true }) } catch { continue }
          for (const entry of entries) {
            const path = join(dir, entry.name)
            if (entry.isDirectory()) stack.push(path)
            else if (entry.isFile() && (entry.name.toLowerCase() === ffmpegName || entry.name.toLowerCase() === ffprobeName)) {
              consider(path, entry.name.toLowerCase() === ffmpegName ? ffmpegName : ffprobeName)
            }
          }
        }
      }
    } catch {}
  }
  const pathValue = env.PATH ?? env.Path ?? env.path ?? ''
  for (const dir of String(pathValue).split(platform === 'win32' ? ';' : ':')) {
    const cleaned = cleanPathInput(dir)
    if (cleaned) fromDir(cleaned)
  }
  return { ffmpegPath: found[ffmpegName] || null, ffprobePath: found[ffprobeName] || null }
}

/**
 * Legacy synchronous resolver. It keeps its old shape { ffmpegPath, ffprobePath }
 * and does not probe; the manager below performs real validation for uploads.
 */
export function resolveMediaTools(overrides = {}) {
  const discovered = discoverInstalledTools(process.env, process.platform)
  const ffmpegOverride = cleanPathInput(overrides.ffmpegPath || '')
  const ffprobeOverride = cleanPathInput(overrides.ffprobePath || '')
  let ffmpegPath = ffmpegOverride || discovered.ffmpegPath
  let ffprobePath = ffprobeOverride || discovered.ffprobePath
  if (ffmpegPath && !ffprobePath) {
    const sibling = join(dirname(ffmpegPath), process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe')
    if (existsSync(sibling)) ffprobePath = sibling
  }
  return { ffmpegPath: ffmpegPath || null, ffprobePath: ffprobePath || null }
}

/**
 * Run a bounded direct-argv `-version` probe. The executable path is passed to
 * spawn without a shell and is never embedded in a command string.
 */
export function probeMediaExecutable(file, kind, options = {}) {
  const timeoutMs = options.timeoutMs ?? PROBE_TIMEOUT_MS
  const base = kind === 'ffprobe' ? 'ffprobe' : 'ffmpeg'
  return new Promise(resolvePromise => {
    let child
    try {
      child = spawn(file, ['-version'], { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
      resolvePromise({ ok: false, reason: error?.code || 'spawn-failed' })
      return
    }
    let stdout = ''
    let stderr = ''
    let settled = false
    const finish = value => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolvePromise(value)
    }
    const timer = setTimeout(() => {
      try { child.kill() } catch {}
      finish({ ok: false, reason: 'timeout' })
    }, timeoutMs)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => { stdout = (stdout + chunk).slice(0, 65536) })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(0, 65536) })
    child.on('error', error => finish({ ok: false, reason: error?.code || 'spawn-failed' }))
    child.on('close', code => {
      if (code !== 0) { finish({ ok: false, reason: 'exit-code', exitCode: code }); return }
      const text = `${stdout}\n${stderr}`
      const match = new RegExp(`(?:^|\\n)\\s*${base}\\s+version\\s+(\\S+)`, 'i').exec(text)
      if (!match) { finish({ ok: false, reason: 'unrecognized-output' }); return }
      finish({ ok: true, version: match[1] })
    })
  })
}

/** Compute the SHA-256 of a file without loading it into memory. */
async function defaultHashFile(file) {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}

/**
 * Default HTTPS downloader. It refuses non-HTTPS URLs, follows a bounded number
 * of HTTPS redirects, enforces a byte ceiling and writes exclusively to the
 * caller's temporary destination. It returns { bytes, url }.
 */
async function defaultDownload({ url, destination, maxBytes = 512 * 1024 * 1024, timeoutMs = DOWNLOAD_TIMEOUT_MS, headers = {}, redirects = 5 }) {
  const visit = async (address, remaining) => {
    let parsed
    try { parsed = new URL(address) } catch { throw new Error('Invalid download address.') }
    if (parsed.protocol !== 'https:') throw new Error('Only HTTPS downloads are allowed.')
    const response = await new Promise((resolvePromise, rejectPromise) => {
      const request = https.get(parsed, {
        headers: { 'User-Agent': 'dsh-terminal-ambience', Accept: 'application/zip, application/octet-stream;q=0.9, */*;q=0.8', 'Accept-Encoding': 'identity', ...headers },
      }, resolvePromise)
      request.on('error', rejectPromise)
      request.setTimeout(timeoutMs, () => request.destroy(new Error('The download timed out.')))
    })
    const status = response.statusCode || 0
    if ([301, 302, 303, 307, 308].includes(status) && response.headers.location) {
      response.resume()
      if (remaining <= 0) throw new Error('Too many redirects.')
      return visit(new URL(response.headers.location, parsed).href, remaining - 1)
    }
    if (status !== 200) { response.resume(); throw new Error(`The download server returned HTTP ${status}.`) }
    const declared = Number(response.headers['content-length'])
    if (Number.isFinite(declared) && declared > maxBytes) { response.resume(); throw new Error('The download is larger than expected.') }
    let bytes = 0
    const limiter = new Transform({
      transform(chunk, encoding, callback) {
        bytes += chunk.length
        if (bytes > maxBytes) { callback(new Error('The download is larger than expected.')); return }
        callback(null, chunk)
      },
    })
    await pipeline(response, limiter, createWriteStream(destination, { flags: 'wx' }))
    return { bytes, url: parsed.href }
  }
  return visit(url, redirects)
}

/** Spawn a helper (tar) directly, capture bounded output and enforce a timeout. */
function runCaptured(command, args, timeoutMs = 300000, maxOutputBytes = 16 * 1024 * 1024) {
  return new Promise(resolvePromise => {
    let child
    try {
      child = spawn(command, args, { shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) {
      resolvePromise({ code: null, stdout: '', stderr: '', error })
      return
    }
    let stdout = ''
    let stderr = ''
    let size = 0
    let settled = false
    const finish = (code, error) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolvePromise({ code, stdout, stderr, error })
    }
    const timer = setTimeout(() => {
      try { child.kill() } catch {}
      finish(null, new Error('The extractor timed out.'))
    }, timeoutMs)
    child.stdout.setEncoding('utf8')
    child.stderr.setEncoding('utf8')
    child.stdout.on('data', chunk => {
      size += chunk.length
      if (size > maxOutputBytes) { try { child.kill() } catch {} ; finish(null, new Error('The extractor produced too much output.')); return }
      stdout += chunk
    })
    child.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-65536) })
    child.on('error', error => finish(null, error))
    child.on('close', code => finish(code, null))
  })
}

function tarExecutable() {
  if (process.platform === 'win32') {
    const root = process.env.SystemRoot || process.env.windir || 'C:\\Windows'
    const builtin = join(root, 'System32', 'tar.exe')
    if (existsSync(builtin)) return builtin
  }
  return 'tar'
}

function archiveSegments(member) {
  const cleaned = String(member).replace(/\\/gu, '/').replace(/^\.\//u, '')
  if (!cleaned || cleaned.includes('\0') || cleaned.startsWith('/') || /^[A-Za-z]:/u.test(cleaned)) return null
  const segments = cleaned.split('/')
  if (segments.some(segment => segment === '' || segment === '..')) return null
  return segments
}

/**
 * Extract only the whitelisted ffmpeg/ffprobe binaries from the provider archive
 * with the system bsdtar and copy them into destinationDir. Nothing else from
 * the archive is written to disk, and every chosen member path is validated.
 */
export async function extractFfmpegArchive({ archivePath, destinationDir, provider = FFMPEG_WINDOWS_PROVIDER }) {
  const tar = tarExecutable()
  const listed = await runCaptured(tar, ['-tf', archivePath], 120000)
  if (listed.error?.code === 'ENOENT') throw new AmbienceError('tool-install-failed', 500, 'The system tar extractor is not available.')
  if (listed.error) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive could not be read.')
  if (listed.code !== 0) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive is not a readable zip file.')
  const members = listed.stdout.split(/\r?\n/u).map(line => line.trim()).filter(Boolean)
  const required = [provider.binaries.ffmpeg, provider.binaries.ffprobe]
  const expected = required.map(name => `${provider.archiveRoot}/bin/${name}`)
  const selected = []
  for (let index = 0; index < required.length; index += 1) {
    const name = required[index]
    const exact = members.filter(member => member === expected[index])
    if (exact.length === 1) {
      const segments = archiveSegments(exact[0])
      if (!segments) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive contains an unsafe member path.')
      selected.push({ name, member: exact[0], segments })
      continue
    }
    if (exact.length > 1) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive contains duplicate tool entries.')
    const pattern = new RegExp(`(^|/)bin/${name.replace(/\./gu, '\\.')}$`, 'i')
    const candidates = members.filter(member => pattern.test(member.replace(/\\/gu, '/').replace(/^\.\//u, '')))
    if (candidates.length !== 1) throw new AmbienceError('tool-archive-invalid', 422, `The FFmpeg archive does not contain exactly one ${name} in a bin folder.`)
    const segments = archiveSegments(candidates[0])
    if (!segments) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive contains an unsafe member path.')
    selected.push({ name, member: candidates[0], segments })
  }
  const rawDir = join(dirname(destinationDir), `.extract-${randomUUID().slice(0, 8)}`)
  try {
    await mkdir(rawDir, { recursive: true })
    const extracted = await runCaptured(tar, ['-xf', archivePath, '-C', rawDir, ...selected.map(item => item.member)], 300000)
    if (extracted.error?.code === 'ENOENT') throw new AmbienceError('tool-install-failed', 500, 'The system tar extractor is not available.')
    if (extracted.error) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive could not be extracted.')
    if (extracted.code !== 0) throw new AmbienceError('tool-archive-invalid', 422, 'The FFmpeg archive is damaged or uses an unsupported format.')
    await mkdir(destinationDir, { recursive: true })
    for (const item of selected) {
      const sourcePath = join(rawDir, ...item.segments)
      const info = await lstat(sourcePath).catch(() => null)
      if (!info?.isFile()) throw new AmbienceError('tool-archive-invalid', 422, `The FFmpeg archive did not yield a regular ${item.name} file.`)
      if (info.size < MIN_EXTRACTED_BINARY_BYTES) throw new AmbienceError('tool-archive-invalid', 422, `The extracted ${item.name} is too small to be a real FFmpeg binary.`)
      await copyFile(sourcePath, join(destinationDir, item.name))
    }
  } finally {
    await rm(rawDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }).catch(() => {})
  }
  return { ffmpegPath: join(destinationDir, provider.binaries.ffmpeg), ffprobePath: join(destinationDir, provider.binaries.ffprobe) }
}

function describeError(error) {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return message.replace(/\s+/gu, ' ').trim().slice(0, 200) || 'unknown error'
}

/**
 * Create the per-plugin tools manager.
 *
 * Options:
 *   dataDir, ffmpegPath, ffprobePath   same meaning as createAmbienceLibrary
 *   env, platform, arch                 injectable environment (defaults to process.*)
 *   probe(file, kind, { platform, timeoutMs }) => { ok, version? }
 *   discover(env, platform) => { ffmpegPath, ffprobePath }
 *   download({ url, destination, maxBytes, timeoutMs, headers }) => { bytes?, url? }
 *   hashFile(path) => hex, extract({ archivePath, destinationDir, provider })
 *   rename / remove                     injectable fs operations for failure tests
 * The injectable dependencies let tests exercise success and failure paths
 * without external network or real executables.
 */
export function createMediaToolsManager(options = {}) {
  const env = options.env || process.env
  const platform = options.platform || process.platform
  const arch = options.arch || process.arch
  const dataDir = options.dataDir || defaultDataDir()
  const toolsFile = join(dataDir, 'tools.json')
  const toolsRoot = join(dataDir, 'tools')
  const ffmpegRoot = join(toolsRoot, 'ffmpeg')
  const provider = FFMPEG_WINDOWS_PROVIDER
  const probe = options.probe || probeMediaExecutable
  const discover = options.discover || ((envValue, platformValue) => discoverInstalledTools(envValue, platformValue, { includeEnv: false }))
  const download = options.download === undefined ? defaultDownload : options.download
  const hashFile = options.hashFile || defaultHashFile
  const extract = options.extract || extractFfmpegArchive
  const renamePath = options.rename || rename
  const removePath = options.remove || rm
  const probeTimeoutMs = options.probeTimeoutMs ?? PROBE_TIMEOUT_MS
  /**
   * Windows can transiently refuse a directory rename with EPERM/EACCES/EBUSY
   * while a freshly probed executable is still being scanned or released.
   * Retry only those transient codes; real failures surface immediately.
   */
  async function renameWithRetry(from, to) {
    const transient = new Set(['EPERM', 'EACCES', 'EBUSY'])
    for (let attempt = 1; ; attempt += 1) {
      try { return await renamePath(from, to) } catch (error) {
        if (!transient.has(error?.code) || attempt >= 12) throw error
        await new Promise(resolveWait => setTimeout(resolveWait, 200))
      }
    }
  }
  const downloadTimeoutMs = options.downloadTimeoutMs ?? DOWNLOAD_TIMEOUT_MS
  const supported = platform === provider.platform && arch === provider.arch
  const installable = supported && typeof download === 'function'
  const installReason = installable ? null : (supported ? 'download-unavailable' : 'unsupported-platform')
  const probeCache = new Map()
  let installing = false
  let tmpSequence = 0

  async function checkExecutable(file, kind, { fresh = false } = {}) {
    let info
    try { info = await stat(file) } catch { return { ok: false, reason: 'missing', version: null } }
    if (!info.isFile()) return { ok: false, reason: 'not-a-file', version: null }
    if (info.size <= 0) return { ok: false, reason: 'empty', version: null }
    const key = `${platform}|${kind}|${file}|${info.size}|${Math.trunc(info.mtimeMs)}`
    if (!fresh && probeCache.has(key)) return probeCache.get(key)
    let value
    try {
      const result = await probe(file, kind, { platform, timeoutMs: probeTimeoutMs })
      value = result?.ok
        ? { ok: true, version: typeof result.version === 'string' ? result.version : null }
        : { ok: false, reason: result?.reason || 'probe-failed', version: null }
    } catch {
      value = { ok: false, reason: 'probe-failed', version: null }
    }
    probeCache.set(key, value)
    return value
  }

  async function verifyPair(ffmpegPath, ffprobePath, options = {}) {
    const [ffmpeg, ffprobe] = await Promise.all([
      checkExecutable(ffmpegPath, 'ffmpeg', options),
      checkExecutable(ffprobePath, 'ffprobe', options),
    ])
    return { ok: ffmpeg.ok && ffprobe.ok, ffmpeg, ffprobe }
  }

  async function readChosen() {
    let raw
    try { raw = await readFile(toolsFile, 'utf8') } catch { return null }
    let value
    try { value = JSON.parse(raw) } catch { return null }
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null
    if (typeof value.ffmpegPath !== 'string' || !value.ffmpegPath.trim()) return null
    if (value.ffprobePath !== undefined && value.ffprobePath !== null && typeof value.ffprobePath !== 'string') return null
    return { ffmpegPath: value.ffmpegPath, ffprobePath: typeof value.ffprobePath === 'string' && value.ffprobePath.trim() ? value.ffprobePath : null }
  }

  /** Atomically replace tools.json: write a sibling temp file, fsync, then rename. */
  async function writeChosen(selection) {
    let handle = null
    let tmp = ''
    try {
      await mkdir(dataDir, { recursive: true })
      tmpSequence += 1
      tmp = `${toolsFile}.${process.pid}.${tmpSequence}.${randomUUID().slice(0, 8)}.tmp`
      handle = await open(tmp, 'wx', 0o600)
      await handle.writeFile(JSON.stringify({ version: 1, ffmpegPath: selection.ffmpegPath, ffprobePath: selection.ffprobePath || null }, null, 2) + '\n', 'utf8')
      try { await handle.sync() } catch {}
      await handle.close()
      handle = null
      await renamePath(tmp, toolsFile)
    } catch {
      if (handle) { try { await handle.close() } catch {} }
      if (tmp) await unlink(tmp).catch(() => {})
      throw new AmbienceError('tool-persist-failed', 500, 'Could not save the FFmpeg selection. The previous selection was kept.')
    }
  }

  async function resolveStoredPair(entry) {
    const ffmpegPath = await locateBinary(entry.ffmpegPath, 'ffmpeg', platform)
    if (!ffmpegPath) return null
    let ffprobePath
    if (entry.ffprobePath) {
      ffprobePath = await locateBinary(entry.ffprobePath, 'ffprobe', platform)
      if (!ffprobePath) return null
    } else {
      ffprobePath = await siblingFfprobe(ffmpegPath, platform)
      if (!ffprobePath) return null
    }
    return { ffmpegPath, ffprobePath }
  }

  /** Explicit test overrides and DSH_TERMINAL_AMBIENCE_FFMPEG are tried first. */
  async function resolveEnvironment() {
    const optionFfmpeg = cleanPathInput(options.ffmpegPath)
    const optionFfprobe = cleanPathInput(options.ffprobePath)
    const envFfmpeg = cleanPathInput(env.DSH_TERMINAL_AMBIENCE_FFMPEG)
    if (!optionFfmpeg && !optionFfprobe && !envFfmpeg) return { configured: false }
    // Explicit callers (createAmbienceLibrary's test overrides) are authoritative:
    // a broken explicit pair means unavailable rather than a silent fallback.
    // A stale DSH_TERMINAL_AMBIENCE_FFMPEG environment variable, like the old
    // resolver, is skipped so chosen/discovered/managed tools can still be used.
    const authoritative = Boolean(optionFfmpeg || optionFfprobe)
    const fail = () => ({ configured: true, authoritative, available: false })
    let ffmpegPath = null
    let ffprobePath = null
    const ffmpegRaw = optionFfmpeg || envFfmpeg
    if (ffmpegRaw) {
      ffmpegPath = await locateBinary(ffmpegRaw, 'ffmpeg', platform)
      if (!ffmpegPath) return fail()
    }
    if (optionFfprobe) {
      ffprobePath = await locateBinary(optionFfprobe, 'ffprobe', platform)
      if (!ffprobePath) return fail()
      if (!ffmpegPath) ffmpegPath = await firstRegularFile(dirname(ffprobePath), executableNames('ffmpeg', platform))
      if (!ffmpegPath) return fail()
    } else if (ffmpegPath) {
      ffprobePath = await siblingFfprobe(ffmpegPath, platform)
      if (!ffprobePath) return fail()
    }
    if (!ffmpegPath || !ffprobePath) return fail()
    const verified = await verifyPair(ffmpegPath, ffprobePath)
    if (!verified.ok) return fail()
    return { configured: true, authoritative, available: true, ffmpegPath, ffprobePath }
  }

  async function resolveDiscoveredTools() {
    let found
    try { found = await discover(env, platform) } catch { return null }
    if (!found || typeof found !== 'object') return null
    let ffmpegPath = found.ffmpegPath ? await locateBinary(found.ffmpegPath, 'ffmpeg', platform) : null
    let ffprobePath = found.ffprobePath ? await locateBinary(found.ffprobePath, 'ffprobe', platform) : null
    if (ffmpegPath && !ffprobePath) ffprobePath = await siblingFfprobe(ffmpegPath, platform)
    if (!ffmpegPath || !ffprobePath) return null
    const verified = await verifyPair(ffmpegPath, ffprobePath)
    if (!verified.ok) return null
    return { ffmpegPath, ffprobePath }
  }

  async function findManagedTools() {
    let entries
    try { entries = await readdir(ffmpegRoot, { withFileTypes: true }) } catch { return null }
    const dirs = entries.filter(entry => entry.isDirectory() && !entry.name.startsWith('.')).map(entry => entry.name)
    if (!dirs.length) return null
    const ordered = []
    if (dirs.includes(provider.versionDir)) ordered.push(provider.versionDir)
    for (const name of dirs.filter(item => item !== provider.versionDir).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))) ordered.push(name)
    for (const name of ordered) {
      const binDir = join(ffmpegRoot, name, 'bin')
      const ffmpegPath = await firstRegularFile(binDir, executableNames('ffmpeg', platform))
      const ffprobePath = await firstRegularFile(binDir, executableNames('ffprobe', platform))
      if (!ffmpegPath || !ffprobePath) continue
      const verified = await verifyPair(ffmpegPath, ffprobePath)
      if (verified.ok) return { ffmpegPath, ffprobePath, versionDir: name }
    }
    return null
  }

  async function resolveAll() {
    const [chosen, managed, environment] = await Promise.all([readChosen(), findManagedTools(), resolveEnvironment()])
    const chosenPath = chosen ? chosen.ffmpegPath : null
    const extras = { chosenPath, managedAvailable: Boolean(managed) }
    if (environment.configured && environment.available) return { kind: 'available', source: 'env', ffmpegPath: environment.ffmpegPath, ffprobePath: environment.ffprobePath, ...extras }
    if (environment.configured && environment.authoritative) return { kind: 'unavailable', ...extras }
    if (chosen) {
      const stored = await resolveStoredPair(chosen)
      if (stored) {
        const verified = await verifyPair(stored.ffmpegPath, stored.ffprobePath)
        if (verified.ok) return { kind: 'available', source: 'chosen', ffmpegPath: stored.ffmpegPath, ffprobePath: stored.ffprobePath, ...extras }
      }
    }
    const discovered = await resolveDiscoveredTools()
    if (discovered) return { kind: 'available', source: 'discovered', ...discovered, ...extras }
    if (managed) return { kind: 'available', source: 'managed', ffmpegPath: managed.ffmpegPath, ffprobePath: managed.ffprobePath, ...extras }
    return { kind: 'unavailable', ...extras }
  }

  function statusFrom(resolved) {
    return {
      available: resolved.kind === 'available',
      ffmpegPath: resolved.kind === 'available' ? resolved.ffmpegPath : null,
      ffprobePath: resolved.kind === 'available' ? resolved.ffprobePath : null,
      source: resolved.kind === 'available' ? resolved.source : null,
      chosenPath: resolved.chosenPath ?? null,
      managedAvailable: Boolean(resolved.managedAvailable),
      canInstall: installable,
      platform,
      arch,
      reason: installReason,
      installLabel: installable ? provider.installLabel : null,
    }
  }

  async function status() {
    return statusFrom(await resolveAll())
  }

  /** Validate ffmpeg/ffprobe, persist the resolved selection, then re-resolve. */
  async function select(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new AmbienceError('tool-path-invalid', 400, 'Provide the ffmpeg path as a JSON string.')
    }
    const rawFfmpeg = payload.ffmpegPath
    if (typeof rawFfmpeg !== 'string' || !cleanPathInput(rawFfmpeg)) {
      throw new AmbienceError('tool-path-invalid', 400, 'Enter the path to ffmpeg, or to the folder that contains ffmpeg.exe.')
    }
    const rawFfprobeInput = payload.ffprobePath
    if (rawFfprobeInput !== undefined && rawFfprobeInput !== null && typeof rawFfprobeInput !== 'string') {
      throw new AmbienceError('tool-path-invalid', 400, 'The ffprobe path must be a string when provided.')
    }
    const rawFfprobe = typeof rawFfprobeInput === 'string' ? cleanPathInput(rawFfprobeInput) : ''
    const requestedFfmpeg = cleanPathInput(rawFfmpeg)
    const ffmpegPath = await locateBinary(requestedFfmpeg, 'ffmpeg', platform)
    if (!ffmpegPath) {
      throw new AmbienceError('tool-not-found', 404, `Could not find FFmpeg at "${requestedFfmpeg}". Check the path and try again.`)
    }
    const ffmpegProbe = await checkExecutable(ffmpegPath, 'ffmpeg', { fresh: true })
    if (!ffmpegProbe.ok) {
      throw new AmbienceError('tool-invalid', 422, 'The selected ffmpeg did not pass its -version check. Choose a working FFmpeg build.')
    }
    let ffprobePath
    let explicitFfprobe = false
    if (rawFfprobe) {
      ffprobePath = await locateBinary(rawFfprobe, 'ffprobe', platform)
      if (!ffprobePath) {
        throw new AmbienceError('tool-not-found', 404, `Could not find ffprobe at "${rawFfprobe}". Check the path and try again.`)
      }
      explicitFfprobe = true
    } else {
      ffprobePath = await siblingFfprobe(ffmpegPath, platform)
      if (!ffprobePath) {
        throw new AmbienceError('tool-missing-ffprobe', 422, 'ffprobe was not found next to ffmpeg. Put ffprobe.exe in the same folder or provide its path.')
      }
    }
    const ffprobeProbe = await checkExecutable(ffprobePath, 'ffprobe', { fresh: true })
    if (!ffprobeProbe.ok) {
      throw new AmbienceError('tool-invalid', 422, 'The selected ffprobe did not pass its -version check. Choose a working FFmpeg build.')
    }
    await writeChosen({ ffmpegPath, ffprobePath: explicitFfprobe ? ffprobePath : null })
    return status()
  }

  /** Remove the persisted manual selection; managed files are never touched. */
  async function clearSelection() {
    try { await unlink(toolsFile) } catch (error) {
      if (error?.code !== 'ENOENT') throw new AmbienceError('tool-persist-failed', 500, 'Could not clear the saved FFmpeg selection.')
    }
    probeCache.clear()
    return status()
  }

  async function performInstall() {
    await mkdir(ffmpegRoot, { recursive: true })
    tmpSequence += 1
    const suffix = `${process.pid}-${tmpSequence}-${randomUUID().slice(0, 8)}`
    const stagingRoot = join(ffmpegRoot, `.staging-${suffix}`)
    const archivePath = join(stagingRoot, 'ffmpeg.zip')
    const stagedPackage = join(stagingRoot, 'package')
    const stagedBin = join(stagedPackage, 'bin')
    const targetDir = join(ffmpegRoot, provider.versionDir)
    let backupDir = null
    let backupActive = false
    try {
      await mkdir(stagingRoot, { recursive: true })
      try {
        await download({ url: provider.url, destination: archivePath, maxBytes: provider.sizeBytes + DOWNLOAD_SLACK_BYTES, timeoutMs: downloadTimeoutMs })
      } catch (error) {
        throw new AmbienceError('tool-download-failed', 502, `Could not download FFmpeg: ${describeError(error)}`)
      }
      const archiveInfo = await stat(archivePath).catch(() => null)
      if (!archiveInfo?.isFile() || archiveInfo.size <= 0) throw new AmbienceError('tool-download-failed', 502, 'The FFmpeg download did not produce an archive.')
      if (archiveInfo.size > provider.sizeBytes + DOWNLOAD_SLACK_BYTES) throw new AmbienceError('tool-download-failed', 502, 'The downloaded FFmpeg archive is larger than expected.')
      let actualHash
      try { actualHash = String(await hashFile(archivePath)).trim().toLowerCase() } catch {
        throw new AmbienceError('tool-install-failed', 500, 'Could not compute the SHA-256 checksum of the downloaded FFmpeg archive.')
      }
      if (actualHash !== provider.sha256.toLowerCase()) {
        throw new AmbienceError('tool-checksum-mismatch', 422, 'The downloaded FFmpeg archive did not match the pinned SHA-256 checksum. Nothing was installed.')
      }
      try {
        await extract({ archivePath, destinationDir: stagedBin, provider, platform, stagingRoot })
      } catch (error) {
        if (error instanceof AmbienceError) throw error
        throw new AmbienceError('tool-archive-invalid', 422, `The downloaded FFmpeg archive could not be extracted: ${describeError(error)}`)
      }
      const extractedFfmpeg = join(stagedBin, provider.binaries.ffmpeg)
      const extractedFfprobe = join(stagedBin, provider.binaries.ffprobe)
      for (const file of [extractedFfmpeg, extractedFfprobe]) {
        const info = await regularFileInfo(file)
        if (!info || info.size <= 0) throw new AmbienceError('tool-archive-invalid', 422, 'The downloaded FFmpeg archive did not contain usable ffmpeg and ffprobe binaries.')
      }
      const verified = await verifyPair(extractedFfmpeg, extractedFfprobe, { fresh: true })
      if (!verified.ok) throw new AmbienceError('tool-archive-invalid', 422, 'The extracted FFmpeg binaries did not pass their -version checks.')
      try {
        const existing = await stat(targetDir).catch(() => null)
        if (existing) {
          backupDir = join(ffmpegRoot, `.backup-${provider.versionDir}-${randomUUID().slice(0, 8)}`)
          await renameWithRetry(targetDir, backupDir)
          backupActive = true
        }
        try {
          await renameWithRetry(stagedPackage, targetDir)
        } catch {
          if (backupActive && backupDir) {
            try { await renameWithRetry(backupDir, targetDir); backupActive = false } catch {}
          }
          throw new AmbienceError('tool-install-failed', 500, 'Could not publish the downloaded FFmpeg tools. The previous tools were kept.')
        }
        if (backupActive && backupDir) {
          await removePath(backupDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }).catch(() => {})
          backupActive = false
        }
      } catch (error) {
        if (error instanceof AmbienceError) throw error
        throw new AmbienceError('tool-install-failed', 500, 'Could not publish the downloaded FFmpeg tools. The previous tools were kept.')
      }
    } finally {
      await removePath(stagingRoot, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }).catch(() => {})
      if (backupActive && backupDir) {
        // Restore a previous install if anything threw before the publish completed.
        const existingTarget = await stat(targetDir).catch(() => null)
        if (!existingTarget) await renameWithRetry(backupDir, targetDir).catch(() => {})
        else await removePath(backupDir, { recursive: true, force: true }).catch(() => {})
      }
    }
    probeCache.clear()
  }

  /** One synchronous one-click install at a time; concurrent calls get 409 busy. */
  async function install() {
    if (!installable) {
      const statusCode = supported ? 400 : 501
      throw new AmbienceError('tool-install-unavailable', statusCode, supported ? 'One-click FFmpeg install is not available in this build.' : 'One-click FFmpeg install is only available on Windows x64. Install FFmpeg yourself or choose an existing ffmpeg path.')
    }
    if (installing) throw new AmbienceError('tool-install-busy', 409, 'An FFmpeg download is already in progress. Wait for it to finish.')
    installing = true
    try {
      await performInstall()
    } finally {
      installing = false
    }
    return status()
  }

  return {
    dataDir,
    toolsFile,
    toolsRoot,
    ffmpegRoot,
    provider,
    canInstall: installable,
    installReason,
    installLabel: installable ? provider.installLabel : null,
    status,
    select,
    clearSelection,
    install,
    invalidateProbes() { probeCache.clear() },
  }
}

export default createMediaToolsManager
