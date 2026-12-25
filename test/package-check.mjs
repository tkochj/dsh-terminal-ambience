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
assert.equal(pkg.type, 'module')
assert.equal(pkg.main, './index.js')
assert.equal(pkg.exports?.['.'], './index.js', 'root export must point at the host entry')
assert.equal(pkg.exports?.['./client'], './client.js', 'client export must point at the browser module')
assert.equal(pkg.exports?.['./icon'], './icon.svg')
assert.equal(pkg.exports?.['./package.json'], './package.json')
assert.equal(pkg.exports?.['./locale/*.json'], './locale/*.json')
assert.equal(typeof pkg.engines?.dsh, 'string', 'engines.dsh must be declared')
assert.ok(pkg.engines.dsh.trim().length > 0 && !/\bworkspace:/.test(pkg.engines.dsh), 'engines.dsh must be a semver range')
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
assert.equal(pkg.dsh?.client?.platform, 'web', 'Desktop and Web share the web renderer client module')
assert.equal(pkg.dsh?.client?.immediately, true)
assert.ok(Array.isArray(pkg.dsh?.client?.inject) && pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-layout'))
assert.equal(source.match(/__ModuleLoader__\.load\(\{\n\s+id: '([^']+)'/)?.[1], pkg.name, 'browser module id must equal the published package name')
assert.ok(patch.includes("name: '" + pkg.name + "'"), 'Cordis patch must install the public package name')
assert.ok(!source.includes('@local/'), 'no private @local scope references remain in the client')
assert.ok(!patch.includes('@local/'), 'no private @local scope references remain in the patch')
for (const file of pkg.files) {
  const target = join(root, file)
  if (file === 'locale') {
    for (const language of ['en', 'zh']) {
      const dictionary = JSON.parse(await read('locale/' + language + '.json'))
      assert.ok(dictionary && typeof dictionary === 'object' && !Array.isArray(dictionary), 'locale JSON must parse to an object: ' + language)
      assert.ok(typeof dictionary.meta?.title === 'string' && dictionary.meta.title.trim().length > 0, 'locale meta.title is required: ' + language)
      assert.ok(typeof dictionary.meta?.description === 'string' && dictionary.meta.description.trim().length > 0, 'locale meta.description is required: ' + language)
    }
    continue
  }
  await access(target, constants.R_OK)
}
const shipped = new Set(pkg.files)
for (const [key, target] of Object.entries(pkg.exports)) {
  if (key === './package.json') continue
  if (key === './locale/*.json') { assert.ok(shipped.has('locale'), 'locale directory must ship for locale JSON exports'); continue }
  assert.ok(shipped.has(target.replace(/^\.\//, '')), 'export target must be listed in files: ' + key + ' -> ' + target)
  await access(join(root, target), constants.R_OK)
}
for (const file of ['index.js', 'media-library.js', 'media-tools.js']) {
  const runtime = await read(file)
  for (const match of runtime.matchAll(/\bfrom\s+'(\.[^']+)'/g)) {
    assert.ok(shipped.has(match[1].replace(/^\.\//, '')), file + ' imports a module that is not in files: ' + match[1])
  }
}
const video = await readFile(join(root, 'assets', 'ambience.mp4'))
assert.ok(video.length > 100000, 'bundled Miku video must be present')
assert.equal(video.subarray(4, 8).toString('ascii'), 'ftyp')
const poster = await readFile(join(root, 'assets', 'poster.webp'))
assert.equal(poster.subarray(0, 4).toString('ascii'), 'RIFF')
assert.equal(poster.subarray(8, 12).toString('ascii'), 'WEBP')
assert.ok(poster.length > 10000, 'bundled Miku poster must be present')
console.log('package-check: dsh-terminal-beautify@' + pkg.version + ' with bundled builtin-miku assets')
