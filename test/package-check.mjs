import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = file => readFile(join(root, file), 'utf8')
const pkg = JSON.parse(await read('package.json'))
const source = await read('client.js')
const patch = await read('cordis.patch.yml')

assert.equal(pkg.name, 'dsh-terminal-beautify')
assert.match(pkg.version, /^\d+\.\d+\.\d+$/)
assert.equal(pkg.private, undefined, 'a public package must not be private')
assert.equal(pkg.license, 'MIT')
assert.equal(pkg.repository.url, 'git+https://github.com/tkochj/dsh-terminal-beautify.git')
assert.equal(pkg.homepage, 'https://github.com/tkochj/dsh-terminal-beautify#readme')
assert.equal(pkg.bugs.url, 'https://github.com/tkochj/dsh-terminal-beautify/issues')
assert.equal(source.match(/__ModuleLoader__\.load\(\{\n\s+id: '([^']+)'/)?.[1], pkg.name, 'browser module id must equal the published package name')
assert.ok(patch.includes("name: '" + pkg.name + "'"), 'Cordis patch must install the public package name')
assert.ok(!source.includes('@local/'), 'no private @local scope references remain in the client')
assert.ok(!patch.includes('@local/'), 'no private @local scope references remain in the patch')
for (const file of pkg.files) {
  const target = join(root, file)
  if (file === 'locale') { await access(join(target, 'en.json'), constants.R_OK); await access(join(target, 'zh.json'), constants.R_OK); continue }
  await access(target, constants.R_OK)
}
const video = await readFile(join(root, 'assets', 'ambience.mp4'))
assert.ok(video.length > 100000, 'bundled Miku video must be present')
assert.equal(video.subarray(4, 8).toString('ascii'), 'ftyp')
const poster = await readFile(join(root, 'assets', 'poster.webp'))
assert.equal(poster.subarray(0, 4).toString('ascii'), 'RIFF')
assert.equal(poster.subarray(8, 12).toString('ascii'), 'WEBP')
assert.ok(poster.length > 10000, 'bundled Miku poster must be present')
console.log('package-check: dsh-terminal-beautify@' + pkg.version + ' with bundled builtin-miku assets')
