import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const run = args => spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit' })

for (const file of ['index.js', 'client.js', 'media-library.js', 'media-tools.js']) {
  console.log('\n--- node --check ' + file + ' ---')
  const result = run(['--check', file])
  if (result.error) console.error(result.error)
  if (result.status !== 0) process.exit(result.status ?? 1)
}

for (const file of ['host.test.mjs', 'image-mode.test.mjs', 'api.test.mjs', 'library.test.mjs', 'media-tools.test.mjs', 'client-contract.test.mjs', 'client-behavior.test.mjs']) {
  console.log('\n--- ' + file + ' ---')
  const result = run([join('test', file)])
  if (result.error) console.error(result.error)
  if (result.status !== 0) process.exit(result.status ?? 1)
}