import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import sharp from 'sharp'
import { press, readSheet, sheet } from '../tools/haven/pixels/press.js'

const order = ['front', 'quarter', 'side', 'turn', 'back', 'blinkFront', 'blinkQuarter', 'blinkSide', 'braced']
const row = '.'.repeat(32)

// Test marks at frame boundaries and the shared anchor. Include duplicate
// swatches, two almost identical colors and opaque black beside transparency.
function sample(n = order.length) {
  const frames = {}
  for (const name of order.slice(0, n).reverse()) {
    const rows = Array(32).fill(row)
    rows[order.indexOf(name)] = 'x' + '.'.repeat(30) + 'y'
    rows[20] = '.'.repeat(15) + 'zax' + '.'.repeat(14)
    frames[name] = rows
  }
  return { palette: { x: '#FFCC00', y: '#ffcc01', z: '#000000', a: '#ffcc00', u: '#111111' }, frames }
}

async function repaint(png, rgba, x = 16, y = 20) {
  const { info, data } = await sharp(png).raw().toBuffer({ resolveWithObject: true })
  data.set(rgba, 4 * (info.width * y + x))
  return sharp(data, { raw: info }).png().toBuffer()
}

test('Every authored head survives indexed export and import without a changed pixel', async () => {
  const dir = new URL('../tools/haven/pixels/art/', import.meta.url)
  const roles = (await readdir(dir)).filter(file => file.endsWith('.js'))
  assert.ok(roles.length > 0)
  for (const file of roles) {
    const { default: head } = await import(new URL(file, dir))
    assert.deepEqual(await readSheet(head, sheet(head)), head, file)
  }
})

test('Indexed sheets preserve exact swatches, zero alpha and frame order', async () => {
  for (const count of [5, 6, 9]) {
    const head = sample(count)
    const png = sheet(head)
    const meta = await sharp(png).metadata()
    assert.equal(meta.isPalette, true)
    assert.equal(meta.width, count * 32)
    assert.equal(meta.height, 32)
    assert.equal(meta.hasAlpha, true)
    assert.deepEqual(png.subarray(41, 59), Buffer.from('000000ffcc00ffcc01000000ffcc00111111', 'hex'))
    assert.deepEqual(await readSheet(head, png), head)
    assert.deepEqual(sheet(await readSheet(head, png)), png)
    const pixels = await sharp(png).raw().toBuffer()
    for (let i = 0; i < count; i++) {
      const at = 4 * (i * meta.width + i * 32)
      assert.deepEqual([...pixels.subarray(at, at + 8)], [255, 204, 0, 255, 0, 0, 0, 0])
      assert.deepEqual([...pixels.subarray(at + 124, at + 128)], [255, 204, 1, 255])
    }
  }
})

test('Malformed art is rejected with the location of the problem', () => {
  const head = sample(5)
  head.frames.side[5] = row.slice(1)
  assert.throws(() => sheet(head), /side row 5/)
  head.frames.side[5] += '!'
  assert.throws(() => sheet(head), /side \(31,5\) unknown symbol !/)
  head.frames.side[5] = row
  head.palette['.'] = '#123456'
  assert.throws(() => sheet(head), /Invalid palette symbol/)
  delete head.palette['.']
  head.frames.turn.fill(row)
  assert.throws(() => sheet(head), /turn is empty/)
  delete head.frames.back
  assert.throws(() => sheet(head), /Missing frame back/)
})

test('RGBA edits can erase ink but cannot silently add colors, blend or resize', async () => {
  const head = sample(5)
  const png = sheet(head)
  const erased = await repaint(png, [5, 80, 125, 0])
  const result = await readSheet(head, erased)
  assert.equal(result.frames.front[20][16], '.')
  assert.deepEqual(result.palette, head.palette)
  const partial = await repaint(png, [255, 204, 1, 250], 80)
  await assert.rejects(readSheet(head, partial, true), /side \(16,20\) partial alpha 250/)
  const changed = await repaint(png, [10, 20, 30, 255])
  await assert.rejects(readSheet(head, changed), /new color #0a141e/)
  const allowed = await readSheet(head, changed, true)
  assert.equal(allowed.palette.b, '#0a141e')
  assert.equal(allowed.frames.front[20][16], 'b')
  assert.deepEqual(await readSheet(allowed, sheet(allowed)), allowed)
  await assert.rejects(readSheet(head, sheet(sample(6))), /160×32 PNG/)
  await assert.rejects(readSheet(head, await sharp(png).removeAlpha().png().toBuffer()), /transparency/)
  const flattened = sample(5)
  flattened.frames.front.fill('z'.repeat(32))
  await assert.rejects(readSheet(head, sheet(flattened)), /front lost its transparent background/)
  assert.deepEqual(head, sample(5))
})

test('Build, stale-file check, rejected edit, PNG import and rebuild use isolated art', async t => {
  const output = resolve(import.meta.dirname, '../output')
  await mkdir(output, { recursive: true })
  const out = await mkdtemp(join(output, 'pixel-test-'))
  t.after(() => rm(out, { recursive: true }))
  const source = join(out, 'sources')
  await mkdir(source)
  const original = 'export default ' + JSON.stringify(sample(5))
  const file = join(source, 'actor.js')
  await writeFile(file, original)
  await writeFile(join(source, 'second.js'), original)
  const options = { source, out }
  const check = { ...options, check: true }
  const edit = { ...options, importRole: 'actor' }
  const base = join(out, 'art/haven/heads/actor')
  const json = join(out, 'game/haven/heads.json')
  const preview = join(out, 'cast.png')
  await press({ ...options, preview })
  const result = await sharp(preview).raw().toBuffer({ resolveWithObject: true })
  assert.equal(result.info.width, 9 * 32 * 4)
  assert.equal(result.info.height, 2 * 32 * 4)
  assert.deepEqual([...result.data.subarray(0, 12)], Array(4).fill([255, 204, 0]).flat())
  await assert.rejects(press({ ...options, preview: base + '.png' }), /outside the exported sheets/)
  await assert.rejects(press(check), /Missing or stale/)
  assert.deepEqual(await press(options), ['actor', 'second'])
  await press(check)
  assert.deepEqual(JSON.parse(await readFile(json)), { actor: sample(5), second: sample(5) })
  assert.match(await readFile(base + '.gpl', 'utf8'), /255 204   1\ty/)
  await press(edit)
  assert.equal(await readFile(file, 'utf8'), original)
  const png = await readFile(base + '.png')
  await writeFile(base + '.png', await repaint(png, [1, 1, 1, 255]))
  await assert.rejects(press(edit), /actor .*new color/)
  assert.equal(await readFile(file, 'utf8'), original)
  await writeFile(base + '.png', await repaint(png, [255, 204, 1, 255]))
  await assert.rejects(press(check), /Missing or stale/)
  await press(edit)
  await press(options)
  await press(check)
  const expected = sample(5)
  expected.frames.front[20] = expected.frames.front[20].replace('a', 'y')
  assert.deepEqual(JSON.parse(await readFile(json)), { actor: expected, second: sample(5) })
  await assert.rejects(press({ ...edit, importRole: '../other' }), /--import ROLE/)
})
