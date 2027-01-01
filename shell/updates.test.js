import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkManifest, digest, stage } from './updates.js'
import { initialGame } from './deferred.js'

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

const song = 'haven/music/bellhart.json'
const area = 'audio/alder.json'

async function bundle(t, recordings, dev = true) {
  // Node doesn't import blob URLs. Stand in for the browser's module URL
  // only, leaving the full boot verification and patch path in place.
  t.mock.method(URL, 'createObjectURL', () => 'data:text/javascript,export const level = 1')
  const sources = { ...current.sources, ...recordings }
  const files = { ...current.manifest.files }
  for (const [name, text] of Object.entries(recordings)) files[name] = await hash(text)
  return { dev, manifest: { ...current.manifest, files }, sources }
}

test('local launches omit supported recording bodies and keep the complete manifest', async t => {
  const game = await bundle(t, {
    [song]: 'song', [area]: 'area', 'audio/dunlin.json': 'road', 'audio/latch.json': 'jetty',
    'audio/haven.json': 'effects', 'haven/art/hero.json': 'art', 'haven/music/charts/intro.json': 'chart'
  })
  const page = initialGame(game)
  assert.equal(page.manifest, game.manifest)
  assert.deepEqual(Object.keys(game.sources).filter(name => !(name in page.sources)), [song, area, 'audio/dunlin.json', 'audio/latch.json'])
  const portable = { ...game, dev: false }
  assert.equal(initialGame(portable), portable)
  for (const initial of [portable, game]) {
    const build = await stage(null, initial.manifest, () => assert.fail('unexpected fetch'), initial)
    assert.deepEqual(build.sources, game.sources)
    assert.equal(await build.readSource(song), 'song')
    assert.equal(await build.readSource('ui.css'), 'before')
  }
  await assert.rejects(stage(null, page.manifest, null, { ...page, dev: false }), /Missing game file/)
  delete page.sources['audio/haven.json']
  await assert.rejects(stage(null, page.manifest, null, page), /Missing game file/)
})

test('hosted launches keep production endpoints and allow only specified recordings to be absent', async t => {
  const dry='audio/dry.json'
  const game=await bundle(t,{[song]:'song',[dry]:'mill','audio/night.json':'night'},false)
  const hosted=initialGame({...game,streaming:true})
  assert.equal(hosted.dev,false)
  assert.equal(hosted.sources['audio/night.json'],'night')
  assert.equal(hosted.sources[dry],undefined)
  let calls=0
  const fetch=async(hash,name)=>{calls++;return bytes(game.sources[name])}
  const live=await stage(null,hosted.manifest,fetch,hosted)
  assert.equal(calls,0)
  const next=await stage(live,{...game.manifest,revision:'bcdef1234'},fetch)
  const boot=await stage(null,next.manifest,fetch,{sources:next.sources,streaming:true})
  assert.equal(calls,0)
  assert.equal(await boot.readSource(dry),'mill')
  assert.equal(calls,1)
  await assert.rejects(stage(null,next.manifest,fetch,{sources:next.sources}),/Missing game file/)
  delete hosted.sources['audio/night.json']
  await assert.rejects(stage(null,hosted.manifest,fetch,hosted),/Missing game file/)
  assert.equal(calls,1)
})

test('deferred reads validate bytes, retry failures and share one request across worlds and patches', async t => {
  const page = initialGame(await bundle(t, { [area]: 'day', [song]: 'day' }))
  const requests = []
  const getFile = async h => {
    requests.push(h)
    return bytes(requests.length === 1 ? 'corrupt' : 'day')
  }
  const build = await stage(null, page.manifest, getFile, page)
  await assert.rejects(build.readSource('constructor'), /Unknown game file/)
  await assert.rejects(build.readSource('../audio/alder.json'), /Unknown game file/)
  assert.deepEqual(requests, [])
  await assert.rejects(build.readSource(area), /Checksum mismatch/)
  const first = build.readSource(song)
  const second = build.readSource(area)
  const patch = { ...page.manifest, files: { ...page.manifest.files, 'ui.css': await hash('after') } }
  const next = await stage(build, patch, async h => {
    assert.equal(h, patch.files['ui.css'])
    return bytes('after')
  })
  assert.deepEqual(await Promise.all([first, second, next.readSource(song)]), ['day', 'day', 'day'])
  assert.deepEqual(requests, [page.manifest.files[song], page.manifest.files[song]])
  assert.equal(await next.readSource('ui.css'), 'after')
  assert.equal(await build.readSource('ui.css'), 'before')
  assert.equal(next.sources[area], undefined)
})

test('a patch verifies new and changed recordings before install and pins old readers to old content', async t => {
  const page = initialGame(await bundle(t, { [song]: 'old', [area]: 'road' }))
  const old = await stage(null, page.manifest, async h => {
    assert.equal(h, page.manifest.files[song])
    return bytes('old')
  }, page)
  const added = 'haven/music/duet.json'
  const files = { ...page.manifest.files, [song]: await hash('new'), [added]: await hash('other') }
  delete files[area]
  const patch = { ...page.manifest, files }
  await assert.rejects(stage(old, patch, async () => bytes('bad')), /Checksum mismatch/)
  const calls = []
  const next = await stage(old, patch, async (h, name) => {
    calls.push(h)
    return bytes(name === song ? 'new' : 'other')
  })
  assert.deepEqual(calls, [files[song], files[added]])
  assert.equal(next.deferred.size, 0)
  assert.equal(await next.readSource(song), 'new')
  assert.equal(await next.readSource(added), 'other')
  await assert.rejects(next.readSource(area), /Unknown game file/)
  assert.equal(await old.readSource(song), 'old')
})

test('many songs do not retain all previously fetched text', async t => {
  const recordings = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`haven/music/track-${i}.json`, String(i)]))
  const page = initialGame(await bundle(t, recordings))
  const hits = []
  const build = await stage(null, page.manifest, async (_, name) => {
    hits.push(name)
    return bytes(recordings[name])
  }, page)
  const names = Object.keys(recordings)
  for (const name of names) assert.equal(await build.readSource(name), recordings[name])
  await build.readSource(names.at(-1))
  await build.readSource(names[0])
  assert.deepEqual(hits, [...names, names[0]])
})
