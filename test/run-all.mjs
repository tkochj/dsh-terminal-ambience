import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const run = args => spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' })
const failures = []
const step = (label, args) => {
  const result = run(args)
  if (result.error) { console.error(result.error); failures.push(label); return }
  if (result.status !== 0) failures.push(label)
}

for (const file of ['index.js', 'client.js', 'media-library.js', 'media-tools.js']) {
  console.log('\n--- node --check ' + file + ' ---')
  step('node --check ' + file, ['--check', file])
}

// Discover every test file so new regression suites cannot be left out of `npm test`.
const tests = readdirSync(join(root, 'test')).filter(name => name.endsWith('.test.mjs')).sort()
for (const file of tests) {
  console.log('\n--- ' + file + ' ---')
  step(file, [join('test', file)])
}

console.log('\n--- package-check.mjs ---')
step('package-check.mjs', [join('test', 'package-check.mjs')])

if (failures.length > 0) {
  console.error('\nrun-all: ' + failures.length + ' step(s) failed: ' + failures.join(', '))
  process.exit(1)
}
console.log('\nrun-all: all ' + (4 + tests.length + 1) + ' steps passed')
