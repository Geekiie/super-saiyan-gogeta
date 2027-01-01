import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkManifest, digest, stage } from './updates.js'

const bytes = str => new TextEncoder().encode(str)
const hash = text => digest(bytes(text))
const current = {
  sources: { 'runtime.js': 'export const level = 1', 'ui.css': 'before', 'old.json': '{}' },
  modules: { 'runtime.js': { level: 1 } }
}
const runtime = await hash(current.sources['runtime.js'])
current.manifest = {
  version: 1, revision: 'a'.repeat(40), builtAt: 1,
  files: { 'runtime.js': runtime, 'ui.css': await hash('before'), 'old.json': await hash('{}') }
}

test('a patch reuses unchanged modules, downloads each new hash once and removes old files', async () => {
  const changed = await hash('after')
  const next = {
    ...current.manifest, revision: 'b'.repeat(40), builtAt: 2,
    files: { 'runtime.js': runtime, 'ui.css': changed, 'copy.css': changed }
  }
  const requests = []
  const patch = await stage(current, next, async h => {
    requests.push(h)
    return bytes('after')
  })
  assert.deepEqual(requests, [changed])
  assert.equal(patch.modules['runtime.js'], current.modules['runtime.js'])
  assert.equal(patch.sources['ui.css'], 'after')
  assert.equal(patch.sources['copy.css'], 'after')
  assert.equal(patch.sources['old.json'], undefined)
  assert.equal(current.sources['ui.css'], 'before')
})

test('invalid files fail before installation and preserve the current build', async () => {
  const next = { ...current.manifest, files: { 'runtime.js': runtime, 'ui.css': await hash('after') } }
  await assert.rejects(stage(current, next, async () => bytes('bad')), /Checksum mismatch/)
  assert.equal(current.sources['ui.css'], 'before')
  assert.throws(() => checkManifest({ ...next, version: 2 }), /Unsupported/)
  assert.throws(() => checkManifest({ ...next, files: { ...next.files, '../app.js': runtime } }), /Invalid/)
})
